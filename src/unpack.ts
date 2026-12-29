import type { Candidate, Drink, DrinkInput, DrinkPatch, Kind, Preview } from '../shared/types.ts'
import { findDuplicate, sameBottle } from './duplicate.ts'
import { priceOf } from './sort.ts'

// Packa upp (2026-12-29): reglerna för kassen, utan React och utan nät. Tillståndet ligger i src/bag.ts, vyn i src/views/Unpack.tsx.

export interface BagRow {
  /** Radens nyckel, och `once` när flaskan sparas: ett svar som kom bort ger ingen dubblett vid nästa försök. */
  key: string
  count: number
  /** Träffen man tryckte på: visas tills hela raden hämtats. */
  candidate: Candidate | null
  preview: Preview | null
  /** Raden på Önskelistan den valdes från. */
  wish: number | null
  /** Satt just före skrivningen. `id` null: en ny rad. Annars antalet raden ska ha när skrivningen kommit fram, och hur den såg ut före. */
  sent?: { id: number | null; count: number; n: number; before: DrinkPatch }
}

/** En skrivning: raderna i kassen som hamnar på samma flaska, och vad som ska göras med den. `drink` null: en ny rad. */
export interface Step {
  rows: BagRow[]
  count: number
  drink: Drink | null
}

/** Två eller fler artikelnummer i samma ruta, annars null. "75624 01" är Systembolagets sätt att skriva ett enda nummer. */
export function splitNumbers(text: string): string[] | null {
  const tokens = text
    .replace(/(?<!\d)(\d{3,5})[ \u00a0](\d{2})(?!\d)/g, '$1$2')
    .split(/[\s,;]+/)
    .filter(Boolean)
  return tokens.length > 1 && tokens.every((t) => /^\d{4,7}$/.test(t)) ? tokens : null
}

export const newRow = (over: Partial<BagRow>): BagRow => ({ key: crypto.randomUUID(), count: 1, candidate: null, preview: null, wish: null, ...over })

export function wishRow(d: Drink): BagRow {
  const { id, household_id: _h, created_at: _c, updated_at: _u, last_drunk_on: _l, last_rating: _r, tasting_count: _t, price_previous: _p, changed_at: _ch, ...rest } = d
  // Priset som Köpt-arket förifyller: dagens, annars det inskrivna.
  return newRow({ wish: id, preview: { ...rest, price_paid: priceOf(d) } })
}

/** Det raden visar: hela flaskan när den hämtats, annars träffen. */
export function face(row: BagRow): { name: string; vintage: number | null; category: string | null; image_url: string | null; price: number | null; kind?: Kind } {
  const { preview: p, candidate: c } = row
  if (p) return { name: p.name, vintage: p.vintage, category: p.category, image_url: p.image_url, price: p.price_paid ?? p.price_current, kind: p.kind }
  return { name: c!.name, vintage: c!.vintage, category: c!.category, image_url: c!.image_url, price: c!.price }
}

const numberOf = ({ preview: p, candidate: c }: BagRow) => (p ? (p.source_kind === 'systembolaget' ? p.source_id : null) : c!.number)

function same(a: BagRow, b: BagRow): boolean {
  if (a.wish !== null && a.wish === b.wish) return true
  if (a.preview && b.preview) return sameBottle(a.preview, b.preview)
  return numberOf(a) !== null && numberOf(a) === numberOf(b) && face(a).vintage === face(b).vintage
}

export const findRow = (rows: readonly BagRow[], row: BagRow) => rows.find((r) => same(r, row)) ?? null

/** Lägger raden överst i kassen, eller höjer antalet när flaskan redan ligger där. */
export function put(rows: readonly BagRow[], row: BagRow): BagRow[] {
  const old = findRow(rows, row)
  if (!old) return [row, ...rows]
  return rows.map((r) => (r === old ? { ...old, count: old.count + row.count, preview: old.preview ?? row.preview, wish: old.wish ?? row.wish } : r))
}

/** Hela flaskan har kommit för en rad som visade träffen. Visar det sig vara en flaska som redan ligger i kassen blir de en rad. */
export function arrive(rows: readonly BagRow[], key: string, preview: Preview): BagRow[] {
  const row = rows.find((r) => r.key === key)
  if (!row || row.preview) return [...rows]
  const full = { ...row, preview }
  const others = rows.filter((r) => r !== row)
  return findRow(others, full) ? put(others, full) : rows.map((r) => (r === row ? full : r))
}

/** Minus på den sista tar bort raden. */
export const step = (rows: readonly BagRow[], key: string, by: number): BagRow[] => rows.map((r) => (r.key === key ? { ...r, count: r.count + by } : r)).filter((r) => r.count > 0)

export const bottles = (rows: readonly BagRow[]) => rows.reduce((sum, r) => sum + r.count, 0)

/** Summan av de priser som är kända, eller null när inget är det. */
export function total(rows: readonly BagRow[]): number | null {
  const known = rows.filter((r) => face(r).price !== null)
  return known.length === 0 ? null : known.reduce((sum, r) => sum + r.count * face(r).price!, 0)
}

/** Raden i listan som flaskan hör till. Numret från Önskelistan kan vara köpt, borttaget eller en annan flaskas (en gästs kasse i ett konto), så det prövas. */
function target(row: BagRow, drinks: readonly Drink[]): Drink | null {
  const wish = row.wish === null ? null : drinks.find((d) => d.id === row.wish && !d.owned && d.name === row.preview!.name)
  return wish ?? findDuplicate(row.preview!, drinks)
}

/** Vad som ska skrivas, en skrivning per flaska: två rader i kassen kan vara samma flaska i listan. Raderna måste vara hämtade. */
export function plan(rows: readonly BagRow[], drinks: readonly Drink[]): Step[] {
  const steps: Step[] = []
  for (const row of rows) {
    // En ny rad vars svar kom bort kan redan stå i listan: samma nyckel igen, annars räknas den två gånger.
    const drink = row.sent?.id === null ? null : target(row, drinks)
    const known = drink && steps.find((s) => s.drink?.id === drink.id)
    if (known) {
      known.rows.push(row)
      known.count += row.count
    } else steps.push({ rows: [row], count: row.count, drink })
  }
  return steps
}

/** Ändringen på en rad som redan finns, och hur den såg ut före. En ägd rad får bara fler flaskor. */
export function change({ rows, count, drink }: Step & { drink: Drink }): { patch: DrinkPatch; before: DrinkPatch } {
  if (drink.owned) return { patch: { count: drink.count + count }, before: { count: drink.count } }
  return { patch: { owned: true, count, price_paid: face(rows[0]!).price }, before: { owned: false, count: drink.count, price_paid: drink.price_paid } }
}

export const toInput = ({ rows, count }: Step): DrinkInput => ({ ...rows[0]!.preview!, owned: true, count, price_paid: face(rows[0]!).price })

/**
 * Efter ett försök vars svar kom bort: har raden i listan redan antalet som skickades kom skrivningen fram.
 * shortcut: ändrar någon annan samma flaska just då märks det inte; en nyckel per ändring i Workern löser det.
 */
export function settle(rows: readonly BagRow[], drinks: readonly Drink[]): { left: BagRow[]; landed: Array<{ id: number; count: number; before: DrinkPatch }> } {
  const landed: Array<{ id: number; count: number; before: DrinkPatch }> = []
  const left = rows.flatMap((row) => {
    const { sent } = row
    if (!sent || sent.id === null) return [row]
    if (!drinks.some((d) => d.id === sent.id && d.owned && d.count === sent.count && row.preview && sameBottle(row.preview, d))) return [row]
    landed.push({ id: sent.id, count: sent.n, before: sent.before })
    const { sent: _sent, ...rest } = row
    return row.count > sent.n ? [{ ...rest, count: row.count - sent.n }] : []
  })
  return { left, landed }
}

/** Kassen ur webbläsarens lagring. Oläsligt eller gammalt innehåll ger en tom kasse, inte en krasch. */
export function parseBag(raw: string | null): BagRow[] {
  try {
    const rows = JSON.parse(raw ?? '[]') as unknown
    return Array.isArray(rows) ? rows.filter(isRow) : []
  } catch {
    return []
  }
}

function isRow(value: unknown): value is BagRow {
  const r = value as Partial<BagRow> | null
  return (
    typeof r?.key === 'string' &&
    Number.isInteger(r.count) &&
    r.count! > 0 &&
    (r.wish === null || Number.isInteger(r.wish)) &&
    (r.preview ? typeof r.preview.name === 'string' && ['wine', 'spirit', 'beer'].includes(r.preview.kind) : r.preview === null && typeof r.candidate?.name === 'string' && typeof r.candidate.number === 'string')
  )
}
