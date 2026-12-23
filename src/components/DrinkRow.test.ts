import { afterEach, expect, it, vi } from 'vitest'
import { blankDrink } from '../local.ts'
import { DrinkRow } from './DrinkRow.tsx'

afterEach(() => vi.unstubAllGlobals())

it('Enter öppnar flaskan från raden, men inte från en knapp i den', () => {
  const location = { hash: '#/' }
  vi.stubGlobal('window', { location })
  const row = DrinkRow({ drink: { ...blankDrink('wine'), id: 7 } }).props as { onKeyDown(e: unknown): void }
  const self = {}
  row.onKeyDown({ key: 'Enter', target: {}, currentTarget: self })
  expect(location.hash).toBe('#/')
  row.onKeyDown({ key: 'Enter', target: self, currentTarget: self })
  expect(location.hash).toBe('#/flaska/7')
})
