import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Drink } from '../../shared/types.ts'
import { blankDrink } from '../local.ts'
import { Shelf } from './Shelf.tsx'

const html = (d: Partial<Drink> & Pick<Drink, 'kind'>) => renderToStaticMarkup(createElement(Shelf, { rows: [{ ...blankDrink(d.kind), id: 7, name: 'Test', ...d }] }))

it('länkar till flaskan och visar årgång och piller för vin', () => {
  const wine = html({ kind: 'wine', vintage: 2019, count: 1 })
  expect(wine).toContain('href="#/flaska/7"')
  expect(wine).toContain('>2019<')
  expect(wine).toContain('Okänt')
})

it('visar antalet bara när det är fler än en', () => {
  expect(html({ kind: 'wine', count: 1 })).not.toContain('fl-shelf__count')
  expect(html({ kind: 'wine', count: 3 })).toContain('aria-label="3 flaskor"')
})

it('ger öl inget piller', () => {
  expect(html({ kind: 'beer', count: 6 })).not.toContain('fl-pill')
})

it('visar nivån på en öppnad sprit utan oöppnade', () => {
  const spirit = html({ kind: 'spirit', count: 0, open_level: 2 })
  expect(spirit).toContain('Öppnad: halv')
  expect(spirit).not.toContain('fl-shelf__count')
  expect(spirit).not.toContain('fl-pill')
})
