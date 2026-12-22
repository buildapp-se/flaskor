// Spegeln av Systembolagets sortiment (migrering 0006, beslut 23). Källan är tredjepartsdumpen
// https://susbolaget.emrik.org/v1/products (C4illin/systembolaget-data): 100 MB JSON, 27 035 rader, ny 03:00 varje natt.
// Workern läser den inte själv: att strömma och parsa den kostade 2 s CPU för 9 000 rader i molnet och dog på
// Cloudflares fel 1102 (2026-09-12). I stället laddar scripts/assortment.ts ner den i GitHub Actions varje natt och
// postar den hit i bitar om 300 rader (shared/assortment.ts), så varje anrop är några millisekunder.
import { FatalError, NotFoundError } from '../../shared/errors.ts'
import type { AssortmentResult } from '../../shared/assortment.ts'
import type { Candidate } from '../../shared/types.ts'
import { strip } from './scan.ts'
import { imageUrl, type Product } from './systembolaget.ts'

/** Spegeln räknas som färsk så här länge efter importen. Dumpen förnyas var 24:e timme, så 36 tål en missad natt. */
const FRESH_HOURS = 36
const ROWS_PER_STATEMENT = 20
const MAX_ROWS_PER_CALL = 1000
/** Bundna parametrar per sats: D1:s tak är 100. */
const NUMBERS_PER_STATEMENT = 100

/** Dumpen kommer från en tredje parts server: text kapas och id:n måste vara siffror (OWASP 2026-10-16, A08). */
const DUMP_TEXT_MAX = 1_000
function str(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.slice(0, DUMP_TEXT_MAX) : null
}
function num(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null
}

/** Dumpens rad till vår Product. Fältnamnen är Systembolagets egna utom `price` (produktsidan säger `priceInclVat`) och `grapes` (lista, inte text). */
export function fromDump(raw: unknown): Product {
  if (typeof raw !== 'object' || raw === null) throw new FatalError('dump row must be an object')
  const r = raw as Record<string, unknown>
  if (typeof r['productNumber'] !== 'string' || typeof r['productNameBold'] !== 'string') throw new FatalError('dump row without number or name')
  if (!/^\d{1,12}$/.test(r['productNumber'])) throw new FatalError('dump row number must be digits')
  // Ett trasigt produkt-id ger ingen bild och inget lagersaldo, men fäller inte hela nattens import.
  const productId = typeof r['productId'] === 'string' && /^\d{1,12}$/.test(r['productId']) ? r['productId'] : ''
  const grapes = r['grapes']
  return {
    productId,
    productNumber: r['productNumber'],
    productNameBold: r['productNameBold'].slice(0, DUMP_TEXT_MAX),
    productNameThin: str(r['productNameThin']),
    producerName: str(r['producerName']),
    vintage: str(r['vintage']),
    country: str(r['country']),
    originLevel1: str(r['originLevel1']),
    originLevel2: str(r['originLevel2']),
    categoryLevel1: str(r['categoryLevel1']),
    categoryLevel2: str(r['categoryLevel2']),
    categoryLevel3: str(r['categoryLevel3']),
    grapes: Array.isArray(grapes) ? str(grapes.filter((g) => typeof g === 'string').join(', ')) : str(grapes),
    priceInclVat: num(r['price']),
    volume: num(r['volume']),
    alcoholPercentage: num(r['alcoholPercentage']),
    usage: str(r['usage']),
    taste: str(r['taste']),
    assortment: str(r['assortment']),
    // Dumpens isTemporaryOutOfStock är true på alla 26 903 rader medan produktsidan säger false (kollat 2026-09-13),
    // så den ignoreras: annars blev varje spegluppdaterad rad "tillfälligt slut". De andra flaggorna varierar och stämmer.
    isTemporaryOutOfStock: false,
    isCompletelyOutOfStock: r['isCompletelyOutOfStock'] === true,
    isSupplierTemporaryNotAvailable: r['isSupplierTemporaryNotAvailable'] === true,
    isDiscontinued: r['isDiscontinued'] === true,
    hasImage: Array.isArray(r['images']) && r['images'].length > 0,
  }
}

/** Söktexten: namn och producent i gemener utan diakriter, så "Kahlúa" och "kahlua" är samma sak. */
export function searchText(p: Product): string {
  return strip([p.productNameBold, p.productNameThin, p.producerName].filter(Boolean).join(' ')).toLowerCase()
}

/** Sökord ur en fråga: gemener utan diakriter, bara bokstäver och siffror. Tomt när frågan inte bär något ord. */
export function searchTerms(query: string): string[] {
  return strip(query).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean)
}

/** Körningens id måste vara en riktig ISO-tid: det jämförs som text mot updated_at när gamla rader rensas. */
export function validRun(run: unknown): run is string {
  return typeof run === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/.test(run) && !Number.isNaN(Date.parse(run))
}

/**
 * Skriver en bit av dumpen till spegeln. Bara rader vars json ändrats skrivs, oförändrade behåller sin gamla
 * stämpel: D1 räknar varje skriven rad mot kontots dagskvot (100 000 på gratisplanen), och INSERT OR REPLACE
 * kostade två skrivningar per rad (delete plus insert), 54 000 per natt oavsett ändringar. Tre körningar
 * 2026-09-13 stängde alla D1-skrivningar på kontot för resten av dygnet. Ger antalet rader som faktiskt skrevs.
 */
export async function upsertAssortment(db: D1Database, run: string, rows: unknown[]): Promise<number> {
  if (!validRun(run)) throw new FatalError('run must be an ISO timestamp')
  if (rows.length === 0) return 0
  if (rows.length > MAX_ROWS_PER_CALL) throw new FatalError(`at most ${MAX_ROWS_PER_CALL} rows per call`)
  const products = rows.map(fromDump)
  const statements: D1PreparedStatement[] = []
  for (let i = 0; i < products.length; i += ROWS_PER_STATEMENT) {
    const slice = products.slice(i, i + ROWS_PER_STATEMENT)
    const sql = `INSERT INTO sb_product (number, search, json, updated_at) VALUES ${slice.map(() => '(?, ?, ?, ?)').join(', ')}
      ON CONFLICT(number) DO UPDATE SET search = excluded.search, json = excluded.json, updated_at = excluded.updated_at WHERE excluded.json <> sb_product.json
      RETURNING number`
    statements.push(db.prepare(sql).bind(...slice.flatMap((p) => [p.productNumber, searchText(p), JSON.stringify(p), run])))
  }
  const results = await db.batch(statements)
  // RETURNING, inte meta.changes: den räknar även raderna FTS-indexets trigger skriver (migrering 0009).
  return results.reduce((n, r) => n + r.results.length, 0)
}

/**
 * Avslutar körningen: rader vars nummer inte finns i dumpen bort, spegeln stämplad som färsk. Listan kommer från
 * skriptet eftersom oförändrade rader inte längre stämplas om (se upsertAssortment), så updated_at säger inte
 * vad natten såg. Skillnaden räknas i JS och raderas i satser om 100 nummer. Kastar utan lista, så ett ensamt done
 * aldrig tömmer spegeln.
 */
export async function finishAssortment(db: D1Database, run: string, numbers: unknown): Promise<Pick<AssortmentResult, 'rows' | 'removed'>> {
  if (!validRun(run)) throw new FatalError('run must be an ISO timestamp')
  if (!Array.isArray(numbers) || numbers.length === 0 || !numbers.every((n) => typeof n === 'string')) {
    throw new FatalError("done needs the dump's product numbers, refusing to empty the mirror")
  }
  const keep = new Set(numbers as string[])
  const { results } = await db.prepare('SELECT number FROM sb_product').all<{ number: string }>()
  const stale = results.map((r) => r.number).filter((n) => !keep.has(n))
  const deletes: D1PreparedStatement[] = []
  for (let i = 0; i < stale.length; i += NUMBERS_PER_STATEMENT) {
    const slice = stale.slice(i, i + NUMBERS_PER_STATEMENT)
    deletes.push(db.prepare(`DELETE FROM sb_product WHERE number IN (${slice.map(() => '?').join(', ')})`).bind(...slice))
  }
  if (deletes.length > 0) await db.batch(deletes)
  const rows = results.length - stale.length
  const removed = stale.length
  await db.batch([
    db.prepare("INSERT OR REPLACE INTO sb_meta (key, value) VALUES ('imported_at', ?)").bind(run),
    db.prepare("INSERT OR REPLACE INTO sb_meta (key, value) VALUES ('rows', ?)").bind(String(rows)),
  ])
  return { rows, removed }
}

/** När spegeln senast fylldes, eller null om aldrig. */
export async function importedAt(db: D1Database): Promise<string | null> {
  const row = await db.prepare("SELECT value FROM sb_meta WHERE key = 'imported_at'").first<{ value: string }>()
  return row?.value ?? null
}

/** Sant när spegeln fylldes de senaste 36 timmarna. Äldre än så litar nattens uppdatering inte på den. */
export async function isFresh(db: D1Database, now = new Date()): Promise<boolean> {
  const at = await importedAt(db)
  return at !== null && now.getTime() - new Date(at).getTime() < FRESH_HOURS * 3600 * 1000
}

/** Produkten ur spegeln. Kastar NotFoundError när numret inte finns där (vilket inte bevisar att varan utgått). */
export async function getMirrored(db: D1Database, number: string): Promise<Product> {
  const row = await db.prepare('SELECT json FROM sb_product WHERE number = ?').bind(number).first<{ json: string }>()
  if (!row) throw new NotFoundError(`product ${number} not in mirror`)
  return JSON.parse(row.json) as Product
}

/** Nattens uppslag: alla nummer i ett D1-anrop. Nummer som spegeln saknar finns inte i svaret. */
export async function getMirroredMany(db: D1Database, numbers: string[]): Promise<Map<string, Product>> {
  const statements: D1PreparedStatement[] = []
  for (let i = 0; i < numbers.length; i += NUMBERS_PER_STATEMENT) {
    const slice = numbers.slice(i, i + NUMBERS_PER_STATEMENT)
    statements.push(db.prepare(`SELECT number, json FROM sb_product WHERE number IN (${slice.map(() => '?').join(', ')})`).bind(...slice))
  }
  if (statements.length === 0) return new Map()
  const results = await db.batch<{ number: string; json: string }>(statements)
  return new Map(results.flatMap((r) => r.results).map((r) => [r.number, JSON.parse(r.json) as Product]))
}

/** Samma form som Systembolagets sök ger, så klienten inte ser skillnad på källa. */
export function toCandidate(p: Product): Candidate {
  return {
    number: p.productNumber,
    name: [p.productNameBold, p.productNameThin].filter(Boolean).join(' '),
    producer: p.producerName,
    category: p.categoryLevel2,
    volume_ml: p.volume,
    price: p.priceInclVat,
    vintage: p.vintage ? Number(p.vintage) : null,
    image_url: p.hasImage ? imageUrl(p.productId) : null,
  }
}

/** Så många indexträffar sorteras på namnlängd. Ett vanligt ord ("vin") ger tusentals; resten läses aldrig. */
const MAX_MATCHES = 200

/**
 * Sök i spegeln via FTS5-indexet (migrering 0009): varje ord måste inleda ett ord i namn eller producent, kortast namn
 * först (närmast frågan). LIKE läste alla 27 035 rader per fråga mot D1:s läskvot; indexet läser bara träffarna.
 * Frågan byggs bara av searchTerms, alltså [a-z0-9], så ingen FTS-syntax kan smita in.
 * ponytail: ordstart, inte delsträng ("livet" hittar inte "glenlivet"); samma som Systembolagets eget sök i praktiken.
 */
export async function searchMirror(db: D1Database, query: string, limit = 10): Promise<Candidate[]> {
  // Högst åtta termer: varje term är en FTS5-prefixklausul, och uppslaget är öppet utan konto (OWASP 2026-10-16).
  const terms = searchTerms(query).slice(0, 8)
  if (terms.length === 0) return []
  const match = terms.map((t) => `"${t}"*`).join(' AND ')
  const { results } = await db
    .prepare(
      `SELECT json FROM sb_product
       WHERE number IN (SELECT CAST(rowid AS TEXT) FROM sb_product_fts WHERE sb_product_fts MATCH ? LIMIT ?)
       ORDER BY length(search) LIMIT ?`,
    )
    .bind(match, MAX_MATCHES, limit)
    .all<{ json: string }>()
  return results.map((r) => toCandidate(JSON.parse(r.json) as Product))
}
