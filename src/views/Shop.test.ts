import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { Drink } from '../../shared/types.ts'
import { blankDrink } from '../local.ts'
import { SHOP_KEY } from '../shop.ts'
import { S } from '../strings.ts'
import { wishRow } from '../unpack.ts'
import { Shop } from './Shop.tsx'

const wish = (id: number): Drink => ({ ...blankDrink('wine'), id, name: `Vin ${id}`, source_kind: 'systembolaget', source_id: `70000${id}` })
const drinks = [wish(1), wish(2)]
const bag = vi.hoisted(() => ({ rows: [] as unknown[] }))
vi.mock('../store.tsx', () => ({ useStore: () => ({ drinks, guest: false, undo: null, notice: null }) }))
vi.mock('../bag.ts', () => ({ useBag: () => ({ rows: bag.rows, saving: null }), changeBag: () => {} }))

/** Vyn efter en koll där raderna i `gone` inte finns i butiken och resten inte hann kollas. */
const html = (gone: number[]) => {
  const stock = Object.fromEntries(gone.map((id) => [id, { store: '2420', stock: 0, shelf: null, in_assortment: true, at: '2026-12-30T10:00:00.000Z' }]))
  const saved: Record<string, object> = { 'flaskor.store': { id: '2420' }, [SHOP_KEY]: { store: '2420', stock } }
  vi.stubGlobal('localStorage', { getItem: (key: string) => JSON.stringify(saved[key] ?? null) })
  return renderToStaticMarkup(createElement(Shop))
}

afterEach(() => {
  vi.unstubAllGlobals()
  bag.rows = []
})

it('säger att inget finns i butiken först när allt är kollat', () => {
  expect(html([1])).not.toContain(S.shop.noneHere)
  expect(html([1, 2])).toContain(S.shop.noneHere)
})

it('en avbockad flaska som inte finns i butiken syns ändå', () => {
  expect(html([1])).not.toContain('<details class="fl-shop__absent" open')
  bag.rows = [wishRow(drinks[0]!)]
  expect(html([1])).toContain('<details class="fl-shop__absent" open')
})
