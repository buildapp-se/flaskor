import { isValidElement, type ReactNode } from 'react'
import { expect, it } from 'vitest'
import { Highlight } from './components/Highlight.tsx'
import { matchesWords } from './search.ts'

it('orden får stå i olika fält, men alla måste träffa', () => {
  const fields = ['Barolo', 'Poderi Colla', null, '2019', 'Fläsk och svamp']
  expect(matchesWords(fields, 'barolo 2019')).toBe(true)
  expect(matchesWords(fields, ' Colla  barolo ')).toBe(true)
  expect(matchesWords(fields, 'fläsk')).toBe(true)
  expect(matchesWords(fields, 'barolo 2018')).toBe(false)
  expect(matchesWords(fields, '')).toBe(true)
})

it('markerar varje ord, hela frasen där den står, och tål tecken som betyder något i ett reguljärt uttryck', () => {
  const marked = (text: string, query: string) => ([Highlight({ text, query })].flat() as ReactNode[]).filter(isValidElement).map((e) => (e.props as { children: string }).children)
  expect(marked('Chablis La Butte', 'la butte')).toEqual(['La Butte'])
  expect(marked('Fläsk och svamp', 'svamp fläsk')).toEqual(['Fläsk', 'svamp'])
  expect(marked('Cuvée (Brut) 100 %', '(brut)')).toEqual(['(Brut)'])
  expect(marked('Barolo', '')).toEqual([])
})
