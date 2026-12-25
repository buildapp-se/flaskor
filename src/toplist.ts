import type { TopStock, TopWine } from '../shared/ratings.ts'

// Urval och ordning i Topplistan i butiken. Rena funktioner, vyn ligger i views/Toplist.tsx.

/** Så många viner frågas per tryck, fyra åt gången. Systembolaget stängde av nyckeln för en skur 2026-09-11. */
export const CHECK_MAX = 40

/** Prisgränser i kronor: från och med, till men inte med. */
export const PRICES = {
  all: [0, Infinity],
  low: [0, 120],
  mid: [120, 200],
  high: [200, 300],
  top: [300, Infinity],
} as const
export type PriceKey = keyof typeof PRICES
export type TopSort = 'rating' | 'price'

export interface TopFilter {
  category: string | null
  price: PriceKey
}

export function inFilter(wine: TopWine, { category, price }: TopFilter): boolean {
  const [from, to] = PRICES[price]
  // Utan känt pris syns vinet bara när inget pris är valt.
  const priced = price === 'all' || (wine.price !== null && wine.price >= from && wine.price < to)
  return priced && (category === null || wine.category === category)
}

/**
 * Poängen att sortera på. Topplisteplats utan poäng kommer efter alla poäng, för källorna har olika skalor och räknas
 * inte om till varandra. Ett betyg för en annan årgång än den som säljs hamnar sist.
 */
function rank(wine: TopWine): number {
  const valid = wine.ratings.filter((r) => r.match !== 'other')
  if (valid.length === 0) return -1
  return Math.max(...valid.map((r) => r.score ?? 0))
}

const byPrice = (a: TopWine, b: TopWine) => (a.price ?? Infinity) - (b.price ?? Infinity) || 0

/** Högst betyg först, billigast först vid lika. Eller bara billigast först. */
export function sortWines(wines: TopWine[], sort: TopSort): TopWine[] {
  return [...wines].sort((a, b) => (sort === 'rating' ? rank(b) - rank(a) || byPrice(a, b) : byPrice(a, b) || rank(b) - rank(a)))
}

/**
 * Vinerna som är kvar att fråga butiken om, i den ordning de ska frågas. `main` är det ett tryck tar.
 * Med butikens sortimentslista: vinerna den för, högst betyg först, och resten i `extra`, senast provade först, eftersom det
 * bara är det nytillkomna listan kan ha missat. Utan lista: allt, fast sortiment först, för det står i flest butiker.
 */
export function toCheck(wines: TopWine[], stock: Record<string, TopStock>, carried: string[] | null): { main: TopWine[]; extra: TopWine[] } {
  const left = sortWines(wines, 'rating').filter((w) => (stock[w.number]?.stock ?? null) === null)
  // sort är stabil: betygsordningen står kvar mellan lika.
  if (carried === null) {
    const fixed = (w: TopWine) => (w.assortment?.startsWith('FS') ? 0 : 1)
    return { main: left.sort((a, b) => fixed(a) - fixed(b)), extra: [] }
  }
  const has = new Set(carried)
  const tasted = (w: TopWine) => w.ratings.map((r) => r.rated_on ?? '').sort().at(-1) ?? ''
  return { main: left.filter((w) => has.has(w.number)), extra: left.filter((w) => !has.has(w.number)).sort((a, b) => tasted(b).localeCompare(tasted(a))) }
}

const WEEK_MS = 7 * 86_400_000
/** Är butikens lista så gammal att nya viner kan saknas? Den förnyas ungefär varje vecka. */
export function isOld(at: string, now = Date.now()): boolean {
  return now - Date.parse(at) > WEEK_MS
}
