import { expect, it } from 'vitest'
import type { Drink } from '../shared/types.ts'
import { dueGroups, isDue } from './due.ts'
import { blankDrink } from './local.ts'

const TODAY = new Date(2026, 11, 31, 23, 59)
const wine = (name: string, drink_from: number | null, drink_to: number | null, price_paid: number | null = 100): Drink => ({ ...blankDrink('wine'), owned: true, count: 1, name, drink_from, drink_to, price_paid })
const names = (rows: Drink[], today = TODAY) => dueGroups(rows, today).map((g) => [g.state, ...g.rows.map((d) => d.name)])

it('sista året först, sedan tidigast slut, högst pris och namn; saknat pris sist', () => {
  const rows = [
    wine('Utan pris', 2020, 2028, null),
    wine('Sen', 2020, 2030, 900),
    wine('B', 2020, 2028),
    wine('Å', 2020, 2028),
    wine('A', 2020, 2028),
    wine('Dyr', 2020, 2028, 500),
    wine('Billig i år', 2020, 2026, 50),
    wine('Dyr i år', 2020, 2026, 60),
  ]
  const before = [...rows]
  expect(names(rows)).toEqual([
    ['soon', 'Dyr i år', 'Billig i år'],
    ['drink', 'Dyr', 'A', 'B', 'Å', 'Utan pris', 'Sen'],
  ])
  expect(rows).toEqual(before)
})

it('vänta, förbi och okänt fönster är inte med, och tomma grupper syns inte', () => {
  const out = [wine('Vänta', 2027, 2030), wine('Förbi', 2020, 2025), wine('Halvt', 2020, null), wine('Inget', null, null)]
  expect(names(out)).toEqual([])
  expect(out.some((d) => isDue(d, TODAY))).toBe(false)
  expect(names([...out, wine('Redo', 2026, 2027)])).toEqual([['drink', 'Redo']])
})

it('nyår: årets sista flaskor försvinner och nästa års flyttar upp', () => {
  const rows = [wine('Till 2026', 2020, 2026), wine('Till 2027', 2020, 2027)]
  expect(names(rows)).toEqual([['soon', 'Till 2026'], ['drink', 'Till 2027']])
  expect(names(rows, new Date(2027, 0, 1))).toEqual([['soon', 'Till 2027']])
})
