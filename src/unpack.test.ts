import { afterEach, describe, expect, it, vi } from 'vitest'
import { changeBag, dropBag, readBag, setSaving } from './bag.ts'
import type { Candidate, Drink, Preview } from '../shared/types.ts'
import { blankDrink } from './local.ts'
import { arrive, bottles, change, newRow, parseBag, plan, put, settle, splitNumbers, step, toInput, total, wishRow, type BagRow } from './unpack.ts'

const drink = (id: number, over: Partial<Drink>): Drink => ({ ...blankDrink('wine'), id, ...over })
const preview = (over: Partial<Preview>): Preview => wishRow(drink(0, over)).preview!
const hit = (over: Partial<Candidate>): Candidate => ({ number: '7602', name: 'Barolo', producer: null, category: null, volume_ml: null, price: 200, vintage: 2020, image_url: null, ...over })
const sb = { source_kind: 'systembolaget', source_id: '7602', name: 'Barolo', vintage: 2020 } as const
const bought = (p: Partial<Preview>, over: Partial<BagRow> = {}) => newRow({ preview: preview(p), ...over })

describe('flera artikelnummer i samma ruta', () => {
  it('två eller fler nummer, åtskilda av mellanslag, komma eller radbrytning', () => {
    expect(splitNumbers('7602 2054')).toEqual(['7602', '2054'])
    expect(splitNumbers('7602, 2054\n7562401')).toEqual(['7602', '2054', '7562401'])
    expect(splitNumbers('75624 01 2054 01')).toEqual(['7562401', '205401'])
  })
  it('ett namn med siffror, ett ensamt nummer och en streckkod är inte flera nummer', () => {
    for (const text of ['Absolut 100', '7602', '75624 01', '7312040017072', '7 312040 017072', 'Barolo 2019 2020', '']) expect(splitNumbers(text)).toBeNull()
  })
})

describe('kassen', () => {
  it('samma flaska igen höjer antalet, en annan årgång är en egen rad', () => {
    let bag = put([], newRow({ candidate: hit({}) }))
    bag = put(bag, newRow({ candidate: hit({}) }))
    expect(bag.map((r) => r.count)).toEqual([2])
    bag = put(bag, newRow({ candidate: hit({ vintage: 2021 }) }))
    bag = put(bag, bought(sb))
    expect(bag.map((r) => [r.preview?.vintage ?? r.candidate?.vintage, r.count])).toEqual([[2021, 1], [2020, 3]])
  })
  it('från Önskelistan och ur söket blir en rad som minns önskningen', () => {
    const wish = drink(4, { name: 'Barolo', vintage: 2020 })
    const bag = put(put([], bought(sb)), wishRow(wish))
    expect(bag).toMatchObject([{ count: 2, wish: 4 }])
  })
  it('en hämtad rad som visar sig vara en flaska i kassen slås ihop med den', () => {
    const row = newRow({ candidate: hit({ number: '99' }) })
    const bag = arrive([row, bought({ name: 'Barolo', vintage: 2020 })], row.key, preview({ ...sb, source_id: '99' }))
    expect(bag).toHaveLength(1)
    expect(bag[0]!.count).toBe(2)
    expect(arrive([], row.key, preview(sb))).toEqual([])
  })
  it('minus på den sista tar bort raden, och summan hoppar över okända priser', () => {
    const row = bought({ ...sb, price_current: 200 }, { count: 2 })
    const bag = [row, bought({ name: 'Utan pris' })]
    expect(bottles(bag)).toBe(3)
    expect(total(bag)).toBe(400)
    expect(total([bag[1]!])).toBeNull()
    expect(step(step(bag, row.key, -1), row.key, -1)).toEqual([bag[1]])
  })
  it('oläsligt eller gammalt innehåll ger en tom kasse', () => {
    for (const raw of [null, '', '{', '{}', 'null', '[null, 3, {"key":"a","count":0}, {"key":"a","count":1,"wish":null,"preview":null,"candidate":{}}]']) expect(parseBag(raw)).toEqual([])
    const bag = [bought(sb), newRow({ candidate: hit({}) })]
    expect(parseBag(JSON.stringify(bag))).toEqual(bag)
  })
})

describe('vad som skrivs', () => {
  it('önskad: köpt med antal och priset som gäller, och tillbaka till som det var', () => {
    const wish = drink(1, { name: 'Barolo', price_paid: 150, price_current: 180 })
    const [s] = plan([{ ...wishRow(wish), count: 2 }], [wish])
    expect(change({ ...s!, drink: s!.drink! })).toEqual({ patch: { owned: true, count: 2, price_paid: 180 }, before: { owned: false, count: 0, price_paid: 150 } })
  })
  it('ägd, också slut: bara antalet höjs', () => {
    const own = drink(2, { ...sb, owned: true, count: 0, price_paid: 90 })
    const [s] = plan([bought({ ...sb, price_current: 200 }, { count: 3 })], [own, drink(3, sb)])
    expect(change({ ...s!, drink: s!.drink! })).toEqual({ patch: { count: 3 }, before: { count: 0 } })
  })
  it('ny: hela flaskan, ägd, med inköpspris', () => {
    const [s] = plan([bought({ ...sb, price_current: 200 }, { count: 3 })], [drink(3, { ...sb, vintage: 2019 })])
    expect(s!.drink).toBeNull()
    expect(toInput(s!)).toMatchObject({ name: 'Barolo', owned: true, count: 3, price_paid: 200 })
  })
  it('önskningen är köpt, borttagen eller en annan flaska: den används inte', () => {
    const row = wishRow(drink(1, { name: 'Barolo' }))
    expect(plan([row], [])[0]!.drink).toBeNull()
    expect(plan([row], [drink(1, { name: 'Chablis' })])[0]!.drink).toBeNull()
    expect(plan([row], [drink(1, { name: 'Barolo', owned: true, count: 1 })])[0]!.drink).toMatchObject({ id: 1, owned: true })
  })
  it('två rader som hör till samma flaska blir en skrivning med båda antalen', () => {
    const own = drink(5, { ...sb, name: 'Min Barolo', owned: true, count: 1 })
    const steps = plan([bought(sb, { count: 2 }), bought({ name: 'Min Barolo', vintage: 2020 })], [own])
    expect(steps).toHaveLength(1)
    expect(change({ ...steps[0]!, drink: own }).patch).toEqual({ count: 4 })
  })
})

describe('ett nytt försök efter ett svar som kom bort', () => {
  const row = bought(sb, { count: 2, sent: { id: 5, count: 3, n: 2, before: { count: 1 } } })
  it('skrivningen kom fram: raden är klar och går att ångra', () => {
    expect(settle([row], [drink(5, { ...sb, owned: true, count: 3 })])).toEqual({ left: [], landed: [{ id: 5, count: 2, before: { count: 1 } }] })
    expect(settle([{ ...row, count: 3 }], [drink(5, { ...sb, owned: true, count: 3 })]).left).toMatchObject([{ count: 1 }])
  })
  it('den kom inte fram, eller numret är en annan flaska: raden skrivs', () => {
    expect(settle([row], [drink(5, { ...sb, owned: true, count: 1 })]).left).toEqual([row])
    expect(settle([row], [drink(5, { name: 'Chablis', owned: true, count: 3 })]).left).toEqual([row])
  })
  it('en ny rad skickas igen med samma nyckel, inte som en höjning av raden som hann sparas', () => {
    const fresh = { ...row, sent: { id: null, count: 2, n: 2, before: {} } }
    expect(settle([fresh], []).left).toEqual([fresh])
    expect(plan([fresh], [drink(9, { ...sb, owned: true, count: 2 })])).toEqual([{ rows: [fresh], count: 2, drink: null }])
  })
})

describe('kassen i webbläsaren', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('sparas vid varje ändring och försvinner vid utloggning, även mitt i en sparning', () => {
    const kept = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) })
    changeBag((rows) => put(rows, bought(sb)))
    setSaving({ at: 1, of: 1 })
    expect(parseBag(kept.get('flaskor.unpack')!)).toHaveLength(1)
    dropBag()
    expect(readBag()).toEqual({ rows: [], saving: null })
    expect(kept.size).toBe(0)
  })
  it('följer en annan flik också när ingen vy visar den: en inställd kasse ställs inte in igen', async () => {
    let saved: string | null = JSON.stringify([bought(sb)])
    const tab = new EventTarget()
    vi.stubGlobal('localStorage', { getItem: () => saved })
    vi.stubGlobal('window', tab)
    vi.resetModules()
    const bag = await import('./bag.ts')
    expect(bag.readBag().rows).toHaveLength(1)
    saved = null
    tab.dispatchEvent(Object.assign(new Event('storage'), { key: 'flaskor.unpack' }))
    expect(bag.readBag().rows).toEqual([])
  })
})
