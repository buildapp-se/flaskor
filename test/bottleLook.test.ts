import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { bottleLook, labelLetter } from '../src/bottleLook.ts'

const wine = (category: string | null) => bottleLook({ kind: 'wine', category, name: 'Test' })
const liquid = (category: string | null, name: string) => bottleLook({ kind: 'spirit', category, name }).liquid

const RED = liquid('Bitterlikör', 'Campari')
const BROWN = liquid('Bitter', 'Angostura bitters')
const COFFEE = liquid('Likör', 'Kaffelikör')
const RASPBERRY = liquid('Likör', 'Hallonlikör')
const GREEN = liquid('Absint', 'Absint')
const AMBER = liquid('Whisky', 'Lagavulin')
const PALE = liquid('Vodka', 'Vodka')
const NEUTRAL = liquid(null, 'Något')

it('ger varje vinsort sin egen flaska och gissar aldrig rött', () => {
  const [red, white, rose, bubbly, none] = ['Rött vin', 'Vitt vin', 'Rosévin', 'Mousserande vin', null].map((c) => wine(c)) as [ReturnType<typeof wine>, ...ReturnType<typeof wine>[]]
  expect(new Set([red, white, rose, bubbly, none].map((l) => JSON.stringify(l))).size).toBe(5)
  expect(bubbly!.shape).toBe('sparkling')
  for (const c of ['Starkvin', 'Vermouth', 'Vinlåda', '', 'constructor']) expect(wine(c)).toEqual(none)
})

it('ritar öl som öl oavsett stil', () => {
  for (const category of ['Ljus lager', 'Bitter', null]) expect(bottleLook({ kind: 'beer', category, name: 'IPA' }).shape).toBe('beer')
})

it('ger de 18 sorterna i barskåpet rätt färg', () => {
  const want: Record<string, string | null> = {
    Bourbonwhisky: AMBER, Absint: GREEN, Cachaça: PALE, Gin: PALE, 'Mörk rom': AMBER, 'Lagrad rom': AMBER, Mezcal: PALE, 'Old Tom-gin': PALE, 'Vit rom': PALE,
    Vaniljvodka: PALE, Vodka: PALE, Apelsincuraçao: PALE, Aperol: RED, Campari: RED, Kaffelikör: COFFEE, Hallonlikör: RASPBERRY, 'Triple sec': PALE, 'Angostura bitters': BROWN,
  }
  const rows = readFileSync('seed/barskap.tsv', 'utf8').trim().split(/\r?\n/).slice(1).map((l) => l.split('\t'))
  expect(rows).toHaveLength(18)
  expect(Object.fromEntries(rows.map(([, name, category]) => [name, liquid(category!, name!)]))).toEqual(want)
  expect(new Set([RED, BROWN, COFFEE, RASPBERRY, GREEN, AMBER, PALE, NEUTRAL]).size).toBe(8)
})

it('går inte på ord inuti ord', () => {
  expect(liquid('Likör', 'Ginger Original')).toBe(NEUTRAL)
  expect(liquid('Gin & Genever', 'Hernö')).toBe(PALE)
  // Systembolagets kategori för all rom, också vit.
  expect(liquid('Rom & Lagrad sockerrörssprit', 'Tinnerbäcken')).toBe(NEUTRAL)
  expect(liquid('Rom & Lagrad sockerrörssprit', 'Vit rom')).toBe(PALE)
})

it('läser sorten ur kategorin när kind saknas', () => {
  const shape = (category: string | null) => bottleLook({ category, name: 'Gin' }).shape
  expect(['Ljus lager', 'Annan öl', 'Ale', 'Stout & Porter'].map(shape)).toEqual(['beer', 'beer', 'beer', 'beer'])
  expect(['Gin & Genever', 'Likör', 'Akvavit & Kryddat brännvin', 'Rom & Lagrad sockerrörssprit'].map(shape)).toEqual(['spirit', 'spirit', 'spirit', 'spirit'])
  expect(['Rött vin', 'Vinlåda', null].map(shape)).toEqual(['wine', 'wine', 'wine'])
})

it('ritar samma flaska i träfflistan som efter valet', () => {
  // Systembolagets Campari och alkoholfria öl sparas som vin: allt utanför nivåerna Sprit och Öl blir det.
  for (const [category, name] of [['Aperitifer', 'Campari Bitter'], ['Aperitifer', 'Lillet Blanc'], ['Öl', 'Guinness Alcohol free'], ['Drinkar & Cocktails', 'Limoncello Spritz'], ['Vermouth', 'Noilly Prat'], ['Rött vin', 'Barolo']] as const)
    expect(bottleLook({ kind: 'wine', category, name })).toEqual(bottleLook({ category, name }))
  expect(bottleLook({ kind: 'wine', category: 'Aperitifer', name: 'Campari Bitter' }).liquid).toBe(RED)
  expect(bottleLook({ kind: 'spirit', category: 'Drinkar & Cocktails', name: 'Camparisoda' })).toEqual(bottleLook({ category: 'Drinkar & Cocktails', name: 'Camparisoda' }))
  expect(bottleLook({ kind: 'wine', category: 'Aperitifer', name: 'Lillet Blanc' }).liquid).toBe(NEUTRAL)
  expect(bottleLook({ kind: 'wine', category: 'Öl', name: 'Guinness Alcohol free' }).shape).toBe('beer')
})

it('sätter namnets första bokstav eller siffra på etiketten', () => {
  expect(['"östra"', ' åhus', '🍷 vin', '1689 Gin', '', '’–'].map(labelLetter)).toEqual(['Ö', 'Å', 'V', '1', '', ''])
})
