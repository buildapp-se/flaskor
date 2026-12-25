// Betyg till vyn Topplistan i butiken (migrering 0012). Körs för hand, inget schema:
//   FLASKOR_SERVICE_TOKEN=<tjänstenyckeln> npm run ratings
//   FLASKOR_API=http://127.0.0.1:8787 för en lokal Worker, --dry för att bara läsa och räkna.
// Läser Munskänkarnas provningar och Vinbetygets topplistor (jämförelsen står i docs/VINBETYG.md), en sida i taget med
// paus, bara sidor robots.txt tillåter. Minsta fel, också 403, stoppar hela körningen innan något skrivits: kringgå aldrig.
// Betygen är andras uppgifter. De hör hemma i D1 och ska aldrig checkas in här.
import { FatalError, TransientError } from '../shared/errors.ts'
import { HIGH_SCORE, type RatingRow, type RatingsImport, type RatingsResult } from '../shared/ratings.ts'
import { retry } from '../shared/retry.ts'
import { articleIndex, parseTasting, parseToplist, robotsAllow, tastingPaths, type RawRating } from './ratingSources.ts'

const DUMP_URL = 'https://susbolaget.emrik.org/v1/products'
const USER_AGENT = 'wine-list-reader/1.0 (personal use, low volume)'
const PAUSE_MS = 2000

const MUNSKANKARNA = 'https://www.munskankarna.se'
/** Provningstyper vars viner står i butik, och hur många av de senaste provningarna som läses. Ordervaror och webbviner gör det inte. */
const TASTINGS = [
  ['ordinarie-sortimentet', 20],
  ['tillfalligt-sortiment', 20],
  ['lokalt-och-smaskaligt', 6],
] as const

const VINBETYGET = 'https://vinbetyget.se'
const TOPLISTS: Array<[path: string, label: string, box?: boolean]> = [
  ['/roda-viner-under-120-kr', 'Röda viner under 120 kr'],
  ['/roda-viner-120-150-kr', 'Röda viner 120-150 kr'],
  ['/roda-viner-150-200-kr', 'Röda viner 150-200 kr'],
  ['/roda-viner-over-200-kr', 'Röda viner över 200 kr'],
  ['/roda-viner-boxviner', 'Röda boxviner', true],
  ['/vita-viner-under-110-kr', 'Vita viner under 110 kr'],
  ['/vita-viner-110-140-kr', 'Vita viner 110-140 kr'],
  ['/vita-viner-over-140-kr', 'Vita viner över 140 kr'],
  ['/vita-viner-boxviner', 'Vita boxviner', true],
  ['/rosevin', 'Roséviner'],
  ['/rose-boxviner', 'Rosévin i box', true],
  ['/rosebubbel/basta-rosebubbel', 'Rosébubbel'],
  ['/cava', 'Cava'],
  ['/mousserande-viner', 'Mousserande viner'],
  ['/prosecco', 'Prosecco'],
  ['/champagne-under-400kr', 'Champagne under 400 kr'],
  ['/champagne-over-400kr', 'Champagne över 400 kr'],
]

const dry = process.argv.includes('--dry')
const api = (process.env['FLASKOR_API'] ?? 'https://flaskor-api.buildapp.se').replace(/\/$/, '')
const token = process.env['FLASKOR_SERVICE_TOKEN']
if (!token && !dry) {
  console.error('FLASKOR_SERVICE_TOKEN saknas')
  process.exit(2)
}

async function get(url: string): Promise<string> {
  await new Promise((r) => setTimeout(r, PAUSE_MS))
  const response = await fetch(url, { headers: { 'user-agent': USER_AGENT } })
  if (!response.ok) throw new Error(`${url} svarade ${response.status}, körningen stoppad och inget skrivet`)
  return response.text()
}

/** En hämtare för en sajt som vägrar sidor sajtens robots.txt stänger. */
async function site(origin: string): Promise<(path: string) => Promise<string>> {
  const robots = await get(`${origin}/robots.txt`)
  return (path) => {
    if (!robotsAllow(robots, path)) throw new Error(`robots.txt tillåter inte ${origin}${path}, körningen stoppad`)
    return get(origin + path)
  }
}

/** En sida utan viner betyder att sajten bytt form: stoppa hellre än att tömma listan. */
function some<T>(rows: T[], where: string): T[] {
  if (rows.length === 0) throw new Error(`hittade inget på ${where}, sidan ser ny ut`)
  return rows
}

async function munskankarna(): Promise<RawRating[]> {
  const page = await site(MUNSKANKARNA)
  const out: RawRating[] = []
  for (const [type, newest] of TASTINGS) {
    const paths = some(tastingPaths(await page(`/sv/vinlocus/provningstyp/${type}`)), type).slice(0, newest)
    let found = 0
    for (const path of paths) {
      const rows = parseTasting(await page(path), MUNSKANKARNA)
      found += rows.length
      out.push(...rows)
    }
    if (found === 0) throw new Error(`inga viner i ${paths.length} provningar av typen ${type}, sidorna ser nya ut`)
  }
  return out.filter((r) => (r.score ?? 0) >= HIGH_SCORE)
}

async function vinbetyget(): Promise<RawRating[]> {
  const page = await site(VINBETYGET)
  const out: RawRating[] = []
  for (const [path, label, box] of TOPLISTS) out.push(...some(parseToplist(await page(path), VINBETYGET, label, box === true), path))
  return out
}

const dump = (await (await fetch(DUMP_URL, { headers: { 'user-agent': USER_AGENT, accept: 'application/json' } })).json()) as Record<string, unknown>[]
if (!Array.isArray(dump) || dump.length < 10_000) throw new Error('Systembolagsdumpen ser fel ut')
const find = articleIndex(
  dump.map((r) => ({
    number: String(r['productNumber']),
    short: String(r['productNumberShort']),
    name: [r['productNameBold'], r['productNameThin'], r['producerName']].filter(Boolean).join(' '),
    volume: Number(r['volume']),
  })),
)

// Båda källorna läses klart innan något skickas: stoppas en, är allt som det var.
const collected = [
  { source: 'munskankarna', raw: await munskankarna() },
  { source: 'vinbetyget', raw: await vinbetyget() },
] as const
for (const { source, raw } of collected) {
  // Samma vin och årgång i två provningar: den senaste gäller. På två topplistor: den första.
  const byKey = new Map<string, RatingRow>()
  let unmatched = 0
  for (const { name, box, number: listed, ...rest } of raw) {
    const number = find({ name, box, number: listed })
    if (number === null) {
      unmatched++
      if (dry) console.log(`  utan träff: ${source} ${listed} ${name}`)
      continue
    }
    const key = `${number}|${rest.vintage}`
    const before = byKey.get(key)
    if (!before || (rest.rated_on ?? '') > (before.rated_on ?? '')) byKey.set(key, { number, ...rest })
  }
  const rows = [...byKey.values()]
  if (dry) {
    console.log(`${source}: ${rows.length} betyg, ${unmatched} utan säker träff i sortimentet. Inget skickat.`)
    continue
  }
  // Tål att göras om: Workern byter hela källan i ett svep och skriver bara det som ändrats.
  const result = await retry(async () => {
    const response = await fetch(`${api}/api/ratings`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ source, rows } satisfies RatingsImport),
    })
    if (!response.ok) {
      const message = `POST /api/ratings ${response.status}: ${await response.text()}`
      throw response.status === 429 || response.status >= 500 ? new TransientError(message) : new FatalError(message, response.status)
    }
    return (await response.json()) as RatingsResult
  })
  console.log(`${source}: ${result.rows} betyg (${result.changed} ändrade, ${result.removed} borttagna), ${unmatched} utan säker träff i sortimentet`)
}
