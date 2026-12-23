import { expect, it } from 'vitest'
import type { Drink } from '../shared/types.ts'
import { addRow, putRow } from './rows.ts'

const row = (id: number, patch: Partial<Drink> = {}) => ({ id, count: 1, last_drunk_on: null, last_rating: null, tasting_count: 0, ...patch }) as Drink

it('svaret på en ändring nollar inte avsmakningarnas sammandrag', () => {
  const log = { last_drunk_on: '2026-12-01', last_rating: 5, tasting_count: 12 }
  expect(putRow([row(1, log), row(2)], row(1, { count: 4 }))).toEqual([row(1, { ...log, count: 4 }), row(2)])
})

it('en ny rad läggs sist, en gång', () => {
  expect(addRow([row(1)], row(2)).map((d) => d.id)).toEqual([1, 2])
  expect(addRow([row(1), row(2)], row(2)).map((d) => d.id)).toEqual([1, 2])
})

it('svaret på en ändring lägger inte tillbaka en rad som tagits bort under tiden', () => {
  expect(putRow([row(1)], row(2)).map((d) => d.id)).toEqual([1])
})
