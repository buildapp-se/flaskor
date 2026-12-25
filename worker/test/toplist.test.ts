import { SELF, env } from 'cloudflare:test'
import { beforeEach, describe, expect, it } from 'vitest'
import { parseCarried } from '../src/carried.ts'
import type { RatingRow, RatingsResult, TopStock, TopWine } from '../../shared/ratings.ts'

// Påhittade viner och betyg. Produkt-id 21955733 är det enda testets Systembolag har i lager, i butik 2401.
const AUTH = { authorization: 'Bearer test-kod' }
const api = (method: string, path: string, body?: unknown, headers: Record<string, string> = AUTH) =>
  SELF.fetch(`https://flaskor-api.test${path}`, { method, headers: { 'content-type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) })

const row = (number: string, r: Partial<RatingRow> = {}): RatingRow => ({ number, vintage: '2022', score: 16, note: 'Prisvärt', url: 'https://www.munskankarna.se/sv/vinlocus/x', rated_on: '2026-05-02', ...r })
const post = async (rows: unknown[], source = 'munskankarna') => api('POST', '/api/ratings', { source, rows })
const toplist = async () => (await (await api('GET', '/api/toplist')).json<{ wines: TopWine[] }>()).wines

function product(number: string, productId: string, vintage: string | null, assortment = 'FS') {
  const json = { productId, productNumber: number, productNameBold: 'Påhittat', productNameThin: number, producerName: 'Gården', vintage, country: 'Italien', categoryLevel2: 'Rött vin', priceInclVat: 129.5, volume: 750, assortment, hasImage: true }
  return env.DB.prepare('INSERT INTO sb_product (number, search, json, updated_at) VALUES (?, ?, ?, ?)').bind(number, 'pahittat', JSON.stringify(json), '2026-12-25T00:00:00Z')
}

beforeEach(async () => {
  await env.DB.batch([
    env.DB.prepare('DELETE FROM wine_rating'),
    env.DB.prepare('DELETE FROM sb_product'),
    product('1000101', '21955733', '2022'),
    product('1000201', '555', '2023'),
    product('1000301', '556', null, 'BS'),
  ])
})

describe('importen', () => {
  it('byter källans lista, skriver bara ändrat och rör inte den andra källan', async () => {
    const first = await post([row('1000101'), row('1000201')])
    expect(first.status, await first.clone().text()).toBe(200)
    expect(await first.json<RatingsResult>()).toEqual({ rows: 2, changed: 2, removed: 0 })
    await post([row('1000101', { vintage: '', score: null, url: 'https://vinbetyget.se/x', rated_on: null })], 'vinbetyget')
    expect(await (await post([row('1000101'), row('1000201')])).json()).toEqual({ rows: 2, changed: 0, removed: 0 })
    expect(await (await post([row('1000101', { score: 17 })])).json()).toEqual({ rows: 1, changed: 1, removed: 1 })
    expect((await toplist()).map((w) => [w.number, w.ratings.map((r) => [r.source, r.score])])).toEqual([['1000101', [['munskankarna', 17], ['vinbetyget', null]]]])
  })
  it('nekar tom lista, okänd källa, länk till annan sajt och skräp', async () => {
    await post([row('1000101')])
    for (const bad of [[], [row('x')], [row('1', { vintage: '22' })], [row('1', { score: 0 })], [row('1', { url: 'https://evil.example/' })], [null]]) expect((await post(bad)).status).toBe(400)
    expect((await post([row('1')], 'vivino')).status).toBe(400)
    expect(await toplist()).toHaveLength(1)
  })
  it('kräver tjänstenyckeln', async () => {
    expect((await api('POST', '/api/ratings', { source: 'vinbetyget', rows: [row('1')] }, {})).status).toBe(401)
    expect((await api('GET', '/api/toplist', undefined, {})).status).toBe(401)
    expect((await api('GET', '/api/toplist/stock?store=2401&numbers=1000101', undefined, {})).status).toBe(401)
  })
})

describe('listan', () => {
  it('väljer betyget för årgången som säljs före ett nyare för en annan', async () => {
    await post([row('1000101', { score: 15 }), row('1000101', { vintage: '2023', score: 18, rated_on: '2026-11-01' })])
    expect((await toplist())[0]).toMatchObject({ name: 'Påhittat 1000101', vintage: 2022, price: 129.5, volume_ml: 750, ratings: [{ score: 15, vintage: '2022', match: 'same' }] })
  })
  it('säger när betyget gäller en annan årgång, och tar inte med ordervaror eller viner utanför spegeln', async () => {
    await post([row('1000201'), row('1000301'), row('9999999')])
    const wines = await toplist()
    expect(wines.map((w) => w.number)).toEqual(['1000201'])
    expect(wines[0]?.ratings[0]?.match).toBe('other')
  })
})

describe('saldot', () => {
  const stock = async (query: string) => api('GET', `/api/toplist/stock?${query}`)
  it('ger saldo och hylla, noll för det butiken inte för, och slår bara upp betygsatta viner', async () => {
    await post([row('1000101')])
    expect(await (await stock('store=2401&numbers=1000101,1000201')).json()).toEqual({ stock: [{ number: '1000101', stock: 48, shelf: '14-04-03' }] satisfies TopStock[] })
    expect(await (await stock('store=9999&numbers=1000101')).json()).toEqual({ stock: [{ number: '1000101', stock: 0, shelf: null }] })
  })
  it('nekar fel butik, för många nummer och annat än siffror', async () => {
    for (const q of ['store=24&numbers=1', 'store=2401&numbers=', 'store=2401&numbers=1,2,3,4,5', 'store=2401&numbers=1;2']) expect((await stock(q)).status).toBe(400)
  })
})

describe('butikens sortiment', () => {
  const carried = (store: string, headers = AUTH as Record<string, string>) => api('GET', `/api/toplist/carried?store=${store}`, undefined, headers)
  it('ger bara de betygsatta vinerna butiken för, och listans datum', async () => {
    await post([row('1000101'), row('1000201')])
    expect(await (await carried('2401')).json()).toEqual({ at: '2026-12-11T20:04:35.000Z', numbers: ['1000101'] })
  })
  it('felar rent när listan saknas, ligger nere eller gäller fel butik, och kräver konto', async () => {
    expect((await carried('2499')).status).toBe(404)
    expect((await carried('2402')).status).toBe(503)
    expect((await carried('2403')).status).toBe(502)
    expect((await carried('../x')).status).toBe(400)
    expect((await carried('2401', {})).status).toBe(401)
  })
  it('godtar inget annat än en hel lista', () => {
    const good = { id: '2401', fetchedAt: '2026-12-11T20:04:35+00:00', products: ['1'] }
    const parse = (o: unknown) => () => parseCarried(typeof o === 'string' ? o : JSON.stringify(o), '2401', Date.parse('2026-12-25T00:00:00Z'))
    expect(parse(good)()).toEqual({ at: '2026-12-11T20:04:35.000Z', numbers: ['1'] })
    for (const bad of ['<html>', 'null', { ...good, id: '2402' }, { ...good, fetchedAt: 'igår' }, { ...good, fetchedAt: '2027-12-11' }, { ...good, products: [] }, { ...good, products: ['1', '<b>'] }, { ...good, products: [1] }, `"${'x'.repeat(300_001)}"`])
      expect(parse(bad)).toThrow()
  })
})
