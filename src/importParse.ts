import { FatalError } from '../shared/errors.ts'
import { LONG_TEXT_MAX, TEXT_MAX } from '../shared/sanitize.ts'
import type { DrinkInput, Kind, Preview } from '../shared/types.ts'
import { ruleOfThumb } from '../shared/window.ts'

// Bulkimport (BACKLOG 40): AI:n svarar med en JSON-lista enligt prompten i strings.ts. Den här läsaren är förlåtande:
// kodstaket, text före och efter listan, artikelnummer med mellanslag, tal som strängar. Rader utan namn hoppas över.

export interface ImportedRow {
  nr: string | null
  name: string
  vintage: number | null
  price: number | null
  count: number
  kind: Kind
  /** Tillägg 2026-12-03, så en färdig källare från Excel eller CellarTracker inte tappar färg, fönster och kommentarer. */
  category: string | null
  producer: string | null
  drink_from: number | null
  drink_to: number | null
  note: string | null
  rating: number | null
  /** Bara i utkastet som Importera själv skriver medan den sparar: radens nyckel (`once` i api.ts) och valda mål. */
  once?: string
  dest?: 'wishlist' | 'cellar' | 'bar'
}

/** Chips och tumregel går på Systembolagets exakta kategorinamn, så "rött", "Vitt" och "red" skrivs om till dem. */
const CATEGORY: ReadonlyArray<[RegExp, string]> = [
  [/^(rött|röd|red)/i, 'Rött vin'],
  [/^(vit|white)/i, 'Vitt vin'],
  [/^ros/i, 'Rosévin'],
  [/^(mousserande|bubbel|sparkling|champagne)/i, 'Mousserande vin'],
]

function str(v: unknown, max: number): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim().slice(0, max) : null
}

function year(v: unknown): number | null {
  const n = num(v)
  return n !== null && n >= 1900 && n <= 2100 ? Math.round(n) : null
}

function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v < 0 ? null : v
  if (typeof v === 'string') {
    const cleaned = v
      .replace(/[^\d.,-]/g, '')
      // "ca. 50" och "179:-"
      .replace(/^[.,]+|-+$/g, '')
      // Punkt eller komma före exakt tre siffror skiljer tusental: "1.299 kr" är inte 1,30.
      .replace(/[.,](?=\d{3}(?!\d))/g, '')
      .replace(',', '.')
    // Number('') är 0: text utan siffror ("okänt") ska bli tomt, inte 0 kr.
    const n = Number(cleaned)
    return /\d/.test(cleaned) && Number.isFinite(n) && n >= 0 ? n : null
  }
  return null
}

export function parseImport(text: string): ImportedRow[] {
  const start = text.indexOf('[')
  const end = text.lastIndexOf(']')
  if (start === -1 || end === -1 || end < start) throw new FatalError('no json list in text')
  let items: unknown
  try {
    items = JSON.parse(text.slice(start, end + 1))
  } catch {
    throw new FatalError('json list does not parse')
  }
  if (!Array.isArray(items)) throw new FatalError('json is not a list')
  const rows: ImportedRow[] = []
  for (const item of items) {
    if (typeof item !== 'object' || item === null) continue
    const o = item as Record<string, unknown>
    const name = typeof o['namn'] === 'string' ? o['namn'].trim() : typeof o['name'] === 'string' ? o['name'].trim() : ''
    if (name === '') continue
    const rawNr = o['nr'] ?? o['artikelnummer'] ?? null
    const digits = rawNr === null || rawNr === undefined ? '' : String(rawNr).replace(/\D/g, '')
    const count = num(o['antal'] ?? o['count'])
    const kind = String(o['typ'] ?? o['kind'] ?? 'vin').toLowerCase()
    const category = str(o['kategori'] ?? o['category'], TEXT_MAX)
    const from = year(o['drick_fran'] ?? o['drick_från'] ?? o['drink_from'])
    const to = year(o['drick_till'] ?? o['drink_to'])
    const rating = num(o['betyg'] ?? o['rating'])
    const dest = (['wishlist', 'cellar', 'bar'] as const).find((d) => d === o['dest'])
    rows.push({
      nr: /^\d{4,7}$/.test(digits) ? digits : null,
      name: name.slice(0, TEXT_MAX),
      vintage: year(o['argang'] ?? o['årgång'] ?? o['vintage']),
      price: num(o['pris'] ?? o['price']),
      count: count !== null && count >= 1 ? Math.round(count) : 1,
      kind: kind === 'sprit' || kind === 'spirit' ? 'spirit' : kind === 'öl' || kind === 'ol' || kind === 'beer' ? 'beer' : 'wine',
      category: category === null ? null : (CATEGORY.find(([re]) => re.test(category))?.[1] ?? category),
      producer: str(o['producent'] ?? o['producer'], TEXT_MAX),
      // Ett fönster som slutar före det börjar är en felläsning: hellre inget än ett rött piller på allt.
      drink_from: from !== null && to !== null && from > to ? null : from,
      drink_to: from !== null && to !== null && from > to ? null : to,
      note: str(o['anteckning'] ?? o['note'], LONG_TEXT_MAX),
      rating: rating !== null && rating >= 1 && rating <= 5 ? rating : null,
      ...(typeof o['once'] === 'string' && /^[\w-]{8,80}$/.test(o['once']) ? { once: o['once'] } : {}),
      ...(dest ? { dest } : {}),
    })
  }
  return rows
}

/**
 * Raden som sparas: Systembolagets fält när numret hittades, annars bara det AI:n gav. Listans egna uppgifter
 * (årgång, fönster, anteckning, betyg) vinner över Systembolagets och tumregelns: det är ägarens källare som flyttas.
 */
export function toDrinkInput(input: ImportedRow, preview: Preview | null, owned: boolean, count: number): DrinkInput {
  const base: DrinkInput = preview ?? {
    kind: input.kind, owned: false, name: input.name, producer: null, vintage: null, country: null, region: null, category: null,
    style: null, grapes: null, volume_ml: null, alcohol: null, source_kind: 'manual', source_id: null, source_url: null, image_url: null, sb_product_id: null, sb_assortment: null, price_paid: null,
    price_current: null, price_checked_at: null, availability: 'unknown', count: 0, open_level: null, drink_from: null, drink_to: null, serve_temp: null,
    decant_hours: null, food: null, note: null, taste: null, vivino_rating: null, vivino_count: null, vivino_url: null, vivino_checked_at: null, rating: null, rating_url: null,
  }
  // Sprit och öl har inget fönster (CONTEXT §Pillerlogiken). Har listan ett, gäller hela paret och inte halva tumregeln.
  const own = base.kind === 'wine' && (input.drink_from !== null || input.drink_to !== null)
  // Tumregelns fönster räknades på Systembolagets årgång. Källarens flaska är ofta äldre (eller nyare): räkna om
  // på listans årgång med samma regel som Workern (`toPreview`), annars får en 2016:a fönstret för 2023.
  const vintage = input.vintage ?? base.vintage
  const rule = preview !== null && preview.source_kind === 'systembolaget' && vintage !== preview.vintage
    ? ruleOfThumb(base.kind, base.category, vintage, base.price_current, [base.grapes, base.region].filter(Boolean).join(', ') || null)
    : undefined
  const window = rule === undefined ? base : { drink_from: rule?.drink_from ?? null, drink_to: rule?.drink_to ?? null }
  return {
    ...base,
    vintage,
    producer: base.producer ?? input.producer,
    category: base.category ?? input.category,
    drink_from: own ? input.drink_from : window.drink_from,
    drink_to: own ? input.drink_to : window.drink_to,
    note: input.note ?? base.note,
    rating: input.rating ?? base.rating,
    owned,
    count: owned ? count : 0,
    price_paid: owned ? (input.price ?? base.price_current) : null,
    price_current: base.price_current ?? input.price,
  }
}
