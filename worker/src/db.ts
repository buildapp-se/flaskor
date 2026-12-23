import { FatalError, NotFoundError } from '../../shared/errors.ts'
import { sanitize, sanitizeTasting } from '../../shared/sanitize.ts'
import { IMPORT_TASTINGS_PER_QUERY, IMPORT_WEIGHT_MAX, importWeight, type Drink, type DrinkPatch, type ExportData, type Tasting, type TastingInput } from '../../shared/types.ts'

type Derived = 'last_drunk_on' | 'last_rating' | 'tasting_count'
// Aggregaten kommer bara med i listan; en enskild rad läses med SELECT * och saknar dem.
type Row = Omit<Drink, 'owned' | Derived> & { owned: 0 | 1 } & Partial<Pick<Drink, Derived>>

// Kontrollen av inkommande rader ligger i shared/ sedan 2026-10-06: klientens JSON-import kör samma.
export { sanitize, sanitizeTasting, TEXT_MAX, LONG_TEXT_MAX, URL_MAX } from '../../shared/sanitize.ts'

function rowToDrink(row: Row): Drink {
  return { ...row, owned: row.owned === 1, last_drunk_on: row.last_drunk_on ?? null, last_rating: row.last_rating ?? null, tasting_count: row.tasting_count ?? 0 }
}

/**
 * Alla rader med senaste avsmakningen påhängd (backlog P3), så listan kan visa "senast drucken" utan ett
 * anrop per rad. `rating` i undergruppen hör till raden med `MAX(drunk_on)`: SQLite lovar det för en enda
 * min/max-aggregat, vilket sparar en fönsterfunktion.
 */
export async function listDrinks(db: D1Database, household: number): Promise<Drink[]> {
  // Båda delarna begränsas till hushållet: D1 räknar lästa rader, och en osorterad GROUP BY över alla hushålls loggar kostar per sidladdning.
  const { results } = await db
    .prepare(
      `SELECT d.*, t.last_drunk_on, t.last_rating, COALESCE(t.tasting_count, 0) AS tasting_count
       FROM drink d
       LEFT JOIN (SELECT drink_id, MAX(drunk_on) AS last_drunk_on, rating AS last_rating, COUNT(*) AS tasting_count
                  FROM tasting WHERE drink_id IN (SELECT id FROM drink WHERE household_id = ?1) GROUP BY drink_id) t
         ON t.drink_id = d.id
       WHERE d.household_id = ?1 ORDER BY d.id`,
    )
    .bind(household)
    .all<Row>()
  return results.map(rowToDrink)
}

/** Varje hushålls rader, för nattens uppdatering. Utan loggaggregat: natten behöver dem inte. */
export async function listAllDrinks(db: D1Database): Promise<Drink[]> {
  const { results } = await db.prepare('SELECT * FROM drink ORDER BY id').all<Row>()
  return results.map(rowToDrink)
}

export async function getDrink(db: D1Database, household: number, id: number): Promise<Drink> {
  const row = await db.prepare('SELECT * FROM drink WHERE id = ? AND household_id = ?').bind(id, household).first<Row>()
  if (!row) throw new NotFoundError(`drink ${id} not found`)
  return rowToDrink(row)
}

function insertStatement(db: D1Database, household: number, input: DrinkPatch): D1PreparedStatement {
  if (typeof input.name !== 'string' || input.name.trim() === '') throw new FatalError('name is required')
  if (input.kind !== 'wine' && input.kind !== 'spirit' && input.kind !== 'beer') throw new FatalError('kind is required')
  const keys = Object.keys(input) as Array<keyof DrinkPatch>
  const columns = ['household_id', ...keys].join(', ')
  const marks = ['?', ...keys.map(() => '?')].join(', ')
  const values = [household, ...keys.map((k) => input[k] as unknown)]
  return db.prepare(`INSERT INTO drink (${columns}) VALUES (${marks}) RETURNING *`).bind(...values)
}

/** Rader per hushåll (OWASP 2026-10-16, A04): en källare är hundratals flaskor, inte hundratusentals. */
export const HOUSEHOLD_DRINKS_MAX = 2_000

async function assertRoom(db: D1Database, household: number, adding: number): Promise<void> {
  const n = (await db.prepare('SELECT COUNT(*) AS n FROM drink WHERE household_id = ?').bind(household).first<number>('n')) ?? 0
  if (n + adding > HOUSEHOLD_DRINKS_MAX) throw new FatalError(`a household holds at most ${HOUSEHOLD_DRINKS_MAX} drinks`, 409)
}

/** Så länge minns servern en nyckel: ett importutkast eller en gästs flaskor kan ligga kvar i webbläsaren i veckor. */
const ONCE_DAYS = 30

/**
 * En rad som skapas igen med samma nyckel skapas en gång. Når svaret aldrig fram vet klienten inte om raden sparades,
 * och ett nytt försök gav en dubblett. Nyckeln (`once` i adressen, src/api.ts) skrivs i samma transaktion som raden, i
 * sb_meta med dagens datum och ett tal. `replay` svarar för en nyckel som redan finns, eller null när det den pekar på
 * är borttaget och ska skapas på nytt. `mark` ger satsen som sparar nyckeln, med SQL för talet.
 */
async function once<T>(db: D1Database, key: string | null, replay: (n: number) => Promise<T | null>, create: (mark: (sql: string) => D1PreparedStatement[]) => Promise<T>): Promise<T> {
  if (key === null) return create(() => [])
  const seen = async () => {
    const value = await db.prepare('SELECT value FROM sb_meta WHERE key = ?').bind(key).first<string>('value')
    return value === null ? null : { row: await replay(Number(value.split(' ')[1])) }
  }
  const before = await seen()
  if (before?.row) return before.row
  if (before) await db.prepare('DELETE FROM sb_meta WHERE key = ?').bind(key).run()
  try {
    return await create((sql) => [db.prepare(`INSERT INTO sb_meta (key, value) VALUES (?, date('now') || ' ' || ${sql})`).bind(key)])
  } catch (error) {
    // Två samtidiga försök: det andra faller på nyckeln, med hela sin transaktion.
    const after = await seen()
    if (after?.row) return after.row
    throw error
  }
}

/** Nattens städning av nycklarna ovan. */
export async function forgetOnce(db: D1Database): Promise<void> {
  await db.prepare(`DELETE FROM sb_meta WHERE key >= 'once:' AND key < 'once;' AND value < date('now', '-${ONCE_DAYS} days')`).run()
}

/** Med en nyckel som redan använts blir raden som den ser ut i det här försöket: samma flaska, kanske med ett annat mål. */
export async function insertDrink(db: D1Database, household: number, input: DrinkPatch, key: string | null = null): Promise<Drink> {
  return once(
    db,
    key,
    (id) => orNull(updateDrink(db, household, id, input)),
    async (mark) => {
      await assertRoom(db, household, 1)
      const [inserted] = await db.batch<Row>([insertStatement(db, household, input), ...mark('last_insert_rowid()')])
      const row = inserted?.results[0]
      if (!row) throw new FatalError('insert returned no row', 500)
      return rowToDrink(row)
    },
  )
}

async function orNull<T>(found: Promise<T>): Promise<T | null> {
  try {
    return await found
  } catch (error) {
    if (error instanceof NotFoundError) return null
    throw error
  }
}

/**
 * En gästs lokala flaskor in i hushållet (2026-09-15). Allt kontrolleras innan något skrivs, så en trasig rad inte
 * lämnar halva bitar. En batch, alltså en transaktion: raderna, sedan avsmakningarna mot de nya id:na,
 * IMPORT_TASTINGS_PER_QUERY per fråga så en flaska med hundratals avsmakningar ryms i ett anrop. Förut två batchar, och
 * ett avbrott emellan gav flaskorna utan sin logg.
 * `charge` får antalet rader som ska skrivas, efter kontrollen och före skrivningen. Ger antalet sparade flaskor.
 */
export async function importDrinks(db: D1Database, household: number, body: unknown, charge: (rows: number) => Promise<void> = async () => undefined, key: string | null = null): Promise<number> {
  const items = typeof body === 'object' && body !== null ? (body as { drinks?: unknown }).drinks : undefined
  if (!Array.isArray(items) || items.length === 0) throw new FatalError('drinks must be a non-empty array')
  const parsed = items.map((item) => {
    const tastings = typeof item === 'object' && item !== null ? (item as { tastings?: unknown }).tastings : undefined
    if (tastings !== undefined && !Array.isArray(tastings)) throw new FatalError('tastings must be an array')
    return { input: sanitize(item), tastings: (tastings ?? []).map(sanitizeTasting) }
  })
  if (importWeight(parsed) > IMPORT_WEIGHT_MAX) throw new FatalError(`at most ${IMPORT_WEIGHT_MAX} drinks plus batches of ${IMPORT_TASTINGS_PER_QUERY} tastings per call`)
  return once(
    db,
    key,
    async (n) => n,
    async (mark) => {
      await assertRoom(db, household, parsed.length)
      await charge(parsed.reduce((n, p) => n + 1 + p.tastings.length, 0))
      // Radernas id:n är i följd (AUTOINCREMENT, inget annat skriver under transaktionen), så varje rad är hushållets högsta minus sin plats bakifrån.
      const values = parsed.flatMap((p, i) => p.tastings.map((t) => ({ back: parsed.length - 1 - i, t })))
      const statements = parsed.map((p) => insertStatement(db, household, p.input))
      for (let i = 0; i < values.length; i += IMPORT_TASTINGS_PER_QUERY) {
        const rows = values.slice(i, i + IMPORT_TASTINGS_PER_QUERY)
        const marks = rows.map(({ back }) => `((SELECT MAX(id) FROM drink WHERE household_id = ${household}) - ${back}, ?, ?, ?)`).join(', ')
        statements.push(db.prepare(`INSERT INTO tasting (drink_id, drunk_on, rating, note) VALUES ${marks}`).bind(...rows.flatMap(({ t }) => [t.drunk_on, t.rating, t.note])))
      }
      await db.batch([...statements, ...mark(String(parsed.length))])
      return parsed.length
    },
  )
}

/** Hela hushållet till en fil: raderna som listan ser dem och varje avsmakning. */
export async function exportHousehold(db: D1Database, household: number): Promise<ExportData> {
  const [drinks, name, tastings] = await Promise.all([
    listDrinks(db, household),
    db.prepare('SELECT name FROM household WHERE id = ?').bind(household).first<string>('name'),
    db.prepare('SELECT t.* FROM tasting t JOIN drink d ON d.id = t.drink_id WHERE d.household_id = ? ORDER BY t.drink_id, t.drunk_on').bind(household).all<Tasting>(),
  ])
  return { app: 'flaskor', exported_at: new Date().toISOString(), household: name, drinks, tastings: tastings.results }
}

/** Tar bort raden och dess avsmakningar. Kastar NotFoundError när raden inte finns. */
export async function deleteDrink(db: D1Database, household: number, id: number): Promise<void> {
  const result = await db.prepare('DELETE FROM drink WHERE id = ? AND household_id = ?').bind(id, household).run()
  if (result.meta.changes === 0) throw new NotFoundError(`drink ${id} not found`)
  // Tabellen har ON DELETE CASCADE, men den kräver att PRAGMA foreign_keys är på. En rad till är billigare
  // än en föräldralös logg som ingen upptäcker.
  await db.prepare('DELETE FROM tasting WHERE drink_id = ?').bind(id).run()
}

function updateStatement(db: D1Database, household: number, id: number, patch: DrinkPatch, countFrom: number | null = null): D1PreparedStatement {
  const keys = Object.keys(patch) as Array<keyof DrinkPatch>
  const relative = (k: keyof DrinkPatch) => k === 'count' && countFrom !== null
  const sets = [...keys.map((k) => (relative(k) ? 'count = MAX(0, count + ?)' : `${k} = ?`)), "updated_at = datetime('now')"].join(', ')
  return db.prepare(`UPDATE drink SET ${sets} WHERE id = ? AND household_id = ? RETURNING *`).bind(...keys.map((k) => (relative(k) ? Number(patch[k]) - countFrom! : (patch[k] as unknown))), id, household)
}

/** `countFrom` är antalet klienten räknade från: då läggs bara skillnaden på, så två telefoner som dricker var sin flaska räknar ned två. */
export async function updateDrink(db: D1Database, household: number, id: number, patch: DrinkPatch, countFrom: number | null = null): Promise<Drink> {
  if (Object.keys(patch).length === 0) return getDrink(db, household, id)
  const row = await updateStatement(db, household, id, patch, countFrom).first<Row>()
  if (!row) throw new NotFoundError(`drink ${id} not found`)
  return rowToDrink(row)
}

const UPDATES_PER_BATCH = 100

/**
 * Nattens skrivningar, 100 rader per D1-anrop i stället för ett anrop per rad. En batch är en transaktion: faller den
 * körs dess rader en och en, så en trasig rad inte tar de andra med sig. En rad som hunnit tas bort räknas inte.
 */
export async function updateDrinks(db: D1Database, updates: Array<{ row: Drink; patch: DrinkPatch }>): Promise<{ written: number; failed: number }> {
  let written = 0
  let failed = 0
  for (let i = 0; i < updates.length; i += UPDATES_PER_BATCH) {
    const slice = updates.slice(i, i + UPDATES_PER_BATCH)
    try {
      const results = await db.batch(slice.map(({ row, patch }) => updateStatement(db, row.household_id, row.id, patch)))
      written += results.reduce((n, r) => n + r.results.length, 0)
    } catch (error) {
      console.error('batch update failed, retrying row by row', error)
      for (const { row, patch } of slice) {
        try {
          await updateDrink(db, row.household_id, row.id, patch)
          written++
        } catch (rowError) {
          failed++
          console.error(`update of drink ${row.id} failed`, rowError)
        }
      }
    }
  }
  return { written, failed }
}

// ── Drucken-logg (beslut 16) ─────────────────────────────────────────────────

/** Avsmakningarna för en rad, senast druckna först. Tom lista är ett giltigt svar: raden är inte drucken än. */
export async function listTastings(db: D1Database, drinkId: number): Promise<Tasting[]> {
  const { results } = await db.prepare('SELECT * FROM tasting WHERE drink_id = ? ORDER BY drunk_on DESC, id DESC').bind(drinkId).all<Tasting>()
  return results
}

/** Läser och kontrollerar en avsmakning ur ett anrop. Kastar på datum eller betyg som inte håller. */
export async function insertTasting(db: D1Database, drinkId: number, input: TastingInput, key: string | null = null): Promise<Tasting> {
  const values = [input.drunk_on, input.rating, input.note, drinkId]
  return once(
    db,
    key,
    (id) => db.prepare('UPDATE tasting SET drunk_on = ?, rating = ?, note = ? WHERE drink_id = ? AND id = ? RETURNING *').bind(...values, id).first<Tasting>(),
    async (mark) => {
      const [inserted] = await db.batch<Tasting>([db.prepare('INSERT INTO tasting (drunk_on, rating, note, drink_id) VALUES (?, ?, ?, ?) RETURNING *').bind(...values), ...mark('last_insert_rowid()')])
      const row = inserted?.results[0]
      if (!row) throw new FatalError('insert returned no tasting', 500)
      return row
    },
  )
}

/** Tar bort en avsmakning. Kastar NotFoundError när den inte finns på den raden. */
export async function deleteTasting(db: D1Database, drinkId: number, id: number): Promise<void> {
  const result = await db.prepare('DELETE FROM tasting WHERE id = ? AND drink_id = ?').bind(id, drinkId).run()
  if (result.meta.changes === 0) throw new NotFoundError(`tasting ${id} not found`)
}
