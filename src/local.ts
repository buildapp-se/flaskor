import { FatalError, NotFoundError } from '../shared/errors.ts'
import { IMPORT_ROW_TASTINGS_MAX, IMPORT_WEIGHT_MAX, importWeight, type Drink, type DrinkInput, type DrinkPatch, type ExportData, type ImportItem, type Kind, type Tasting, type TastingInput } from '../shared/types.ts'
import { api } from './api.ts'
import { dropGuestEdits } from './draft.ts'
import { patient } from './patient.ts'
import { currentSession, SessionEndedError } from './session.ts'

// Gästläget (2026-09-15): allt man gör utan konto sparas här, i webbläsarens localStorage. Samma form som servern
// svarar med, så resten av appen inte ser skillnad. ponytail: hela listan skrivs om vid varje ändring; tiotals till
// hundratals rader är några kilobyte, byt till IndexedDB först om någon har tusentals.

const KEY = 'flaskor.local'

interface LocalData {
  next: number
  drinks: Drink[]
  tastings: Tasting[]
  /** Hur många rader gästen sparat totalt, för påminnelsen om att skapa konto. */
  saves: number
}

const EMPTY: LocalData = { next: 1, drinks: [], tastings: [], saves: 0 }

function read(): LocalData {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...EMPTY, ...(JSON.parse(raw) as Partial<LocalData>) } : { ...EMPTY }
  } catch {
    return { ...EMPTY }
  }
}

function write(data: LocalData): void {
  localStorage.setItem(KEY, JSON.stringify(data))
}

/** Samma tidsformat som D1:s datetime('now'), så datumvisningen fungerar likadant. */
function now(): string {
  return new Date().toISOString().slice(0, 19).replace('T', ' ')
}

/** Tom rad att fylla i. Formuläret i Lägg till utgår från den, och en lokal rad fylls ut med den. */
export function blankDrink(kind: Kind): Drink {
  return {
    id: 0, household_id: 0, kind, owned: false, name: '', producer: null, vintage: null, country: null, region: null, category: kind === 'wine' ? 'Rött vin' : null,
    style: null, grapes: null, volume_ml: null, alcohol: null, source_kind: 'manual', source_id: null, source_url: null, image_url: null, sb_product_id: null, sb_assortment: null, price_paid: null,
    price_current: null, price_checked_at: null, availability: 'unknown', price_previous: null, changed_at: null, count: 0, open_level: null, drink_from: null, drink_to: null, serve_temp: null,
    decant_hours: null, food: null, note: null, taste: null, vivino_rating: null, vivino_count: null, vivino_url: null, vivino_checked_at: null, rating: null, rating_url: null, last_drunk_on: null, last_rating: null, tasting_count: 0, created_at: '', updated_at: '',
  }
}

/** Raden med de härledda loggfälten, räknade som servern gör: senaste datum, dess betyg, antal. */
function withTastings(d: Drink, tastings: Tasting[]): Drink {
  const own = tastings.filter((t) => t.drink_id === d.id).sort((a, b) => b.drunk_on.localeCompare(a.drunk_on))
  return { ...d, last_drunk_on: own[0]?.drunk_on ?? null, last_rating: own[0]?.rating ?? null, tasting_count: own.length }
}

function getLocal(data: LocalData, id: number): Drink {
  const drink = data.drinks.find((d) => d.id === id)
  if (!drink) throw new NotFoundError(`drink ${id} not found`)
  return drink
}

/** Gästens rader direkt, utan väntan: första renderingen visar listan i stället för "Laddar" (som gav layoutskiftet i detaljvyn). */
export function localDrinks(): Drink[] {
  const data = read()
  return data.drinks.map((d) => withTastings(d, data.tastings))
}

export const localBackend = {
  async listDrinks(): Promise<Drink[]> {
    return localDrinks()
  },
  // Nyckeln (`once` i api.ts) behövs inte här: lokalt finns inget svar som kan komma bort.
  async createDrink(input: DrinkInput, _once?: string): Promise<Drink> {
    const data = read()
    const stamp = now()
    const row: Drink = { ...blankDrink(input.kind), ...input, id: data.next, household_id: 0, created_at: stamp, updated_at: stamp }
    write({ ...data, next: data.next + 1, drinks: [...data.drinks, row], saves: data.saves + 1 })
    return withTastings(row, [])
  },
  async patchDrink(id: number, patch: DrinkPatch, countFrom?: number): Promise<Drink> {
    const data = read()
    const old = getLocal(data, id)
    const row = { ...old, ...patch, updated_at: now() }
    // Som servern: skillnaden från det som syntes, så två flikar inte räknar från var sitt gammalt antal.
    if (countFrom !== undefined && patch.count !== undefined) row.count = Math.max(0, old.count + patch.count - countFrom)
    write({ ...data, drinks: data.drinks.map((d) => (d.id === id ? row : d)) })
    return withTastings(row, data.tastings)
  },
  async deleteDrink(id: number): Promise<void> {
    const data = read()
    getLocal(data, id)
    write({ ...data, drinks: data.drinks.filter((d) => d.id !== id), tastings: data.tastings.filter((t) => t.drink_id !== id) })
  },
  async listTastings(drinkId: number): Promise<Tasting[]> {
    return read()
      .tastings.filter((t) => t.drink_id === drinkId)
      .sort((a, b) => b.drunk_on.localeCompare(a.drunk_on) || b.id - a.id)
  },
  async addTasting(drinkId: number, input: TastingInput, _once?: string): Promise<Tasting> {
    const data = read()
    getLocal(data, drinkId)
    const tasting: Tasting = { ...input, id: data.next, drink_id: drinkId, created_at: now() }
    write({ ...data, next: data.next + 1, tastings: [...data.tastings, tasting] })
    return tasting
  },
  async deleteTasting(drinkId: number, id: number): Promise<void> {
    const data = read()
    if (!data.tastings.some((t) => t.id === id && t.drink_id === drinkId)) throw new NotFoundError(`tasting ${id} not found`)
    write({ ...data, tastings: data.tastings.filter((t) => t.id !== id) })
  },
}

export type Backend = typeof localBackend

/** Antal rader sparade lokalt. 0 betyder att det inte finns något att ta med till ett konto. */
export function localCount(): number {
  return read().drinks.length
}

/** Hur många rader gästen sparat totalt, också borttagna. Styr när påminnelsen visas. */
export function localSaves(): number {
  return read().saves
}

export function clearLocal(): void {
  localStorage.removeItem(KEY)
  dropGuestEdits()
}

export function localExport(): ExportData {
  const data = read()
  return { app: 'flaskor', exported_at: new Date().toISOString(), household: null, drinks: data.drinks.map((d) => withTastings(d, data.tastings)), tastings: data.tastings }
}

/**
 * De lokala raderna in i kontots hushåll, i bitar som servern tar emot (IMPORT_WEIGHT_MAX). Varje bit tas bort
 * lokalt så fort servern svarat, så ett nätfel halvvägs lämnar bara det som inte kommit fram, och ett nytt försök
 * skickar aldrig samma flaska två gånger. Kom svaret bort, eller loggar två flikar in samtidigt, är nyckeln densamma
 * eftersom den räknas ur bitens innehåll. Byts kontot halvvägs stannar resten här (SessionEndedError). Ger antalet sparade rader.
 */
export async function uploadLocal(): Promise<number> {
  const session = currentSession()
  const data = read()
  const items = data.drinks.map(({ id, household_id: _h, created_at, updated_at: _u, last_drunk_on: _l, last_rating: _r, tasting_count: _t, ...input }) => ({
    ...input,
    localId: id,
    created_at,
    tastings: data.tastings.filter((t) => t.drink_id === id).map(({ drunk_on, rating, note }) => ({ drunk_on, rating, note })),
  }))
  let sent = 0
  for (const chunk of chunkImport(items)) {
    const once = await digest(JSON.stringify(chunk))
    session.throwIfAborted()
    sent += await api.importDrinks(chunk.map(({ localId: _id, created_at: _c, ...item }) => item), once)
    const done = new Set(chunk.map((c) => c.localId))
    const left = read()
    write({ ...left, drinks: left.drinks.filter((d) => !done.has(d.id)), tastings: left.tastings.filter((t) => !done.has(t.drink_id)) })
  }
  // Efter ett kontobyte kan en ny gäst ha hunnit spara här, och en annan flik kan ha gjort det under tiden.
  session.throwIfAborted()
  if (localCount() === 0) clearLocal()
  return sent
}

async function digest(text: string): Promise<string> {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Workern läser högst 65 536 byte per anrop (BODY_MAX i worker/src/index.ts). Resten är marginal för höljet. */
export const IMPORT_BYTES_MAX = 60_000

const encoder = new TextEncoder()
/** Radens storlek i anropets kropp, med kommat efter. Byte, inte tecken: å, ä och ö väger två. */
function bytes(item: unknown): number {
  return encoder.encode(JSON.stringify(item)).length + 1
}

/**
 * Raden med så mycket av loggen som ett import-anrop rymmer: IMPORT_ROW_TASTINGS_MAX avsmakningar och
 * IMPORT_BYTES_MAX byte. De första behålls. En logg som ryms kommer tillbaka orörd.
 */
function fitTastings<T extends ImportItem>(item: T): T {
  const all = item.tastings ?? []
  let size = bytes({ ...item, tastings: [] })
  let n = 0
  while (n < all.length && n < IMPORT_ROW_TASTINGS_MAX && (size += bytes(all[n])) <= IMPORT_BYTES_MAX) n++
  return n === all.length ? item : { ...item, tastings: all.slice(0, n) }
}

/** En rad i filen ryms inte i ett anrop till kontot. Kastas innan något skickats. */
export class ImportTooLargeError extends FatalError {
  override name = 'ImportTooLargeError'
}

/** Kontoimporten bröts efter `sent` rader. De finns i kontot; resten (items.slice(sent)) gör det inte, utom möjligen biten som föll på ett nätfel. */
export class ImportAbortedError extends FatalError {
  override name = 'ImportAbortedError'
  readonly sent: number
  constructor(sent: number, cause: unknown) {
    super(`import aborted after ${sent} rows: ${String(cause)}`)
    this.cause = cause
    this.sent = sent
  }
}

/**
 * Raderna ur en exportfil (parseExport) in i listan. Lägger alltid till, skriver aldrig över och tar aldrig bort:
 * samma fil två gånger ger dubbletter. Gästen får dem i localStorage i en enda skrivning, så en full lagring lämnar
 * listan orörd. Kontot får dem via samma route som gästuppladdningen, i bitar: en rad som inte ryms i ett anrop
 * fäller importen innan något skickats (ImportTooLargeError), 429 väntas ut, och ett annat fel kastar
 * ImportAbortedError med antalet rader som kom fram, så anroparen kan fortsätta därifrån. Ger antalet tillagda rader.
 * `op` är importens nyckel: den som fortsätter med resten skickar samma, så biten vars svar kom bort inte sparas igen.
 * En anropare som väntat på något först (filen läses) skickar med sessionen den började i, annars hamnar raderna i nästa konto.
 */
export async function importItems(items: ImportItem[], guest: boolean, wait?: (ms: number) => Promise<void>, onWait?: (waiting: boolean) => void, session = currentSession(), op: string = crypto.randomUUID()): Promise<number> {
  session.throwIfAborted()
  if (!guest) {
    // ponytail: routen svarar inte med id:n, så en logg över ett anrop (IMPORT_ROW_TASTINGS_MAX avsmakningar eller
    // IMPORT_BYTES_MAX byte) kan inte skickas efteråt. Hellre nej än en tyst kapning.
    if (items.some((i) => fitTastings(i) !== i || bytes(i) > IMPORT_BYTES_MAX)) throw new ImportTooLargeError('a row does not fit in one import call')
    let sent = 0
    for (const chunk of chunkImport(items)) {
      try {
        // Antalet rader kvar, inte skickade: det är samma tal när resten fortsätter som en egen lista.
        await patient(session, () => api.importDrinks(chunk, `${op}-${items.length - sent}`), onWait, wait)
      } catch (error) {
        if (error instanceof SessionEndedError) throw error
        throw new ImportAbortedError(sent, error)
      }
      sent += chunk.length
    }
    return sent
  }
  const data = read()
  const stamp = now()
  let next = data.next
  const drinks = [...data.drinks]
  const tastings = [...data.tastings]
  for (const { tastings: own = [], ...input } of items) {
    const id = next++
    drinks.push({ ...blankDrink(input.kind), ...input, id, household_id: 0, created_at: stamp, updated_at: stamp })
    for (const t of own) tastings.push({ ...t, id: next++, drink_id: id, created_at: stamp })
  }
  write({ ...data, next, drinks, tastings })
  return items.length
}

/**
 * Raderna som importItems tar dem, med loggen, så Ångra efter en massborttagning ger tillbaka allt (scenariojakten
 * 2026-11-25: förut kom raderna tillbaka utan avsmakningar). Läses före borttagningen, loggen tas bort med raden.
 * Mot kontot kapas loggen till det ett importanrop rymmer (fitTastings), annars nekar importItems hela ångringen.
 */
export async function restorable(rows: Drink[], backend: Backend, onWait?: (waiting: boolean) => void): Promise<ImportItem[]> {
  const session = currentSession()
  const fit = backend === localBackend ? (item: ImportItem) => item : fitTastings
  return Promise.all(
    rows.map(async ({ id, household_id: _h, created_at: _c, updated_at: _u, last_drunk_on: _l, last_rating: _r, tasting_count, ...input }) =>
      fit({
        ...input,
        tastings: tasting_count > 0 ? (await patient(session, () => backend.listTastings(id), onWait)).map(({ drunk_on, rating, note }) => ({ drunk_on, rating, note })) : [],
      }),
    ),
  )
}

/** Delar raderna i bitar som kostar högst IMPORT_WEIGHT_MAX D1-frågor (importWeight) och ryms i IMPORT_BYTES_MAX. Ordningen behålls. */
export function chunkImport<T extends ImportItem>(items: T[]): T[][] {
  const chunks: T[][] = []
  let chunk: T[] = []
  let size = 0
  for (const item of items) {
    // ponytail: en enda rad vars logg inte ryms i ett anrop skickas med det som ryms (gästuppladdningen; importItems nekar den i stället).
    const trimmed = fitTastings(item)
    const b = bytes(trimmed)
    if ((importWeight([...chunk, trimmed]) > IMPORT_WEIGHT_MAX || size + b > IMPORT_BYTES_MAX) && chunk.length > 0) {
      chunks.push(chunk)
      chunk = []
      size = 0
    }
    chunk.push(trimmed)
    size += b
  }
  if (chunk.length > 0) chunks.push(chunk)
  return chunks
}
