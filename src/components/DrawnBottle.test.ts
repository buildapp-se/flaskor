import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Drink } from '../../shared/types.ts'
import { blankDrink } from '../local.ts'
import { Shelf } from './Shelf.tsx'

const html = (...rows: Array<Partial<Drink>>) => renderToStaticMarkup(createElement(Shelf, { rows: rows.map((d, i) => ({ ...blankDrink('spirit'), id: i + 1, name: 'Gin', ...d })) }))
const surface = (open_level: Drink['open_level']) => Number(html({ open_level }).match(/<rect x="0" y="([\d.]+)"/)![1])

it('ritar bara när foto saknas', () => {
  expect(html({ image_url: null })).toMatch(/<svg(?!.*<img)/)
  expect(html({ image_url: 'https://example.com/a.png' })).toMatch(/<img(?!.*<svg)/)
})

it('sänker vätskan lika mycket per fjärdedel, och en oöppnad är full', () => {
  const [full, three, half, one] = ([4, 3, 2, 1] as const).map(surface) as [number, number, number, number]
  expect(three - full).toBeGreaterThan(10)
  expect(half - three).toBeCloseTo(three - full)
  expect(one - half).toBeCloseTo(three - full)
  expect(surface(null)).toBe(full)
})

it('ritar en slut flaska tom, men en önskad full', () => {
  const y = (d: Partial<Drink>) => Number(html({ open_level: null, count: 0, ...d }).match(/<rect x="0" y="([\d.]+)"/)![1])
  expect(y({ owned: true })).toBeGreaterThan(surface(1))
  expect(y({ owned: false })).toBe(surface(4))
})

it('ger två flaskor på samma sida var sitt id', () => {
  const ids = [...html({}, {}).matchAll(/ id="([^"]+)"/g)].map((m) => m[1])
  expect(ids).toHaveLength(2)
  expect(new Set(ids).size).toBe(2)
})
