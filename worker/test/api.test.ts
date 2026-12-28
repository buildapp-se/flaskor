import { SELF, env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import worker from '../src/index.ts'
import { refreshAll } from '../src/index.ts'

const AUTH = { authorization: 'Bearer test-kod' }

function api(method: string, path: string, body?: unknown, headers: Record<string, string> = AUTH): Promise<Response> {
  return SELF.fetch(`https://flaskor-api.test${path}`, {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
}

beforeEach(async () => {
  // Spegeln töms också: refresh-all fyller den, och nästa test ska inte ärva en färsk spegel.
  await env.DB.batch([env.DB.prepare('DELETE FROM drink'), env.DB.prepare('DELETE FROM sb_product'), env.DB.prepare('DELETE FROM sb_meta')])
})

describe('grindkoden (beslut 2)', () => {
  it('utan kod: 401', async () => {
    expect((await api('GET', '/api/drinks', undefined, {})).status).toBe(401)
    expect((await api('GET', '/api/drinks', undefined, { authorization: 'Bearer fel' })).status).toBe(401)
  })
  it('rätt kod: 204 på ping', async () => {
    expect((await api('GET', '/api/ping')).status).toBe(204)
  })
  it('health kräver ingen kod', async () => {
    expect((await api('GET', '/health', undefined, {})).status).toBe(200)
  })
  it('inget svar går att köra eller rama in som sida, varken lyckat, tomt eller nekat', async () => {
    for (const response of [await api('GET', '/health'), await api('GET', '/api/ping'), await api('GET', '/api/drinks', undefined, {})]) {
      expect(response.headers.get('content-security-policy')).toBe("default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
      expect(response.headers.get('x-frame-options')).toBe('DENY')
      expect(response.headers.get('referrer-policy')).toBe('no-referrer')
    }
  })
  it('okänd origin nekas, känd får CORS-huvud', async () => {
    const bad = await api('GET', '/api/ping', undefined, { ...AUTH, origin: 'https://evil.example' })
    expect(bad.status).toBe(403)
    const good = await api('GET', '/api/ping', undefined, { ...AUTH, origin: 'https://buildapp.se' })
    expect(good.headers.get('access-control-allow-origin')).toBe('https://buildapp.se')
  })
})

describe('drinks', () => {
  it('skapar, listar och uppdaterar en rad', async () => {
    const created = await api('POST', '/api/drinks', { kind: 'wine', name: 'Barolo', owned: true, count: 1, price_paid: 499, category: 'Rött vin' })
    expect(created.status, await created.clone().text()).toBe(200)
    const drink = await created.json<{ id: number; owned: boolean; household_id: number }>()
    expect(drink.owned).toBe(true)
    expect(drink.household_id).toBe(1)

    const list = await (await api('GET', '/api/drinks')).json<{ drinks: unknown[] }>()
    expect(list.drinks).toHaveLength(1)

    const patched = await api('PATCH', `/api/drinks/${drink.id}`, { count: 0, note: 'smakade gött' })
    const after = await patched.json<{ count: number; note: string }>()
    expect(after.count).toBe(0)
    expect(after.note).toBe('smakade gött')
  })
  it('avvisar okända värden och saknat namn', async () => {
    expect((await api('POST', '/api/drinks', { kind: 'wine' })).status).toBe(400)
    expect((await api('POST', '/api/drinks', { kind: 'mjöd', name: 'x' })).status).toBe(400)
    expect((await api('POST', '/api/drinks', { kind: 'beer', name: 'Pilsner', owned: true, count: 1 })).status).toBe(200)
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', count: 'två' })).status).toBe(400)
  })
  // OWASP 2026-09-16, A04: tak per textfält och på kroppen.
  it('avvisar för lång text och för stor kropp', async () => {
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x'.repeat(201) })).status).toBe(400)
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', note: 'n'.repeat(4001) })).status).toBe(400)
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', note: 'n'.repeat(4000) })).status).toBe(200)
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', taste: 't'.repeat(70_000) })).status).toBe(413)
  })
  // Databasens CHECK och NOT NULL gav 500 och en felrad i loggen; nu nekar sanitize med 400 före skrivningen (2026-11-04).
  it('avvisar värden som databasen inte tar, med 400 och inte 500', async () => {
    const row = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'Chablis', owned: true, count: 1 })).json<{ id: number }>()
    for (const patch of [{ count: -1 }, { count: null }, { open_level: 5 }, { kind: 'mjöd' }, { kind: null }, { name: null }, { source_kind: 'okänd' }, { availability: 'kanske' }]) {
      expect((await api('PATCH', `/api/drinks/${row.id}`, patch)).status, JSON.stringify(patch)).toBe(400)
    }
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', count: -2 })).status).toBe(400)
    expect((await api('PATCH', `/api/drinks/${row.id}`, { open_level: null, count: 0, availability: 'supplier_out' })).status).toBe(200)
  })
  it('okänt id: 404', async () => {
    expect((await api('PATCH', '/api/drinks/999', { count: 1 })).status).toBe(404)
    expect((await api('DELETE', '/api/drinks/999')).status).toBe(404)
  })
  it('tar bort en rad', async () => {
    const row = await (await api('POST', '/api/drinks', { kind: 'spirit', name: 'Felinlagd', owned: true, count: 1 })).json<{ id: number }>()
    expect((await api('DELETE', `/api/drinks/${row.id}`)).status).toBe(204)
    const list = await (await api('GET', '/api/drinks')).json<{ drinks: unknown[] }>()
    expect(list.drinks).toHaveLength(0)
  })
})

describe('vivino', () => {
  it('nytt vin får betyg när namnet liknar träffen, annars inget', async () => {
    const hit = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'Le Grappin Savigny-les-Beaune Rouge', owned: true, count: 1 })).json<{ vivino_rating: number; vivino_url: string; vivino_checked_at: string }>()
    expect(hit.vivino_rating).toBe(4.2)
    expect(hit.vivino_url).toBe('https://www.vivino.com/w/1661808')
    expect(hit.vivino_checked_at).toBeTruthy()
    const miss = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'Testbubbel Brut', owned: true, count: 1 })).json<{ vivino_rating: number | null; vivino_checked_at: string }>()
    expect(miss.vivino_rating).toBeNull()
    expect(miss.vivino_checked_at).toBeTruthy()
    const spirit = await (await api('POST', '/api/drinks', { kind: 'spirit', name: 'Le Grappin Gin', owned: true, count: 1 })).json<{ vivino_checked_at: string | null }>()
    expect(spirit.vivino_checked_at).toBeNull()
  })
  it('uppdatera hämtar betyget även för Caviste-rader; refresh-all fyller på de som saknar', async () => {
    const cav = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'Le Grappin Savigny-les-Beaune Rouge', source_kind: 'caviste', vivino_rating: null, vivino_checked_at: null })).json<{ id: number; vivino_rating: number | null }>()
    expect(cav.vivino_rating).toBeNull()
    const refreshed = await (await api('POST', `/api/drinks/${cav.id}/refresh`)).json<{ vivino_rating: number }>()
    expect(refreshed.vivino_rating).toBe(4.2)
    await api('PATCH', `/api/drinks/${cav.id}`, { vivino_rating: null, vivino_checked_at: null })
    const all = await (await api('POST', '/api/refresh-all')).json<{ vivino: number }>()
    expect(all.vivino).toBe(1)
  })
})

describe('vivino-länk', () => {
  it('förhandsvisar ett vin ur länken, årgång ur year', async () => {
    const res = await api('GET', `/api/vivino?q=${encodeURIComponent('https://www.vivino.com/en/colombera-cascina-cottignano-bramaterra/w/2379181?year=2018&price_id=31367393')}`)
    expect(res.status, await res.clone().text()).toBe(200)
    const p = await res.json<{ name: string; producer: string; vintage: number; category: string; region: string; country: string; grapes: string; alcohol: number; vivino_rating: number; vivino_url: string; image_url: string; food: string }>()
    expect(p.name).toBe('Colombera & Garella Cascina Cottignano Bramaterra')
    expect(p.producer).toBe('Colombera & Garella')
    expect(p.vintage).toBe(2018)
    expect(p.category).toBe('Rött vin')
    expect(p.region).toBe('Bramaterra, Piemonte')
    expect(p.country).toBe('Italien')
    expect(p.grapes).toBe('Nebbiolo')
    expect(p.alcohol).toBe(13)
    expect(p.vivino_rating).toBe(3.9)
    expect(p.vivino_url).toBe('https://www.vivino.com/w/2379181')
    expect(p.image_url).toMatch(/^https:\/\/images\.vivino\.com\//)
    expect(p.food).toContain('Beef')
  })
  it('okänt vin: 404, annan länk: 400', async () => {
    expect((await api('GET', `/api/vivino?q=${encodeURIComponent('https://www.vivino.com/w/1')}`)).status).toBe(404)
    expect((await api('GET', `/api/vivino?q=${encodeURIComponent('https://www.systembolaget.se/produkt/vin/x-7562401/')}`)).status).toBe(400)
  })
})

describe('systembolaget', () => {
  it('förhandsvisar ett nummer ur fixturen', async () => {
    const res = await api('GET', '/api/systembolaget?q=7562401')
    expect(res.status, await res.clone().text()).toBe(200)
    const preview = await res.json<{ name: string; drink_from: number; kind: string }>()
    expect(preview.name).toBe("Domaine Georges d'Ibry Excellence Blanc")
    expect(preview.kind).toBe('wine')
    expect(preview.drink_from).toBe(2023)
  })
  it('okänt nummer: 404, skräp: 400', async () => {
    expect((await api('GET', '/api/systembolaget?q=9999999')).status).toBe(404)
    expect((await api('GET', '/api/systembolaget?q=abc')).status).toBe(400)
  })
  it('refresh uppdaterar pris men inte ägd årgång; borttagen vara blir discontinued', async () => {
    const owned = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'x', owned: true, vintage: 2019, source_kind: 'systembolaget', source_id: '7562401', price_current: 100 })).json<{ id: number }>()
    const wished = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'y', owned: false, vintage: 2019, drink_from: 2020, drink_to: 2024, source_kind: 'systembolaget', source_id: '7562401' })).json<{ id: number }>()
    const gone = await (await api('POST', '/api/drinks', { kind: 'spirit', name: 'z', owned: false, source_kind: 'systembolaget', source_id: '9999999' })).json<{ id: number }>()

    const one = await (await api('POST', `/api/drinks/${owned.id}/refresh`)).json<{ price_current: number; vintage: number; availability: string }>()
    expect(one.price_current).toBe(164)
    expect(one.vintage).toBe(2019)
    expect(one.availability).toBe('in_stock')

    const result = await refreshAll(env.DB, { kind: 'service' })
    // Raderna fick sitt Vivino-datum redan vid POST, så natten har inget vin att hämta betyg för.
    // Den ägda raden kollades nyss med knappen och är oförändrad: bara önskeradens årgång och den borttagna skrivs.
    expect(result).toEqual({ refreshed: 2, mirrored: 0, failed: 0, vivino: 0, written: 2 })
    const rows = (await (await api('GET', '/api/drinks')).json<{ drinks: Array<{ id: number; vintage: number | null; availability: string; drink_from: number | null; drink_to: number | null }> }>()).drinks
    expect(rows.find((r) => r.id === wished.id)?.vintage).toBe(2023)
    // Årgången flyttade fyra år, fönstret följer med (2026-12-03).
    expect(rows.find((r) => r.id === wished.id)).toMatchObject({ drink_from: 2024, drink_to: 2028 })
    expect(rows.find((r) => r.id === owned.id)).toMatchObject({ drink_from: null, drink_to: null })
    expect(rows.find((r) => r.id === owned.id)?.vintage).toBe(2019)
    expect(rows.find((r) => r.id === gone.id)?.availability).toBe('discontinued')
  })
  it('önskad vara: billigare och tillbaka sparas, dyrare igen nollar, ägd rad och klienten rör inte fälten', async () => {
    const add = async (over: object) => (await (await api('POST', '/api/drinks', { kind: 'spirit', name: 'x', owned: false, source_kind: 'systembolaget', source_id: '7562401', availability: 'in_stock', price_current: 200, ...over })).json<{ id: number }>()).id
    const refresh = async (id: number) => (await api('POST', `/api/drinks/${id}/refresh`)).json<{ price_current: number; price_previous: number | null; changed_at: string | null }>()
    // Fixturens pris är 164 kr och varan finns.
    const cheaper = await add({})
    const first = await refresh(cheaper)
    expect(first).toMatchObject({ price_current: 164, price_previous: 200 })
    expect(Math.abs(Date.parse(first.changed_at!) - Date.now())).toBeLessThan(60_000)
    // Oförändrat nästa gång: nyheten och dess datum står kvar.
    expect(await refresh(cheaper)).toMatchObject({ price_previous: 200, changed_at: first.changed_at })
    // Priset var lägre sedan sist: sänkningen gäller inte längre.
    await api('PATCH', `/api/drinks/${cheaper}`, { price_current: 150 })
    expect(await refresh(cheaper)).toMatchObject({ price_current: 164, price_previous: null, changed_at: null })
    const back = await refresh(await add({ price_current: 164, availability: 'temporarily_out' }))
    expect(back).toMatchObject({ price_previous: null })
    expect(back.changed_at).not.toBeNull()
    expect(await refresh(await add({ price_current: null, availability: 'unknown' }))).toMatchObject({ price_previous: null, changed_at: null })
    expect(await refresh(await add({ owned: true, availability: 'sold_out' }))).toMatchObject({ price_previous: null, changed_at: null })
    expect(await refresh(await add({ price_current: 164, price_previous: 999, changed_at: '2026-12-01' }))).toMatchObject({ price_previous: null, changed_at: null })
  })
  it('avvisar länkfält som inte är http(s)', async () => {
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', vivino_url: 'javascript:alert(1)' })).status).toBe(400)
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', source_url: 'data:text/html,hej' })).status).toBe(400)
    // OWASP 2026-10-16: id:t går in i lagersaldots adress.
    expect((await api('POST', '/api/drinks', { kind: 'wine', name: 'x', sb_product_id: '../../x' })).status).toBe(400)
  })
  it('ett fullt hushåll tar inte fler rader (OWASP 2026-10-16)', async () => {
    await env.DB.prepare("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 2000) INSERT INTO drink (household_id, kind, name) SELECT 1, 'beer', 'x' || i FROM n").run()
    expect((await api('POST', '/api/drinks', { kind: 'beer', name: 'en till' })).status).toBe(409)
    expect((await api('POST', '/api/drinks/import', { drinks: [{ kind: 'beer', name: 'en till' }] })).status).toBe(409)
  })
  it('scheduled kör utan att kasta', async () => {
    await expect(worker.scheduled({} as ScheduledController, env)).resolves.toBeUndefined()
  })
})

describe('nattjobbets köer (OWASP 2026-10-16)', () => {
  const DAY = 86_400_000
  const checkedAt = async (id: number) => (await env.DB.prepare('SELECT vivino_checked_at AS t FROM drink WHERE id = ?').bind(id).first<string | null>('t')) ?? null

  it('produktsidorna tas äldst kontrollerade först, så taket på 50 inte äts av samma rader varje natt', async () => {
    // 50 rader kontrollerade i januari, vars sidor svarar 404, och sist (högst id) en rad som aldrig fått sin tur sedan 2020.
    await env.DB.prepare("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50) INSERT INTO drink (household_id, kind, name, source_kind, source_id, price_checked_at) SELECT 1, 'spirit', 'x' || i, 'systembolaget', CAST(100000 + i AS TEXT), '2026-01-01T00:00:00.000Z' FROM n").run()
    const oldest = await env.DB.prepare("INSERT INTO drink (household_id, kind, name, source_kind, source_id, price_checked_at) VALUES (1, 'spirit', 'äldst', 'systembolaget', '7562401', '2020-01-01T00:00:00.000Z') RETURNING id").first<number>('id')
    expect(await refreshAll(env.DB, { kind: 'service' })).toMatchObject({ refreshed: 50, failed: 0 })
    const row = await env.DB.prepare('SELECT price_current, price_checked_at FROM drink WHERE id = ?').bind(oldest).first<{ price_current: number | null; price_checked_at: string }>()
    expect(row?.price_current).toBe(164)
    expect((row?.price_checked_at ?? '') > '2026-01-01').toBe(true)
  })

  it('hushållen turas om: 50 aldrig kollade rader i ett hushåll tar inte nattens tak från ett annat (OWASP 2026-11-24)', async () => {
    const other = await env.DB.prepare("INSERT INTO household (name, invite_code) VALUES ('Andra', 'turas-om-1') RETURNING id").first<number>('id')
    await env.DB.prepare("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 50) INSERT INTO drink (household_id, kind, name, source_kind, source_id) SELECT ?, 'spirit', 'x' || i, 'systembolaget', CAST(100000 + i AS TEXT) FROM n").bind(other).run()
    const mine = await env.DB.prepare("INSERT INTO drink (household_id, kind, name, source_kind, source_id, price_checked_at) VALUES (1, 'spirit', 'min', 'systembolaget', '7562401', '2020-01-01T00:00:00.000Z') RETURNING id").first<number>('id')
    await refreshAll(env.DB, { kind: 'service' })
    expect(await env.DB.prepare('SELECT price_current AS p FROM drink WHERE id = ?').bind(mine).first<number>('p')).toBe(164)
    await env.DB.batch([env.DB.prepare('DELETE FROM drink WHERE household_id = ?').bind(other), env.DB.prepare('DELETE FROM household WHERE id = ?').bind(other)])
  })

  it('en rad vars produktsida svarar 5xx och som spegeln inte känner stämplas ändå, så den inte står kvar äldst först varje natt', async () => {
    // 555001 svarar 503 i testets utgående tjänst och finns inte i dumpfixturen; spegeln är tom i detta test.
    const broken = await env.DB.prepare("INSERT INTO drink (household_id, kind, name, source_kind, source_id, price_checked_at) VALUES (1, 'spirit', 'Nere', 'systembolaget', '555001', '2020-01-01T00:00:00.000Z') RETURNING id").first<number>('id')
    const before = Date.now()
    expect(await refreshAll(env.DB, { kind: 'service' })).toMatchObject({ refreshed: 0, failed: 1, vivino: 0 })
    // Stämplad nu i stället för att lämnas kvar på 2020: nästa natt står raden sist i kön, som en 404-rad.
    const stamp = Date.parse((await env.DB.prepare('SELECT price_checked_at AS t FROM drink WHERE id = ?').bind(broken!).first<string>('t')) ?? '')
    expect(Math.abs(stamp - before)).toBeLessThan(60_000)
  })

  it('ett tillfälligt Vivino-fel köas om till i morgon, inte tappat', async () => {
    const broken = await env.DB.prepare("INSERT INTO drink (household_id, kind, name, vivino_url) VALUES (1, 'wine', 'Nere', 'https://www.vivino.com/w/503') RETURNING id").first<number>('id')
    const before = Date.now()
    expect(await refreshAll(env.DB, { kind: 'service' })).toMatchObject({ failed: 1, vivino: 0 })
    // Stämplad 29 dagar bakåt: inte förfallen i dag, förfallen efter ett dygn till.
    const stamp = Date.parse((await checkedAt(broken!)) ?? 'saknas')
    expect(Math.abs(stamp - (before - 29 * DAY))).toBeLessThan(60_000)
  })

  it('en omköad rad prövas efter de andra, så trasiga länkar inte tar Vivino-taket varje natt', async () => {
    // Raden som felade i går (lägst id) och 20 viner som aldrig kollats: taket är 20, de nya går först.
    const tomorrow = new Date(Date.now() - 30 * DAY - 3_600_000).toISOString()
    const broken = await env.DB.prepare("INSERT INTO drink (household_id, kind, name, vivino_url, vivino_checked_at) VALUES (1, 'wine', 'Nere', 'https://www.vivino.com/w/503', ?) RETURNING id").bind(tomorrow).first<number>('id')
    await env.DB.prepare("WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 20) INSERT INTO drink (household_id, kind, name) SELECT 1, 'wine', 'Le Grappin Savigny-les-Beaune Rouge ' || i FROM n").run()
    expect(await refreshAll(env.DB, { kind: 'service' })).toMatchObject({ failed: 0, vivino: 20 })
    expect(await checkedAt(broken!)).toBe(tomorrow)
  })
})

describe('sök på namn (BACKLOG P3)', () => {
  it('ger kandidatlistan ur Systembolagets sök', async () => {
    const res = await api('GET', '/api/search?q=absolut%20vodka')
    expect(res.status, await res.clone().text()).toBe(200)
    const { candidates } = await res.json<{ candidates: Array<{ number: string; name: string }> }>()
    // Namnsöket rankar inte om och kapar inte till tre som skanningen: användaren skrev frågan själv.
    expect(candidates.map((c) => c.number)).toEqual(['8801', '8802', '8804', '106304', '8650801'])
    expect(candidates[0]!.name).toContain('Absolut')
  })
  it('tom fråga: 400', async () => {
    expect((await api('GET', '/api/search?q=%20')).status).toBe(400)
  })
  it('för lång fråga: 400 (OWASP 2026-10-16)', async () => {
    expect((await api('GET', `/api/search?q=${'a'.repeat(101)}`)).status).toBe(400)
  })
})

describe('lager i butik (BACKLOG P3)', () => {
  /** En rad med artikelnummer men utan sb_product_id, som alla rader före migrering 0004. */
  async function row() {
    return (await api('POST', '/api/drinks', { kind: 'spirit', name: 'Vanlig Vodka', owned: true, count: 1, source_kind: 'systembolaget', source_id: '1101' })).json<{ id: number; sb_product_id: string | null }>()
  }

  it('hämtar saldo och hyllplats, och fyller i produkt-id:t på vägen', async () => {
    const drink = await row()
    expect(drink.sb_product_id).toBeNull()

    const res = await api('GET', `/api/stock?drink=${drink.id}&store=2401`)
    expect(res.status, await res.clone().text()).toBe(200)
    expect(await res.json()).toEqual({ store: '2401', stock: 48, shelf: '14-04-03', in_assortment: true })

    // Andra anropet behöver ingen produktsida: id:t ligger på raden nu.
    const after = await (await api('GET', '/api/drinks')).json<{ drinks: Array<{ sb_product_id: string | null }> }>()
    expect(after.drinks[0]!.sb_product_id).toBe('21955733')
  })

  it('butik utan varan ger noll och in_assortment false', async () => {
    const drink = await row()
    const body = await (await api('GET', `/api/stock?drink=${drink.id}&store=2402`)).json<{ stock: number; in_assortment: boolean; shelf: string | null }>()
    expect(body).toMatchObject({ stock: 0, in_assortment: false, shelf: null })
  })

  it('okänd butik hos Systembolaget: 404, felformat butiksnummer: 400', async () => {
    const drink = await row()
    expect((await api('GET', `/api/stock?drink=${drink.id}&store=9999`)).status).toBe(404)
    expect((await api('GET', `/api/stock?drink=${drink.id}&store=24`)).status).toBe(400)
  })

  it('rad utan artikelnummer har inget saldo: 400', async () => {
    const manual = await (await api('POST', '/api/drinks', { kind: 'wine', name: 'Egen', owned: true, count: 1 })).json<{ id: number }>()
    expect((await api('GET', `/api/stock?drink=${manual.id}&store=2401`)).status).toBe(400)
  })
})

describe('caviste-import (beslut 6)', () => {
  it('ger lådans tre viner med hela raden ur produktsidan', async () => {
    const res = await api('GET', '/api/caviste?q=https%3A%2F%2Fwww.caviste.se%2Fcav%2Fcav0143-colombera-garella%2F')
    expect(res.status, await res.clone().text()).toBe(200)
    const { wines } = await res.json<{ wines: Array<{ name: string; count: number; drink_to: number | null; source_kind: string; grapes: string | null }> }>()
    expect(wines).toHaveLength(3)
    expect(wines[0]).toMatchObject({ name: 'Colombera & Garella Coste della Sesia', count: 3, drink_to: 2026, source_kind: 'caviste', grapes: 'nebbiolo, vespolina, croatina' })
  })

  it('ett valt vin sparas som vanligt, med lådans antal', async () => {
    const { wines } = await (await api('GET', '/api/caviste?q=https%3A%2F%2Fwww.caviste.se%2Fcav%2Fcav0143-colombera-garella%2F')).json<{ wines: unknown[] }>()
    const saved = await (await api('POST', '/api/drinks', { ...(wines[1] as object), owned: true })).json<{ name: string; count: number; decant_hours: number }>()
    expect(saved).toMatchObject({ name: 'Colombera & Garella Bramaterra', count: 2, decant_hours: 1 })
  })

  it('okänd låda: 404, annan sajt: 400', async () => {
    expect((await api('GET', '/api/caviste?q=https%3A%2F%2Fwww.caviste.se%2Fcav%2Fcav0999-inget%2F')).status).toBe(404)
    expect((await api('GET', '/api/caviste?q=https%3A%2F%2Fexample.com%2F')).status).toBe(400)
  })
})

describe('drucken-logg (beslut 16)', () => {
  async function drink() {
    return (await api('POST', '/api/drinks', { kind: 'wine', name: 'Barolo', owned: true, count: 2 })).json<{ id: number }>()
  }

  it('skriver, listar senast först och tar bort', async () => {
    const d = await drink()
    expect(await (await api('GET', `/api/drinks/${d.id}/tastings`)).json()).toEqual({ tastings: [] })

    await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-01-05', rating: 4, note: 'till oxfilé' })
    const second = await (await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-06-20', rating: 5 })).json<{ id: number; note: string | null }>()
    expect(second.note).toBeNull()

    const { tastings } = await (await api('GET', `/api/drinks/${d.id}/tastings`)).json<{ tastings: Array<{ id: number; drunk_on: string; rating: number | null }> }>()
    expect(tastings.map((t) => t.drunk_on)).toEqual(['2026-06-20', '2026-01-05'])

    expect((await api('DELETE', `/api/drinks/${d.id}/tastings/${second.id}`)).status).toBe(204)
    const after = await (await api('GET', `/api/drinks/${d.id}/tastings`)).json<{ tastings: unknown[] }>()
    expect(after.tastings).toHaveLength(1)
  })

  it('avvisar datum och betyg som inte håller', async () => {
    const d = await drink()
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: 'i fredags' })).status).toBe(400)
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, {})).status).toBe(400)
    // Formen räckte förut: 2026-02-30 och 2026-13-01 sparades och sorterades som text (2026-11-04).
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-02-30' })).status).toBe(400)
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-13-01' })).status).toBe(400)
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2024-02-29' })).status).toBe(200)
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-06-20', rating: 6 })).status).toBe(400)
    expect((await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-06-20', rating: 3.5 })).status).toBe(400)
  })

  it('loggen försvinner med raden, ingen föräldralös rad blir kvar', async () => {
    const d = await drink()
    await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-06-20', rating: 5 })
    await api('DELETE', `/api/drinks/${d.id}`)
    const left = await env.DB.prepare('SELECT count(*) AS n FROM tasting WHERE drink_id = ?').bind(d.id).first<{ n: number }>()
    expect(left?.n).toBe(0)
  })

  it('listan bär senaste avsmakningen, betyget från just den raden och antalet', async () => {
    const d = await drink()
    const other = await drink()
    await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-01-05', rating: 2 })
    await api('POST', `/api/drinks/${d.id}/tastings`, { drunk_on: '2026-06-20', rating: 5 })

    const { drinks } = await (await api('GET', '/api/drinks')).json<{ drinks: Array<{ id: number; last_drunk_on: string | null; last_rating: number | null; tasting_count: number }> }>()
    const mine = drinks.find((x) => x.id === d.id)
    expect(mine).toMatchObject({ last_drunk_on: '2026-06-20', last_rating: 5, tasting_count: 2 })
    // En rad utan logg får nollvärden, inte undefined: klienten sorterar och renderar på dem.
    expect(drinks.find((x) => x.id === other.id)).toMatchObject({ last_drunk_on: null, last_rating: null, tasting_count: 0 })
  })

  it('okänd rad ger 404, inte en logg på ett främmande id', async () => {
    expect((await api('GET', '/api/drinks/99999/tastings')).status).toBe(404)
    expect((await api('POST', '/api/drinks/99999/tastings', { drunk_on: '2026-06-20' })).status).toBe(404)
  })
})
