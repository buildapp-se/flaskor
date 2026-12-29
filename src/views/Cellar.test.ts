import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import type { Drink } from '../../shared/types.ts'
import { blankDrink } from '../local.ts'
import { Cellar } from './Cellar.tsx'

const year = new Date().getFullYear()
const wine = (id: number, country: string, count = 1): Drink => ({ ...blankDrink('wine'), id, name: `Vin ${id}`, owned: true, country, count, drink_from: year - 1, drink_to: year })
const drinks = [wine(1, 'Italien'), wine(2, 'Frankrike'), wine(3, 'Frankrike'), wine(4, 'Italien', 0)]
vi.mock('../store.tsx', () => ({ useStore: () => ({ drinks, patch: () => {} }), useBulkActions: () => ({}) }))

const html = (saved: object) => {
  vi.stubGlobal('localStorage', { getItem: () => JSON.stringify(saved) })
  return renderToStaticMarkup(createElement(Cellar))
}
const due = (markup: string) => Number(/Dags att dricka <strong[^>]*>(\d+)</.exec(markup)?.[1])
const rows = (markup: string) => markup.match(/class="fl-row__name/g)?.length

afterEach(() => vi.unstubAllGlobals())

it.each([{}, { country: 'Italien' }, { query: 'vin 3' }])('talet i Dags att dricka är raderna ett tryck visar: %j', (filter) => {
  expect(due(html(filter))).toBe(rows(html({ ...filter, dueOnly: true })))
})

it('en flaska som just druckits slut går att hitta igen i Dags att dricka', () => {
  expect(html({ dueOnly: true })).toContain('fl-slut')
})
