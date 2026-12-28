import { FatalError, NotFoundError, TransientError } from '../../shared/errors.ts'
import type { AssortmentChunk, AssortmentResult } from '../../shared/assortment.ts'
import { IMPORT_WEIGHT_MAX, type Candidate, type Drink, type DrinkPatch, type LabelGuess, type Preview, type ScanResult, type Stock, type Tasting } from '../../shared/types.ts'
import { authenticate, type Identity } from './auth.ts'
import { finishAssortment, getMirrored, getMirroredMany, isFresh, searchMirror, upsertAssortment } from './assortment.ts'
import { cached } from './cache.ts'
import { carriedRated } from './carried.ts'
import { fetchCaviste, parseCavistePage, parseCavisteUrl } from './caviste.ts'
import { deleteDrink, deleteTasting, exportHousehold, forgetOnce, getDrink, importDrinks, insertDrink, insertTasting, listAllDrinks, listDrinks, listTastings, sanitize, sanitizeTasting, updateDrink, updateDrinks } from './db.ts'
import { deleteAccount, getAccount, householdOf, joinHousehold, renameHousehold } from './household.ts'
import { findByEan, labelImage, normalizeEan, queries, rank, readLabel, searchOnce, searchProducts, validEan } from './scan.ts'
import { authenticateSipdeck, createCode, linkedBottles, LinkError, listLinks, redeemCode, revokeLink, unlinkSelf } from './sipdeck.ts'
import { fetchStock, STOCK_TTL } from './stock.ts'
import { fetchProduct, parseProductNumber, toPreview, type Product } from './systembolaget.ts'
import { importRatings, listToplist, stockNumbers, toplistStock } from './toplist.ts'
import { fetchWine, findVivino, parseVivinoUrl, parseWinePage, queryFor, refreshVivino, VIVINO_MAX_AGE_DAYS, vivinoDue, vivinoPatch, vivinoToPreview } from './vivino.ts'

// Inloggning (beslut 2, 2026-09-15): Firebase ID-token per användare, eller grindkoden (secreten SERVICE_TOKEN) som tjänsteåtkomst
// till hushåll 1 för nattskriptet och skripten. Se worker/src/auth.ts och household.ts.
// GEMINI_API_KEY och SB_API_KEY (2026-09-08) är secrets för skanningen: saknas Gemini svarar /api/scan 500 på foton,
// saknas Systembolagsnyckeln blir kandidatlistan tom och användaren får fylla i själv.
type GateEnv = Env & { SERVICE_TOKEN?: string; GEMINI_API_KEY?: string; SB_API_KEY?: string }

/** Nattens tak (beslut 23): så många produktsidor hämtas per körning. Rader som spegeln känner till kostar ingen sida och räknas inte. */
const NIGHTLY_CAP = 50
/** Cache API (2026-09-12): Systembolagets eget sök säger max-age=1800. */
const SEARCH_TTL = 1800
/** Vivino: så många viner får nytt betyg per natt (saknat eller äldre än 30 dagar). */
const VIVINO_CAP = 20
/** Tak på kroppen före JSON-tolkningen (OWASP 2026-09-16, A04). Ett foto får 3 MB, spegelbitarna 2 MB, allt annat 64 KB. */
const BODY_MAX = 65_536
const SCAN_BODY_MAX = 3_000_000
/** Spegelbitarna (300 rader) och testets överfulla bit: bara grindkoden når routen. */
const ASSORTMENT_BODY_MAX = 2_000_000
/** Geminis fria nivå är gemensam (~1 500 foton per dag): tak per konto och dygn, och ett globalt (OWASP 2026-09-16, A04). */
export const SCAN_DAILY = { perUid: 50, total: 1_200 }

export default {
  async fetch(request: Request, env: GateEnv): Promise<Response> {
    const origin = request.headers.get('origin')
    const headers = corsHeaders(origin, env.FRONTEND_ORIGINS)
    try {
      if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
      if (origin && !allowedOrigins(env.FRONTEND_ORIGINS).includes(origin)) throw new FatalError('origin not allowed', 403)
      const body = await route(request, env)
      if (body === null) return new Response(null, { status: 204, headers })
      return Response.json(body, { headers })
    } catch (error) {
      const status = error instanceof FatalError ? error.status : error instanceof TransientError ? 503 : 500
      if (status === 500) console.error(error)
      // Ett oväntat fel loggas men ekas inte: meddelandet kan bära SQL eller en leverantörs svar (OWASP 2026-09-16, låg).
      const message = status === 500 ? 'internal error' : error instanceof Error ? error.message : 'unknown error'
      // Sipdeck-klienten skiljer en bekräftat borttagen koppling från ett tillfälligt fel på koden, inte på texten.
      return Response.json(error instanceof LinkError ? { error: message, code: error.code } : { error: message }, { status, headers })
    }
  },

  async scheduled(_controller: ScheduledController, env: GateEnv): Promise<void> {
    await refreshAll(env.DB, { kind: 'service' })
  },
} satisfies ExportedHandler<GateEnv>

async function route(request: Request, env: GateEnv): Promise<unknown> {
  const url = new URL(request.url)
  const { method } = request
  const path = url.pathname.replace(/\/$/, '')

  if (method === 'GET' && path === '/health') return { ok: true }
  if (!path.startsWith('/api/')) throw new NotFoundError('no such route')

  // Utan konto (2026-09-15): gäster i appen får slå upp flaskor, men inget som läser eller skriver ett hushåll.
  // Taket räknas per IP-adress. Ett anrop med Authorization går alltid den vanliga vägen, så en trasig token ger 401.
  if (!request.headers.has('authorization') && method === 'GET' && ANONYMOUS_LOOKUPS.has(path)) {
    const { success } = await env.LOOKUP_LIMIT.limit({ key: `ip:${request.headers.get('cf-connecting-ip') ?? 'unknown'}` })
    if (!success) throw new FatalError('too many requests, wait a minute', 429)
    return lookup(path, url, env)
  }

  // Sipdeck-kontots egna vägar (ADR 0001): här gäller Sipdecks ID-token och inget annat. De ligger före den vanliga
  // inloggningen, som bara känner Flaskors projekt, och skapar aldrig något hushåll åt anroparen.
  if (path === '/api/sipdeck/link' || path === '/api/sipdeck/bottles') {
    const sipdeck = await authenticateSipdeck(request, env)
    const limit = async (limiter: RateLimit) => {
      if (!(await limiter.limit({ key: `sipdeck:${sipdeck.uid}` })).success) throw new FatalError('too many requests, wait a minute', 429)
    }
    if (method === 'GET' && path === '/api/sipdeck/bottles') {
      await limit(env.LOOKUP_LIMIT)
      return linkedBottles(env.DB, sipdeck)
    }
    if (method === 'POST' && path === '/api/sipdeck/link') {
      // Samma snäva tak som inbjudningskoden: en kod ska inte gå att gissa i en loop.
      await limit(env.SCAN_LIMIT)
      return redeemCode(env.DB, sipdeck, await readJson(request))
    }
    if (method === 'DELETE' && path === '/api/sipdeck/link') {
      await limit(env.LOOKUP_LIMIT)
      await unlinkSelf(env.DB, sipdeck)
      return null
    }
    throw new NotFoundError('no such route')
  }

  const who = await authenticate(request, env)
  const hh = await householdOf(env.DB, who)
  const user = (): Identity & { kind: 'user' } => {
    if (who.kind !== 'user') throw new FatalError('requires a signed-in account', 403)
    return who
  }
  // Varje anrop stryps per konto (OWASP 2026-11-24, A04), läsningarna också: en export av ett fullt hushåll läser
  // tusentals rader, och D1:s läskvot delas av hela Cloudflare-kontot, Sipdeck med. Allt som skriver räknas dessutom
  // mot ett dagstak (OWASP 2026-10-16): 60 anrop i minuten räcker ensamt till att tömma skrivkvoten på ett dygn.
  await throttle(env.LOOKUP_LIMIT, who)
  if (method !== 'GET' && who.kind === 'user') await countWrite(env.DB, who.uid, path === '/api/drinks/import' ? IMPORT_WEIGHT_MAX : 1)

  if (method === 'GET' && path === '/api/ping') return null
  if (method === 'GET' && path === '/api/me') return getAccount(env.DB, who, hh)
  if (method === 'DELETE' && path === '/api/me') {
    await deleteAccount(env.DB, user(), hh)
    return null
  }
  if (method === 'PATCH' && path === '/api/household') {
    await renameHousehold(env.DB, hh, await readJson(request))
    return null
  }
  if (method === 'POST' && path === '/api/household/join') {
    // Samma snäva tak som skanningen: en inbjudningskod (och grindkoden) ska inte gå att gissa i en loop.
    await throttle(env.SCAN_LIMIT, who)
    await joinHousehold(env.DB, user(), hh, await readJson(request))
    return null
  }
  // Hushållets sida av Sipdeck-kopplingen: en medlem skapar engångskoden, ser kopplade konton och återkallar dem.
  if (method === 'POST' && path === '/api/sipdeck/code') {
    await throttle(env.SCAN_LIMIT, who)
    return createCode(env.DB, user(), hh)
  }
  if (method === 'GET' && path === '/api/sipdeck/links') return { links: await listLinks(env.DB, hh) }
  const sipdeckLink = path.match(/^\/api\/sipdeck\/links\/(\d+)$/)
  if (sipdeckLink?.[1] && method === 'DELETE') {
    user()
    await revokeLink(env.DB, hh, Number(sipdeckLink[1]))
    return null
  }
  if (method === 'GET' && path === '/api/drinks') return { drinks: await listDrinks(env.DB, hh) }
  // Hela hushållet som en fil (2026-09-15): rader och alla avsmakningar i ett anrop.
  if (method === 'GET' && path === '/api/export') return exportHousehold(env.DB, hh)
  // En gästs lokala flaskor in i kontot (2026-09-15), i bitar om högst 40 rader och avsmakningar per anrop.
  if (method === 'POST' && path === '/api/drinks/import') {
    // Dagstaket räknar skrivna rader: anropet är redan räknat som IMPORT_WEIGHT_MAX ovan, resten läggs på här.
    const extra = async (rows: number) => {
      if (who.kind === 'user' && rows > IMPORT_WEIGHT_MAX) await countWrite(env.DB, who.uid, rows - IMPORT_WEIGHT_MAX)
    }
    return { imported: await importDrinks(env.DB, hh, await readJson(request), extra, onceKey(url, hh)) }
  }
  if (method === 'POST' && path === '/api/drinks') {
    return insertDrink(env.DB, hh, await withVivino(sanitize(await readJson(request))), onceKey(url, hh))
  }
  // Nattjobbet och spegelimporten rör alla hushåll och hela spegeln: bara grindkoden, aldrig ett konto.
  if (method === 'POST' && path === '/api/refresh-all') return refreshAll(env.DB, service(who))
  // Spegelimporten (migrering 0006): nattskriptet postar dumpen i bitar, sist done. Se worker/src/assortment.ts.
  if (method === 'POST' && path === '/api/assortment') {
    // Identiteten före kroppen: annars läser och tolkar ett vanligt konto 2 MB innan det får 403 (OWASP 2026-10-16).
    const proof = service(who)
    return assortment(await readJson(request, ASSORTMENT_BODY_MAX), env.DB, proof)
  }
  // Betygen till Topplistan i butiken (migrering 0012): scripts/ratings.ts, för hand.
  if (method === 'POST' && path === '/api/ratings') {
    service(who)
    return importRatings(env.DB, await readJson(request, ASSORTMENT_BODY_MAX))
  }
  if (method === 'POST' && path === '/api/scan') {
    await throttle(env.SCAN_LIMIT, who)
    return scan(await readJson(request, SCAN_BODY_MAX), env, who)
  }

  const single = path.match(/^\/api\/drinks\/(\d+)$/)
  if (single?.[1] && method === 'PATCH') {
    const body = await readJson(request)
    const patch = sanitize(body)
    const from = (body as { count_from?: unknown }).count_from
    if (from !== undefined && !Number.isInteger(from)) throw new FatalError('count_from must be a whole number')
    return updateDrink(env.DB, hh, Number(single[1]), patch, (from as number | undefined) ?? null)
  }
  if (single?.[1] && method === 'DELETE') {
    await deleteDrink(env.DB, hh, Number(single[1]))
    return null
  }

  // Drucken-logg (beslut 16). getDrink först, så en logg aldrig hamnar på ett id som inte är hushållets.
  const tastings = path.match(/^\/api\/drinks\/(\d+)\/tastings$/)
  if (tastings?.[1]) {
    const drink = await getDrink(env.DB, hh, Number(tastings[1]))
    if (method === 'GET') return { tastings: (await listTastings(env.DB, drink.id)) satisfies Tasting[] }
    if (method === 'POST') return insertTasting(env.DB, drink.id, sanitizeTasting(await readJson(request)), onceKey(url, hh))
  }

  const tasting = path.match(/^\/api\/drinks\/(\d+)\/tastings\/(\d+)$/)
  if (tasting?.[1] && tasting[2] && method === 'DELETE') {
    const drink = await getDrink(env.DB, hh, Number(tasting[1]))
    await deleteTasting(env.DB, drink.id, Number(tasting[2]))
    return null
  }

  // Allt nedan hämtar från Systembolaget, Vivino eller Caviste åt användaren; taket per konto räknades redan överst.
  const refresh = path.match(/^\/api\/drinks\/(\d+)\/refresh$/)
  if (refresh?.[1] && method === 'POST') return refreshDrink(env.DB, await getDrink(env.DB, hh, Number(refresh[1])))

  if (method === 'GET' && ANONYMOUS_LOOKUPS.has(path)) return lookup(path, url, env)

  // Lagersaldo i en butik (BACKLOG P3, 2026-09-09). Slås upp på Systembolagets interna produkt-id, inte artikelnumret;
  // gamla rader saknar det och fyller i det ur produktsidan vid första förfrågan.
  if (method === 'GET' && path === '/api/stock') {
    const store = url.searchParams.get('store') ?? ''
    const drink = await getDrink(env.DB, hh, Number(url.searchParams.get('drink') ?? ''))
    if (!env.SB_API_KEY) throw new FatalError('SB_API_KEY is not configured', 500)
    const key = env.SB_API_KEY
    const productId = await productIdOf(env.DB, drink)
    return { store, ...(await cached(`stock:${store}:${productId}`, STOCK_TTL, () => fetchStock(store, productId, key))) } satisfies Stock
  }

  // Topplistan i butiken: listan ur D1, och saldot för några av vinerna i taget.
  if (method === 'GET' && path === '/api/toplist') return { wines: await listToplist(env.DB) }
  if (method === 'GET' && path === '/api/toplist/carried') return carriedRated(env.DB, url.searchParams.get('store') ?? '')
  if (method === 'GET' && path === '/api/toplist/stock') {
    const numbers = stockNumbers(url.searchParams.get('numbers'))
    if (!env.SB_API_KEY) throw new FatalError('SB_API_KEY is not configured', 500)
    // Varje vin är en fråga till Systembolaget och räknas som ett anrop till /api/stock mot minuttaket.
    for (let i = 1; i < numbers.length; i++) await throttle(env.LOOKUP_LIMIT, who)
    return { stock: await toplistStock(env.DB, url.searchParams.get('store') ?? '', numbers, env.SB_API_KEY) }
  }

  throw new NotFoundError('no such route')
}

/** Klientens nyckel för en rad som bara får skapas en gång (`once` i db.ts), per hushåll så ingen når en annans. Null för äldre klienter. */
function onceKey(url: URL, household: number): string | null {
  const key = url.searchParams.get('once')
  if (key === null) return null
  if (!/^[\w-]{8,80}$/.test(key)) throw new FatalError('once must be 8 to 80 letters, digits or dashes')
  return `once:${household}:${key}`
}

/** Uppslag som bara läser Systembolaget, Vivino, Caviste eller spegeln. Tillåtna utan konto, se route. */
const ANONYMOUS_LOOKUPS = new Set(['/api/systembolaget', '/api/search', '/api/caviste', '/api/vivino'])

async function lookup(path: string, url: URL, env: GateEnv): Promise<unknown> {
  if (path === '/api/systembolaget') {
    const number = parseProductNumber(url.searchParams.get('q') ?? '')
    return toPreview(await productOrMirror(env.DB, number))
  }
  // Sök på namn hos Systembolaget (BACKLOG P3, 2026-09-09). Samma sök som skanningen använder, men med användarens
  // egna ord och utan rankning: hen skrev frågan själv, så sökmotorns ordning är den bästa gissningen vi har.
  if (path === '/api/search') {
    const q = (url.searchParams.get('q') ?? '').trim()
    if (q === '') throw new FatalError('q is required')
    if (q.length > 100) throw new FatalError('q must be at most 100 characters')
    return { candidates: await cached(`search:${q.toLowerCase()}`, SEARCH_TTL, () => searchOrMirror(q, env)) satisfies Candidate[] }
  }
  // Caviste-import via produktlänk (beslut 6). En låda innehåller flera viner, så svaret är en lista att välja ur.
  if (path === '/api/caviste') {
    const { number, url: page } = parseCavisteUrl(url.searchParams.get('q') ?? '')
    return { wines: parseCavistePage(await fetchCaviste(page), number, page) satisfies Preview[] }
  }
  if (path === '/api/vivino') {
    const { wineId, year } = parseVivinoUrl(url.searchParams.get('q') ?? '')
    return vivinoToPreview(parseWinePage(await fetchWine(wineId), wineId), wineId, year)
  }
  throw new NotFoundError('no such route')
}

/** Kastar 403 för ett konto. Returnerar ett bevis som bara går att få med grindkoden, så routen inte kan glömma kollen. */
function service(who: Identity): { kind: 'service' } {
  if (who.kind !== 'service') throw new FatalError('requires the service code', 403)
  return who
}

/**
 * Ett tak per konto (Rate Limiting-bindningen, 2026-09-15). Grindkoden räknas inte: nattskriptet och seedskripten är betrodda.
 * ponytail: bindningen räknar per Cloudflare-plats och är ungefärlig; ett dygnstak på Gemini kräver lagring, lägg till om kvoten tar slut.
 */
async function throttle(limiter: RateLimit, who: Identity): Promise<void> {
  if (who.kind === 'service') return
  const { success } = await limiter.limit({ key: who.uid })
  if (!success) throw new FatalError('too many requests, wait a minute', 429)
}

/** Kroppen som JSON, avvisad före läsningen på content-length och efter på längden: en klient utan content-length får inte förbi taket. */
async function readJson(request: Request, max = BODY_MAX): Promise<unknown> {
  if (Number(request.headers.get('content-length') ?? 0) > max) throw new FatalError('body too large', 413)
  const text = await request.text()
  if (text.length > max) throw new FatalError('body too large', 413)
  try {
    return JSON.parse(text) as unknown
  } catch {
    throw new FatalError('body must be JSON')
  }
}

/**
 * Dagsräknare för fotoskanningar i sb_meta: en rad per konto och dygn och en global, gamla dygn städas när ett nytt börjar.
 * Kastar 429 över taket. Två skrivningar per foto: fotona är få, och Gemini-kvoten är den knappa resursen.
 */
export async function countScan(db: D1Database, uid: string, now = new Date(), limits = SCAN_DAILY): Promise<void> {
  const day = now.toISOString().slice(0, 10)
  // Kontots tak först (OWASP 2026-10-16, A04): ett konto över sitt tak får inte fortsätta fylla den globala räknaren.
  if ((await bump(db, `scan:${day}:${uid}`)) > limits.perUid) throw new FatalError('daily scan limit reached, try again tomorrow', 429)
  const total = await bump(db, `scan:${day}:total`)
  if (total === 1) await db.prepare("DELETE FROM sb_meta WHERE key LIKE 'scan:%' AND key < ?").bind(`scan:${day}`).run()
  if (total > limits.total) throw new FatalError('daily scan limit reached, try again tomorrow', 429)
}

/** Skrivande anrop per konto och dygn. En import räknas som IMPORT_WEIGHT_MAX eller sina skrivna rader, det större, så taket gäller rader och inte bara anrop. */
const WRITE_DAILY = 2_000

/** Kastar 429 över dagstaket. Kostar själv en skriven rad per anrop; kontona skriver lite, det är missbruket som kostar. */
export async function countWrite(db: D1Database, uid: string, weight = 1, now = new Date(), limit = WRITE_DAILY): Promise<void> {
  const day = now.toISOString().slice(0, 10)
  const n = await bump(db, `write:${day}:${uid}`, weight)
  if (n === weight) await db.prepare("DELETE FROM sb_meta WHERE key LIKE 'write:%' AND key < ?").bind(`write:${day}`).run()
  if (n > limit) throw new FatalError('daily write limit reached, try again tomorrow', 429)
}

async function bump(db: D1Database, key: string, by = 1): Promise<number> {
  const n = await db
    .prepare('INSERT INTO sb_meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = CAST(value AS INTEGER) + CAST(excluded.value AS INTEGER) RETURNING CAST(value AS INTEGER) AS n')
    .bind(key, String(by))
    .first<number>('n')
  return n ?? 0
}

function allowedOrigins(list: string): string[] {
  return list.split(',').map((s) => s.trim()).filter(Boolean)
}

function corsHeaders(origin: string | null, list: string): Record<string, string> {
  const allowed = origin && allowedOrigins(list).includes(origin) ? origin : ''
  return {
    'access-control-allow-origin': allowed,
    'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type',
    'access-control-max-age': '86400',
    vary: 'origin',
    'x-content-type-options': 'nosniff',
    // Svaren är data, aldrig en sida: öppnas en API-adress direkt får inget köras, laddas eller ramas in.
    'content-security-policy': "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
  }
}

/** Ett nytt vin får sitt Vivino-betyg direkt vid sparandet. Misslyckas hämtningen sparas raden ändå, utan betyg. */
async function withVivino(input: DrinkPatch): Promise<DrinkPatch> {
  if (input.kind !== 'wine' || typeof input.name !== 'string' || input.vivino_rating !== undefined) return input
  try {
    return { ...input, ...vivinoPatch(await findVivino(queryFor({ name: input.name, producer: input.producer ?? null }))) }
  } catch (error) {
    console.error('vivino lookup failed', error)
    return input
  }
}

/**
 * Streckkod eller etikett (BACKLOG 37): först en gissning om flaskan (Open Food Facts för streckkoden, Gemini för fotot),
 * sedan Systembolagets bästa träffar på namnet som kandidater. Vin utan träff får Vivinos vinsida så klienten kan hämta den.
 */
async function scan(body: unknown, env: GateEnv, who: Identity): Promise<ScanResult> {
  const { image, ean } = (typeof body === 'object' && body !== null ? body : {}) as { image?: unknown; ean?: unknown }
  if (typeof image !== 'string' && typeof ean !== 'string') throw new FatalError('image or ean required')
  let guess: LabelGuess | null = null
  let via: ScanResult['via'] = 'label'
  if (typeof ean === 'string' && ean.trim() !== '') {
    const code = normalizeEan(ean)
    if (!validEan(code)) throw new FatalError('not a valid barcode')
    guess = await findByEan(code)
    via = 'barcode'
  }
  if (!guess && typeof image === 'string' && image !== '') {
    if (!env.GEMINI_API_KEY) throw new FatalError('GEMINI_API_KEY is not configured', 500)
    // Ett foto som ändå skulle nekas räknas inte mot dagstaket.
    labelImage(image)
    await countScan(env.DB, who.kind === 'user' ? who.uid : 'service')
    guess = await readLabel(image, env.GEMINI_API_KEY)
    via = 'label'
  }
  if (!guess) throw new NotFoundError('unknown barcode')
  const candidates = rank(await scanSearchOrMirror(guess, env), guess)
  let vivino_url: string | null = null
  if (candidates.length === 0 && guess.kind === 'wine') {
    try {
      vivino_url = (await findVivino(queryFor(guess)))?.url ?? null
    } catch (error) {
      console.error('vivino lookup failed', error)
    }
  }
  return { guess, candidates, vivino_url, via }
}

/** Uppdatera-knappen: Systembolagets pris, tillgänglighet och (för önskelistan) årgång (beslut 23), och Vivinos betyg för vin. */
async function refreshDrink(db: D1Database, drink: Drink): Promise<Drink> {
  const patch: DrinkPatch = {}
  if (drink.source_kind === 'systembolaget' && drink.source_id) Object.assign(patch, refreshPatch(await fetchFresh(db, drink.source_id), drink))
  if (drink.kind === 'wine') Object.assign(patch, await refreshVivino(drink))
  if (Object.keys(patch).length === 0) throw new FatalError('nothing to refresh for this drink')
  return updateDrink(db, drink.household_id, drink.id, patch)
}

/** Radens Systembolags-id, hämtat ur produktsidan och sparat första gången det behövs. Kastar för rader utan artikelnummer. */
async function productIdOf(db: D1Database, drink: Drink): Promise<string> {
  if (drink.sb_product_id) return drink.sb_product_id
  if (drink.source_kind !== 'systembolaget' || !drink.source_id) throw new FatalError('drink has no systembolaget number')
  const sb_product_id = toPreview(await productOrMirror(db, drink.source_id)).sb_product_id
  if (!sb_product_id) throw new FatalError('systembolaget gave no product id', 502)
  await updateDrink(db, drink.household_id, drink.id, { sb_product_id })
  return sb_product_id
}

type Fresh = { gone: true } | { gone: false; preview: Preview }

async function fetchFresh(db: D1Database, number: string): Promise<Fresh> {
  try {
    return { gone: false, preview: toPreview(await productOrMirror(db, number)) }
  } catch (error) {
    // Sidan borta betyder att varan utgått. Allt annat (nätfel, 5xx) kastar vidare och lämnar raden orörd.
    if (error instanceof NotFoundError) return { gone: true }
    throw error
  }
}

// ── Spegeln som reserv (migrering 0006, beslut 23) ─────────────────────────────────────────────────────────────

/**
 * Produktsidan först, spegeln när sidan inte svarar (nätfel, 5xx, 429). En 404 är ett riktigt svar och går vidare
 * som den är: spegeln får inte återuppliva en vara Systembolaget tagit bort. Saknas numret även i spegeln kastas
 * sidans fel, inte spegelns, så felmeddelandet pekar på det som faktiskt gick sönder.
 */
async function productOrMirror(db: D1Database, number: string): Promise<Product> {
  try {
    return await fetchProduct(number)
  } catch (error) {
    if (error instanceof NotFoundError) throw error
    try {
      return await getMirrored(db, number)
    } catch {
      throw error
    }
  }
}

/** Systembolagets sök när nyckeln finns och svarar, annars spegeln. Nyckelfel (401/403) och 429 loggas, användaren får träffar ändå. */
async function searchOrMirror(q: string, env: GateEnv): Promise<Candidate[]> {
  if (!env.SB_API_KEY) return searchMirror(env.DB, q)
  try {
    return await searchOnce(q, env.SB_API_KEY)
  } catch (error) {
    console.error('systembolaget search failed, using mirror', error)
    return searchMirror(env.DB, q)
  }
}

/** Skanningens sök: alla frågor ur gissningen hos Systembolaget, annars samma frågor mot spegeln, sammanslagna som där. */
async function scanSearchOrMirror(guess: LabelGuess, env: GateEnv): Promise<Candidate[]> {
  if (env.SB_API_KEY) {
    try {
      return await searchProducts(guess, env.SB_API_KEY)
    } catch (error) {
      console.error('systembolaget scan search failed, using mirror', error)
    }
  }
  const seen = new Set<string>()
  const rounds = await Promise.all(queries(guess).map((q) => searchMirror(env.DB, q)))
  return rounds.flat().filter((c) => !seen.has(c.number) && seen.add(c.number))
}

type WishNews = Partial<Pick<Drink, 'price_previous' | 'changed_at'>>

const OUT: ReadonlyArray<Drink['availability']> = ['temporarily_out', 'supplier_out', 'sold_out', 'discontinued']

/** En önskad vara som blev billigare eller kom tillbaka (förslag 9390c162add76a31). Går priset upp igen är sänkningen ingen nyhet. */
function wishNews(preview: Preview, drink: Drink, at: string): WishNews {
  if (drink.owned) return {}
  const was = drink.price_current
  const is = preview.price_current
  if (was !== null && is !== null && is < was) return { price_previous: was, changed_at: at }
  if (preview.availability === 'in_stock' && OUT.includes(drink.availability)) return { price_previous: null, changed_at: at }
  if (was !== null && is !== null && is > was && drink.price_previous !== null) return { price_previous: null, changed_at: null }
  return {}
}

function refreshPatch(fresh: Fresh, drink: Drink): DrinkPatch & WishNews {
  const price_checked_at = new Date().toISOString()
  if (fresh.gone) return { availability: 'discontinued', price_checked_at }
  const { preview } = fresh
  // sb_product_id kom till 2026-09-09: nattens körning fyller i det på gamla rader, så lagersaldot funkar utan extra hämtning.
  const patch: DrinkPatch & WishNews = { price_current: preview.price_current, price_checked_at, availability: preview.availability, sb_product_id: preview.sb_product_id, sb_assortment: preview.sb_assortment, ...wishNews(preview, drink, price_checked_at) }
  // Ägda flaskor behåller sin årgång: Systembolaget säljer den nya, källaren har den gamla.
  if (!drink.owned) {
    patch.vintage = preview.vintage
    // Fönstret räknas från årgången (beslut 13) och följer med när den byts, också ett som satts för hand.
    const moved = drink.vintage !== null && preview.vintage !== null ? preview.vintage - drink.vintage : 0
    if (moved !== 0 && drink.drink_from !== null) patch.drink_from = drink.drink_from + moved
    if (moved !== 0 && drink.drink_to !== null) patch.drink_to = drink.drink_to + moved
  }
  return patch
}

/** En bit av dumpen in i spegeln, och på done: gamla rader bort och spegeln stämplad som färsk. */
async function assortment(body: unknown, db: D1Database, _proof: { kind: 'service' }): Promise<AssortmentResult> {
  if (typeof body !== 'object' || body === null) throw new FatalError('body must be an object')
  const { run, rows, done, numbers } = body as AssortmentChunk
  if (rows !== undefined && !Array.isArray(rows)) throw new FatalError('rows must be an array')
  const upserted = rows ? await upsertAssortment(db, run, rows) : 0
  if (done !== true) return { upserted }
  return { upserted, ...(await finishAssortment(db, run, numbers)) }
}

export async function refreshAll(db: D1Database, _proof: { kind: 'service' }): Promise<{ refreshed: number; mirrored: number; failed: number; vivino: number; written: number }> {
  // ponytail: läser alla hushålls rader varje natt, linjärt med användarna; tak per hushåll när det blir tusentals.
  const drinks = await listAllDrinks(db)
  // En hämtning per artikelnummer, oavsett hur många rader som delar det (beslut 23).
  const byNumber = new Map<string, Drink[]>()
  // Bara riktiga artikelnummer, och äldst kontrollerade först: en rad som inte går att hämta ska inte ta nattens
  // tak varje natt för andra hushåll (OWASP 2026-10-16). En stämplad rad, även en utgången, hamnar sist nästa natt.
  const numbered = drinks.filter((d) => d.source_kind === 'systembolaget' && d.source_id && /^\d{1,12}$/.test(d.source_id))
  for (const d of fairOrder(numbered, (r) => r.price_checked_at)) byNumber.set(d.source_id!, [...(byNumber.get(d.source_id!) ?? []), d])
  // Spegeln svarar för alla rader den känner, utan en enda produktsida; bara resten räknas mot taket (beslut 23).
  // Uppslagen och skrivningarna går i klump (2026-12-23): ett D1-anrop per nummer och rad blev tusentals per natt.
  const mirror = (await isFresh(db)) ? await getMirroredMany(db, [...byNumber.keys()]) : new Map<string, Product>()
  const updates: Array<{ row: Drink; patch: DrinkPatch }> = []
  for (const [number, product] of mirror) {
    const fresh: Fresh = { gone: false, preview: toPreview(product) }
    for (const row of byNumber.get(number) ?? []) {
      const patch = refreshPatch(fresh, row)
      if (!unchanged(patch, row)) updates.push({ row, patch })
    }
  }
  let { written, failed } = await updateDrinks(db, updates)
  let refreshed = mirror.size
  // Resten tar en produktsida var, högst NIGHTLY_CAP per natt, och skrivs direkt så ett avbrott inte tappar dem.
  for (const [number, rows] of [...byNumber].filter(([n]) => !mirror.has(n)).slice(0, NIGHTLY_CAP)) {
    try {
      const fresh = await fetchFresh(db, number)
      for (const row of rows) {
        const patch = refreshPatch(fresh, row)
        if (unchanged(patch, row)) continue
        await updateDrink(db, row.household_id, row.id, patch)
        written++
      }
      refreshed++
    } catch (error) {
      failed++
      console.error(`refresh ${number} failed`, error)
      // Sidan felade tillfälligt (5xx, inte i spegeln): stämpla raderna ändå, så de nästa natt står sist i kön
      // i stället för att stå kvar äldst och ta en av de 50 sidhämtningarna först varje natt (BACKLOG 2026-10-17).
      // Som vid 404, fast utan att availability ändras.
      try {
        const stamp = new Date().toISOString()
        for (const row of rows) await updateDrink(db, row.household_id, row.id, { price_checked_at: stamp })
      } catch (stampError) {
        console.error(`refresh ${number} could not be requeued`, stampError)
      }
    }
  }
  // Vivino: viner utan betyg eller med betyg äldre än 30 dagar, ett tak per natt så resten tas nästa natt.
  let vivino = 0
  const due = fairOrder(drinks.filter((d) => vivinoDue(d)), (r) => r.vivino_checked_at)
  // En rad som felar stämplas som kollad för nästan 30 dagar sedan: den prövas igen i morgon men efter de andra, så
  // tjugo trasiga länkar inte tar Vivino-taket varje natt (OWASP 2026-10-16).
  const retryStamp = new Date(Date.now() - (VIVINO_MAX_AGE_DAYS - 1) * 86_400_000).toISOString()
  for (const row of due.slice(0, VIVINO_CAP)) {
    try {
      await updateDrink(db, row.household_id, row.id, await refreshVivino(row))
      vivino++
    } catch (error) {
      failed++
      console.error(`vivino ${row.id} failed`, error)
      try {
        await updateDrink(db, row.household_id, row.id, { vivino_checked_at: retryStamp })
      } catch (stampError) {
        console.error(`vivino ${row.id} could not be requeued`, stampError)
      }
    }
  }
  try {
    await forgetOnce(db)
  } catch (error) {
    console.error('cleanup of once keys failed', error)
  }
  return { refreshed, mirrored: mirror.size, failed, vivino, written }
}

/**
 * Äldst kontrollerade först, men hushållen turas om (OWASP 2026-11-24): varje hushålls n:te rad går före alla
 * hushålls (n+1):te. Kontrolldatumet går att skriva från klienten, så utan turordning kan ett konto med 50 aldrig
 * kollade rader ta nattens tak från alla andra varje natt.
 */
function fairOrder(rows: Drink[], checkedAt: (d: Drink) => string | null): Drink[] {
  const byAge = [...rows].sort((a, b) => (checkedAt(a) ?? '').localeCompare(checkedAt(b) ?? ''))
  const seen = new Map<number, number>()
  const turn = new Map<Drink, number>()
  for (const d of byAge) {
    const n = seen.get(d.household_id) ?? 0
    turn.set(d, n)
    seen.set(d.household_id, n + 1)
  }
  // sort är stabil: inom samma tur står raderna kvar äldst först.
  return byAge.sort((a, b) => (turn.get(a) ?? 0) - (turn.get(b) ?? 0))
}

/** Så gammal får "Pris kollat" bli innan natten skriver raden bara för datumets skull. */
const STAMP_MAX_AGE_MS = 7 * 86_400_000

/**
 * Sant när nattens patch inte ändrar något utom kontrolldatumet, och datumet är färskare än en vecka (2026-09-24).
 * D1:s skrivkvot delas av hela Cloudflare-kontot, Sipdeck med: en skrivning per rad och natt växer linjärt med
 * användarna, så natten skriver bara ändringar, plus datumet en gång i veckan.
 */
export function unchanged(patch: DrinkPatch, row: Drink, now = Date.now()): boolean {
  const checked = row.price_checked_at ? Date.parse(row.price_checked_at) : NaN
  if (!(now - checked < STAMP_MAX_AGE_MS)) return false
  return (Object.keys(patch) as Array<keyof DrinkPatch>).every((k) => k === 'price_checked_at' || patch[k] === row[k as keyof Drink])
}
