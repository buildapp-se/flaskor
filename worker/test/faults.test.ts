import { SELF, env } from 'cloudflare:test'
import { createRemoteJWKSet, errors } from 'jose'
import { describe, expect, it } from 'vitest'
import { TransientError, UnauthorizedError } from '../../shared/errors.ts'
import type { Drink, Tasting } from '../../shared/types.ts'
import { authenticate, tokenError } from '../src/auth.ts'
import { exportHousehold, forgetOnce, importDrinks, insertDrink } from '../src/db.ts'
import { deleteAccount, householdOf, joinHousehold } from '../src/household.ts'
import { refreshAll } from '../src/index.ts'

// Felinjektion (2026-12-23): svaret som försvann efter att servern sparat, anropet som dog mellan två skrivningar, och två enheter samtidigt.

const call = (method: string, path: string, body?: unknown) =>
  SELF.fetch(`https://flaskor-api.test${path}`, { method, headers: { 'content-type': 'application/json', authorization: 'Bearer test-kod' }, body: body === undefined ? undefined : JSON.stringify(body) })
const member = async () => {
  const who = { kind: 'user' as const, uid: `fel-${crypto.randomUUID()}`, email: 'fel@example.se' }
  return { who, hh: await householdOf(env.DB, who) }
}
const wine = (name: string) => ({ kind: 'wine', name, owned: true, count: 1, vivino_rating: null })
const tasting = (note: string) => ({ drunk_on: '2026-12-01', rating: 4, note })

/** Databasen som dör vid skrivning nummer `n`: allt före är sparat, inget efter. */
function dyingAt(n: number): D1Database {
  let writes = 0
  const step = () => {
    if (++writes >= n) throw new Error('worker killed')
  }
  return new Proxy(env.DB, {
    get(db, key) {
      if (key === 'batch') return async (statements: D1PreparedStatement[]) => (step(), db.batch(statements))
      if (key !== 'prepare') return Reflect.get(db, key)
      return (sql: string) => {
        if (/^\s*(INSERT|UPDATE|DELETE)/i.test(sql)) {
          const statement = db.prepare(sql)
          return { bind: (...v: unknown[]) => { const bound = statement.bind(...v); return Object.assign(bound, { run: async () => (step(), db.batch([bound]).then((r) => r[0])), first: async (c?: string) => (step(), db.batch<Record<string, unknown>>([bound]).then((r) => (c ? (r[0]?.results[0]?.[c] ?? null) : (r[0]?.results[0] ?? null)))) }) } }
        }
        return db.prepare(sql)
      }
    },
  })
}

describe('samma nyckel skapar en gång', () => {
  it('en flaska: nytt försök ger samma rad, med det senaste försökets uppgifter', async () => {
    const path = `/api/drinks?once=${crypto.randomUUID()}`
    const first = await (await call('POST', path, { ...wine('Tappat svar'), owned: false, count: 0 })).json<Drink>()
    const again = await (await call('POST', path, wine('Tappat svar'))).json<Drink>()
    expect(again).toMatchObject({ id: first.id, owned: true, count: 1 })
    const { drinks } = await (await call('GET', '/api/drinks')).json<{ drinks: Drink[] }>()
    expect(drinks.filter((d) => d.name === 'Tappat svar')).toHaveLength(1)
  })
  it('två samtidiga försök ger en rad', async () => {
    const { hh } = await member()
    const key = `once:${hh}:${crypto.randomUUID()}`
    const [a, b] = await Promise.all([insertDrink(env.DB, hh, { kind: 'wine', name: 'X' }, key), insertDrink(env.DB, hh, { kind: 'wine', name: 'X' }, key)])
    expect(a.id).toBe(b.id)
    expect((await exportHousehold(env.DB, hh)).drinks).toHaveLength(1)
  })
  it('en borttagen rad skapas på nytt, och en annans nyckel når ingen annans rad', async () => {
    const id = crypto.randomUUID()
    const first = await (await call('POST', `/api/drinks?once=${id}`, wine('Borta'))).json<Drink>()
    await call('DELETE', `/api/drinks/${first.id}`)
    const again = await (await call('POST', `/api/drinks?once=${id}`, wine('Borta'))).json<Drink>()
    expect(again.id).not.toBe(first.id)
    const { hh } = await member()
    const other = await insertDrink(env.DB, hh, { kind: 'wine', name: 'Min' }, `once:${hh}:${id}`)
    expect(other).toMatchObject({ household_id: hh, name: 'Min' })
  })
  it('en avsmakning', async () => {
    const drink = await (await call('POST', '/api/drinks', wine('Logg'))).json<Drink>()
    const path = `/api/drinks/${drink.id}/tastings?once=${crypto.randomUUID()}`
    const first = await (await call('POST', path, tasting('gott'))).json<Tasting>()
    expect(await (await call('POST', path, tasting('mycket gott'))).json<Tasting>()).toMatchObject({ id: first.id, note: 'mycket gott' })
    expect((await (await call('GET', `/api/drinks/${drink.id}/tastings`)).json<{ tastings: Tasting[] }>()).tastings).toHaveLength(1)
  })
  it('utan nyckel, som en äldre klient, blir det en rad per anrop; en orimlig nyckel nekas', async () => {
    const a = await (await call('POST', '/api/drinks', wine('Två'))).json<Drink>()
    const b = await (await call('POST', '/api/drinks', wine('Två'))).json<Drink>()
    expect(a.id).not.toBe(b.id)
    expect((await call('POST', '/api/drinks?once=a%25', wine('Nej'))).status).toBe(400)
  })
  it('natten glömmer nycklar äldre än en månad, inget annat', async () => {
    await env.DB.batch([
      env.DB.prepare("INSERT INTO sb_meta (key, value) VALUES ('once:1:gammal', date('now', '-31 days') || ' 1'), ('once:1:nyckel', date('now') || ' 1'), ('annat', '2020-01-01')"),
    ])
    await refreshAll(env.DB, { kind: 'service' })
    const { results } = await env.DB.prepare("SELECT key FROM sb_meta WHERE key IN ('once:1:gammal', 'once:1:nyckel', 'annat') ORDER BY key").all<{ key: string }>()
    expect(results.map((r) => r.key)).toEqual(['annat', 'once:1:nyckel'])
    await forgetOnce(env.DB)
  })
})

describe('avbrott mellan två skrivningar', () => {
  it('importen: allt eller inget, och ett nytt försök ger varje flaska en gång med sin logg', async () => {
    const body = { drinks: [{ ...wine('Ett'), tastings: Array.from({ length: 30 }, (_, i) => tasting(`ett ${i}`)) }, wine('Mellan'), { ...wine('Två'), tastings: [tasting('två')] }] }
    for (let n = 1; n <= 3; n++) {
      const { hh } = await member()
      const key = `once:${hh}:${crypto.randomUUID()}`
      await importDrinks(dyingAt(n), hh, body, undefined, key).catch(() => undefined)
      const half = await exportHousehold(env.DB, hh)
      expect([half.drinks.length, half.tastings.length], `dog vid skrivning ${n}`).toSatisfy(([d, t]) => (d === 0 && t === 0) || (d === 3 && t === 31))
      await importDrinks(env.DB, hh, body, undefined, key)
      await importDrinks(env.DB, hh, body, undefined, key)
      const { drinks, tastings } = await exportHousehold(env.DB, hh)
      expect(drinks.map((d) => [d.name, d.tasting_count])).toEqual([['Ett', 30], ['Mellan', 0], ['Två', 1]])
      expect(tastings.filter((t) => t.note === 'två').map((t) => t.drink_id)).toEqual([drinks[2]!.id])
    }
  })
  it('att gå med: dör anropet gäller koden fortfarande, eller så är man med', async () => {
    for (let n = 1; n <= 3; n++) {
      const host = await member()
      const guest = await member()
      const code = await env.DB.prepare('SELECT invite_code FROM household WHERE id = ?').bind(host.hh).first<string>('invite_code')
      await joinHousehold(dyingAt(n), guest.who, guest.hh, { code }).catch(() => undefined)
      if ((await householdOf(env.DB, guest.who)) !== host.hh) await joinHousehold(env.DB, guest.who, guest.hh, { code })
      expect(await householdOf(env.DB, guest.who), `dog vid skrivning ${n}`).toBe(host.hh)
    }
  })
  it('radera konto: inga flaskor blir kvar i ett hushåll utan medlemmar', async () => {
    for (let n = 1; n <= 4; n++) {
      const { who, hh } = await member()
      await insertDrink(env.DB, hh, { kind: 'wine', name: 'Hemlig' })
      await deleteAccount(dyingAt(n), who, hh).catch(() => undefined)
      const members = await env.DB.prepare('SELECT COUNT(*) AS n FROM member WHERE household_id = ?').bind(hh).first<number>('n')
      const left = await env.DB.prepare('SELECT COUNT(*) AS n FROM drink WHERE household_id = ?').bind(hh).first<number>('n')
      expect(left, `dog vid skrivning ${n}`).toBe(members)
    }
  })
})

describe('två enheter', () => {
  const count = async (body: unknown, start = 5) => {
    const drink = await (await call('POST', '/api/drinks', { ...wine('Delad'), count: start })).json<Drink>()
    await call('PATCH', `/api/drinks/${drink.id}`, { count: 3 })
    const res = await call('PATCH', `/api/drinks/${drink.id}`, body)
    return res.status === 200 ? (await res.json<Drink>()).count : res.status
  }
  it('Drack en räknar från det som finns, inte från det gamla på skärmen', async () => {
    expect(await count({ count: 4, count_from: 5 })).toBe(2)
    expect(await count({ count: 6, count_from: 5 })).toBe(4)
    expect(await count({ count: 0, count_from: 5 })).toBe(0)
    expect(await count({ count: 4 })).toBe(4)
    expect(await count({ count: 4, count_from: 'x' })).toBe(400)
  })
})

describe('Googles nycklar', () => {
  it('går de inte att hämta är det 503 och inte 401, som loggar ut och tömmer enheten', async () => {
    // Formen räcker: nyckeln hämtas innan signaturen prövas.
    const b64 = (o: object) => btoa(JSON.stringify(o)).replace(/=/g, '')
    const request = new Request('https://x.test', { headers: { authorization: `Bearer ${b64({ alg: 'RS256', kid: 'test' })}.${b64({ sub: 'a' })}.AAAA` } })
    await expect(authenticate(request, { FIREBASE_PROJECT_ID: 'x' }, createRemoteJWKSet(new URL('https://nycklar-nere.test/')))).rejects.toBeInstanceOf(TransientError)
    expect(tokenError(new errors.JWKSTimeout())).toBeInstanceOf(TransientError)
    expect(tokenError(new errors.JWTExpired('exp', {}))).toBeInstanceOf(UnauthorizedError)
    expect(tokenError(new errors.JWKSNoMatchingKey())).toBeInstanceOf(UnauthorizedError)
  })
})
