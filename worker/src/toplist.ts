// Topplistan i butiken (migrering 0011): betyg från vinsajter ihop med spegeln, och saldot för några viner i taget.
// Betygen samlas in av scripts/ratings.ts och postas hit med tjänstenyckeln; Workern hämtar aldrig själv från sajterna.
import { FatalError, NotFoundError } from '../../shared/errors.ts'
import { RATING_SOURCES, STOCK_BATCH, vintageMatch, type RatingRow, type RatingSource, type RatingsImport, type RatingsResult, type TopRating, type TopStock, type TopWine } from '../../shared/ratings.ts'
import { cached } from './cache.ts'
import { fetchStock, STOCK_TTL, validStore } from './stock.ts'
import { imageUrl } from './systembolaget.ts'

const MAX_ROWS = 2000
/** Länken visas i appen, så den måste gå till källan själv. */
const HOST: Record<RatingSource, string> = { munskankarna: 'https://www.munskankarna.se/', vinbetyget: 'https://vinbetyget.se/' }

function cleanRow(raw: unknown, source: RatingSource): RatingRow {
  const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>
  const { number, vintage, score, note, url, rated_on } = r
  if (typeof number !== 'string' || !/^\d{1,12}$/.test(number)) throw new FatalError('rating number must be digits')
  if (typeof vintage !== 'string' || !/^(|NV|(19|20)\d{2})$/.test(vintage)) throw new FatalError('rating vintage must be a year, NV or empty')
  if (score !== null && !(typeof score === 'number' && score > 0 && score <= 100)) throw new FatalError('rating score out of range')
  if (note !== null && !(typeof note === 'string' && note.length <= 100)) throw new FatalError('rating note must be short text')
  if (typeof url !== 'string' || url.length > 500 || !url.startsWith(HOST[source])) throw new FatalError('rating url must point at the source')
  if (rated_on !== null && !(typeof rated_on === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rated_on))) throw new FatalError('rated_on must be a date')
  return { number, vintage, score, note, url, rated_on }
}

/** Byter en källas betyg mot listan. Bara ändrade rader skrivs (D1:s dagskvot), och en tom lista nekas så ett trasigt skript inte tömmer källan. */
export async function importRatings(db: D1Database, body: unknown): Promise<RatingsResult> {
  const { source, rows } = (typeof body === 'object' && body !== null ? body : {}) as Partial<RatingsImport>
  if (!source || !RATING_SOURCES.includes(source)) throw new FatalError('unknown rating source')
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > MAX_ROWS) throw new FatalError(`rows must be 1 to ${MAX_ROWS} ratings`)
  const json = JSON.stringify(rows.map((r) => cleanRow(r, source)))
  // Listan går som en enda JSON-parameter: D1 tar högst 100 bundna värden per sats.
  const [written, removed] = await db.batch([
    db
      .prepare(
        `INSERT INTO wine_rating (source, number, vintage, score, note, url, rated_on)
         SELECT ?1, value ->> 'number', value ->> 'vintage', value ->> 'score', value ->> 'note', value ->> 'url', value ->> 'rated_on' FROM json_each(?2) WHERE true
         ON CONFLICT (source, number, vintage) DO UPDATE SET score = excluded.score, note = excluded.note, url = excluded.url, rated_on = excluded.rated_on
         WHERE (score, note, url, rated_on) IS NOT (excluded.score, excluded.note, excluded.url, excluded.rated_on)
         RETURNING number`,
      )
      .bind(source, json),
    db
      .prepare(
        `DELETE FROM wine_rating WHERE source = ?1 AND number || '|' || vintage NOT IN (SELECT (value ->> 'number') || '|' || (value ->> 'vintage') FROM json_each(?2))
         RETURNING number`,
      )
      .bind(source, json),
  ])
  return { rows: rows.length, changed: written!.results.length, removed: removed!.results.length }
}

interface Row extends RatingRow {
  source: RatingSource
  thin: string | null
  bold: string
  producer: string | null
  category: string | null
  country: string | null
  sold: string | null
  volume: number | null
  price: number | null
  assortment: string | null
  image: string | null
}

const MATCH_ORDER = { same: 0, unknown: 1, other: 2 } as const

/** Alla betygsatta viner som finns i spegeln. Har en källa betygsatt flera årgångar visas den som säljs nu, annars den senaste. */
export async function listToplist(db: D1Database): Promise<TopWine[]> {
  // json_extract i D1 i stället för JSON.parse här: flera hundra produkter ryms annars inte i gratisplanens CPU-tak.
  const { results } = await db
    .prepare(
      `SELECT r.*, p.json ->> 'productNameBold' AS bold, p.json ->> 'productNameThin' AS thin, p.json ->> 'producerName' AS producer,
              p.json ->> 'categoryLevel2' AS category, p.json ->> 'country' AS country, p.json ->> 'vintage' AS sold, p.json ->> 'volume' AS volume,
              p.json ->> 'priceInclVat' AS price, p.json ->> 'assortment' AS assortment, CASE WHEN p.json ->> 'hasImage' THEN p.json ->> 'productId' END AS image
       FROM wine_rating r JOIN sb_product p ON p.number = r.number
       WHERE p.json ->> 'assortment' IS NOT 'BS' -- ordervaror står inte i butik
       ORDER BY r.rated_on DESC, r.vintage DESC`,
    )
    .all<Row>()
  const wines = new Map<string, TopWine>()
  for (const r of results) {
    const vintage = r.sold ? Number(r.sold) : null
    const wine: TopWine = wines.get(r.number) ?? {
      number: r.number,
      name: [r.bold, r.thin].filter(Boolean).join(' '),
      producer: r.producer,
      category: r.category,
      country: r.country,
      vintage,
      volume_ml: r.volume,
      price: r.price,
      assortment: r.assortment,
      image_url: r.image ? imageUrl(r.image) : null,
      ratings: [],
    }
    wines.set(r.number, wine)
    const rating: TopRating = { source: r.source, vintage: r.vintage, score: r.score, note: r.note, url: r.url, rated_on: r.rated_on, match: vintageMatch(r.vintage, vintage) }
    const i = wine.ratings.findIndex((x) => x.source === r.source)
    if (i === -1) wine.ratings.push(rating)
    else if (MATCH_ORDER[rating.match] < MATCH_ORDER[wine.ratings[i]!.match]) wine.ratings[i] = rating
  }
  return [...wines.values()]
}

/** Numren ur frågan, högst STOCK_BATCH. Fler samtidiga frågor fick Systembolaget att stänga av nyckeln 2026-09-11. */
export function stockNumbers(param: string | null): string[] {
  const numbers = [...new Set((param ?? '').split(',').filter(Boolean))]
  if (numbers.length === 0 || numbers.length > STOCK_BATCH || !numbers.every((n) => /^\d{1,12}$/.test(n))) throw new FatalError(`numbers must be 1 to ${STOCK_BATCH} product numbers`)
  return numbers
}

/**
 * Saldot i en butik för högst fyra viner. Bara nummer med betyg slås upp, så vägen inte blir ett öppet lager-API.
 * Ett vin som inte gick att fråga om får stock null; svarar inget alls kastas felet.
 */
export async function toplistStock(db: D1Database, store: string, numbers: string[], apiKey: string): Promise<TopStock[]> {
  if (!validStore(store)) throw new FatalError('store must be four digits')
  const { results } = await db
    .prepare(
      `SELECT number, json ->> 'productId' AS id FROM sb_product
       WHERE number IN (${numbers.map(() => '?').join(', ')}) AND EXISTS (SELECT 1 FROM wine_rating r WHERE r.number = sb_product.number)`,
    )
    .bind(...numbers)
    .all<{ number: string; id: string }>()
  const answers = await Promise.allSettled(
    results.map(async ({ number, id }): Promise<TopStock> => {
      try {
        // Samma cachenyckel som /api/stock: en flaska kollad på Önskelistan kostar inget här.
        const found = await cached(`stock:${store}:${id}`, STOCK_TTL, () => fetchStock(store, id, apiKey))
        return { number, stock: found.in_assortment ? found.stock : 0, shelf: found.shelf }
      } catch (error) {
        if (error instanceof NotFoundError) return { number, stock: 0, shelf: null }
        throw error
      }
    }),
  )
  const failed = answers.filter((a) => a.status === 'rejected')
  if (failed.length > 0 && failed.length === answers.length) throw failed[0]!.reason
  for (const f of failed) console.error('toplist stock failed', f.reason)
  return answers.map((a, i) => (a.status === 'fulfilled' ? a.value : { number: results[i]!.number, stock: null, shelf: null }))
}
