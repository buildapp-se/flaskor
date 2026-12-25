// Kontraktet för betyg från vinsajter: scripts/ratings.ts samlar in, Workern sparar, vyn Topplistan i butiken visar.

/** Munskänkarna har poäng (upp till 20) och årgång. Vinbetyget har bara topplistor, utan synlig poäng eller årgång. */
export const RATING_SOURCES = ['munskankarna', 'vinbetyget'] as const
export type RatingSource = (typeof RATING_SOURCES)[number]

/** Munskänkarnas egen gräns för "Högklassigt vin". Lägre betyg sparas inte. */
export const HIGH_SCORE = 15

/** Så många viner per anrop till GET /api/toplist/stock: lika många samtidiga frågor till Systembolaget som Önskelistans koll. */
export const STOCK_BATCH = 4

/** Ett betyg som skriptet skickar det. `number` är hela artikelnumret, `vintage` '2022', 'NV' eller '' (källan säger inget). */
export interface RatingRow {
  number: string
  vintage: string
  score: number | null
  /** Munskänkarnas prisvärdhet ("Mer än prisvärt") eller Vinbetygets lista ("Vita viner 110-140 kr"). */
  note: string | null
  url: string
  /** Provningsdatum, YYYY-MM-DD. */
  rated_on: string | null
}

/** POST /api/ratings: källans hela lista på en gång. Rader som inte är med tas bort. */
export interface RatingsImport {
  source: RatingSource
  rows: RatingRow[]
}

export interface RatingsResult {
  rows: number
  changed: number
  removed: number
}

/**
 * Gäller betyget flaskan Systembolaget säljer nu? `same`: samma årgång, eller båda utan. `other`: en annan årgång.
 * `unknown`: någon av sidorna säger ingen årgång, så det går inte att avgöra.
 */
export type VintageMatch = 'same' | 'other' | 'unknown'

export function vintageMatch(rated: string, sold: number | null): VintageMatch {
  if (rated === '') return 'unknown'
  if (rated === 'NV') return sold === null ? 'same' : 'unknown'
  if (sold === null) return 'unknown'
  return Number(rated) === sold ? 'same' : 'other'
}

export interface TopRating extends Omit<RatingRow, 'number'> {
  source: RatingSource
  match: VintageMatch
}

/** En vara i GET /api/toplist: spegelns uppgifter och högst ett betyg per källa. */
export interface TopWine {
  number: string
  name: string
  producer: string | null
  category: string | null
  country: string | null
  /** Årgången Systembolaget säljer enligt spegeln. Butiken kan ha en äldre kvar på hyllan. */
  vintage: number | null
  volume_ml: number | null
  price: number | null
  assortment: string | null
  image_url: string | null
  ratings: TopRating[]
}

/** Saldot för ett vin i GET /api/toplist/stock. `stock` null: Systembolaget svarade inte för just det vinet. */
export interface TopStock {
  number: string
  stock: number | null
  shelf: string | null
}

/** GET /api/toplist/carried: de betygsatta viner en butik för, enligt en lista som lästes `at` (ISO-tid). */
export interface Carried {
  at: string
  numbers: string[]
}
