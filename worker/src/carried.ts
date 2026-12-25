// Vad en butik för (2026-12-25): artikelnumren ur https://github.com/CG573/databolaget, grenen data, en fil per butik
// (6 till 39 kB, förnyas ungefär varje vecka). Ett hobbyprojekt utan licens som kan försvinna när som helst: listan läses
// vid behov, cachas några timmar och sparas aldrig, och felar den frågar vyn Topplistan i butiken i sin gamla ordning.
import { FatalError, NotFoundError, TransientError } from '../../shared/errors.ts'
import type { Carried } from '../../shared/ratings.ts'
import { cached } from './cache.ts'
import { validStore } from './stock.ts'

const LISTS = 'https://raw.githubusercontent.com/CG573/databolaget/data/stores'
const TTL = 6 * 3600
const TIMEOUT_MS = 5000
/** Största filen var 39 kB och 4 900 varor. Mycket större än så är inte en butikslista. */
const MAX_CHARS = 300_000

/** Filen är en främmande persons text: fel butik, omöjligt datum eller annat än artikelnummer fäller hela listan. */
export function parseCarried(text: string, store: string, now = Date.now()): Carried {
  const bad = (why: string) => new FatalError(`store list ${why}`, 502)
  if (text.length > MAX_CHARS) throw bad('too large')
  let body: { id?: unknown; fetchedAt?: unknown; products?: unknown } | null
  try {
    body = JSON.parse(text) as typeof body
  } catch {
    throw bad('is not JSON')
  }
  const { id, fetchedAt, products } = body ?? {}
  if (id !== store) throw bad('is for another store')
  const time = typeof fetchedAt === 'string' ? Date.parse(fetchedAt) : NaN
  if (!(time <= now + 86_400_000)) throw bad('has no valid date')
  if (!Array.isArray(products) || products.length === 0 || !products.every((n): n is string => typeof n === 'string' && /^\d{1,12}$/.test(n))) throw bad('has no product numbers')
  return { at: new Date(time).toISOString(), numbers: products }
}

async function fetchCarried(store: string): Promise<Carried> {
  let text: string
  try {
    const response = await fetch(`${LISTS}/${store}.json`, { redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) })
    if (response.status === 404) throw new NotFoundError(`no list for store ${store}`)
    if (!response.ok) throw new TransientError(`store list answered ${response.status}`)
    text = await response.text()
  } catch (error) {
    if (error instanceof FatalError || error instanceof TransientError) throw error
    throw new TransientError(`store list unreachable: ${String(error)}`)
  }
  return parseCarried(text, store)
}

/** De betygsatta vinerna som butiken för enligt listan. Kastar när listan saknas, inte svarar eller ser fel ut. */
export async function carriedRated(db: D1Database, store: string): Promise<Carried> {
  if (!validStore(store)) throw new FatalError('store must be four digits')
  const list = await cached(`carried:${store}`, TTL, () => fetchCarried(store))
  const { results } = await db.prepare('SELECT DISTINCT number FROM wine_rating').all<{ number: string }>()
  const rated = new Set(results.map((r) => r.number))
  return { at: list.at, numbers: list.numbers.filter((n) => rated.has(n)) }
}
