import { describe, expect, it } from 'vitest'
import type { Drink } from '../shared/types.ts'
import { blankDrink } from './local.ts'
import { askOrder, knownStock, oldestAt, SHOP_INITIAL, shelfOf, shopGroups, type ShopState, type ShopStock } from './shop.ts'

const wish = (id: number, name = `Vin ${id}`, over: Partial<Drink> = {}): Drink => ({ ...blankDrink('wine'), id, name, ...over })
const at = '2026-12-30T10:00:00.000Z'
const stock = (shelf: string | null, over: Partial<ShopStock> = {}): ShopStock => ({ store: '1', stock: 5, shelf, in_assortment: true, at, ...over })
const ids = (rows: Drink[]) => rows.map((d) => d.id)

describe('hyllordning', () => {
  it('räknar siffrorna som tal, utan hylla sist, och namnet avgör vid lika', () => {
    const shelves: Array<string | null> = ['14-02-01', '2-10-01', null, 'Kyl 3', '14-02-01', '02-09-01', ' ', '14-02-01B', '14-10-01']
    const rows = shelves.map((_, i) => wish(i + 1, i === 4 ? 'Amarone' : `Vin ${i + 1}`))
    const { here } = shopGroups(rows, Object.fromEntries(shelves.map((s, i) => [i + 1, stock(s)])))
    expect(ids(here)).toEqual([6, 2, 5, 1, 8, 9, 4, 3, 7])
    expect(shelfOf(stock(' '))).toBeNull()
  })
})

describe('grupperna', () => {
  it('finns, inget saldo, och slut eller förs inte', () => {
    const rows = [1, 2, 3, 4].map((id) => wish(id))
    const groups = shopGroups(rows, { 1: stock('1-1-1'), 2: stock('1-1-2', { stock: 0 }), 3: stock(null, { stock: 0, in_assortment: false }) })
    expect([ids(groups.here), ids(groups.unchecked), ids(groups.absent)]).toEqual([[1], [4], [2, 3]])
  })
})

describe('sparat saldo', () => {
  const state: ShopState = { store: '1', stock: { 1: stock('1-1-1'), 2: stock('1-1-2') } }

  it('gäller bara butiken det hämtades i och rader som är kvar', () => {
    expect(Object.keys(knownStock(state, '1', [wish(1), wish(3)]))).toEqual(['1'])
    expect(knownStock(state, '2', [wish(1)])).toEqual({})
    expect(knownStock(SHOP_INITIAL, null, [wish(1)])).toEqual({})
  })
  it('oläsligt innehåll räknas som inget saldo', () => {
    for (const bad of [null, 3, 'x', [], { 1: null }, { 1: { stock: 'x' } }, { 1: { ...stock('1'), at: 'i går' } }, { 1: { ...stock('1'), shelf: 14 } }])
      expect(knownStock({ store: '1', stock: bad } as unknown as ShopState, '1', [wish(1)])).toEqual({})
  })
  it('den äldsta tiden är den som visas', () => {
    expect(oldestAt({ 1: stock('1'), 2: stock('2', { at: '2026-12-29T10:00:00.000Z' }) })).toBe('2026-12-29T10:00:00.000Z')
    expect(oldestAt({})).toBeNull()
  })
})

it('utgångna varor frågas sist', () => {
  expect(ids(askOrder([wish(1, 'a', { availability: 'sold_out' }), wish(2), wish(3, 'b', { availability: 'discontinued' }), wish(4)]))).toEqual([2, 4, 1, 3])
})
