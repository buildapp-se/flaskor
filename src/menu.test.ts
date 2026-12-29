import { expect, it } from 'vitest'
import type { Drink } from '../shared/types.ts'
import { blankDrink } from './local.ts'
import { atHome, isHidden, menuEntries, menuSections, toggleHidden, type MenuScope } from './menu.ts'

let id = 0
const drink = (name: string, over: Partial<Drink> = {}): Drink => ({ ...blankDrink('wine'), id: ++id, owned: true, count: 1, name, ...over })
const spirit = (name: string, over: Partial<Drink> = {}) => drink(name, { kind: 'spirit', category: null, ...over })
const list = (rows: Drink[], scope: MenuScope = 'all', dueOnly = false, today = new Date(2026, 5, 1)) => menuEntries(rows, { scope, dueOnly }, today)
const names = (...args: Parameters<typeof list>) => list(...args).map((e) => e.name)

it('bara det som finns hemma, också en öppnad sprit utan oöppnade', () => {
  const rows = [drink('Hemma'), drink('Önskad', { owned: false }), drink('Slut', { count: 0 }), drink('Öl', { kind: 'beer', category: 'Ale' }), spirit('Öppnad', { count: 0, open_level: 1 }), spirit('Tom', { count: 0 })]
  expect(names(rows)).toEqual(['Hemma', 'Öl', 'Öppnad'])
  expect(names(rows, 'cellar')).toEqual(['Hemma', 'Öl'])
  expect(names(rows, 'bar')).toEqual(['Öppnad'])
  expect(rows.filter(atHome)).toHaveLength(3)
})

it('kategorier och länder i ordning, det som saknas sist, barskåpet efter vinerna', () => {
  const rows = [
    spirit('Vodka', { category: 'Vodka' }),
    spirit('Absint', { category: 'Absint' }),
    drink('Okänd', { category: null }),
    drink('Port', { category: 'Starkvin' }),
    drink('Ale', { kind: 'beer', category: 'Ale' }),
    drink('Bubbel', { category: 'Mousserande vin' }),
    drink('Rosé', { category: 'Rosévin' }),
    drink('Vitt', { category: 'Vitt vin' }),
    drink('Rött utan land'),
    drink('Rött ö', { country: 'Österrike' }),
    drink('Rött i', { country: 'Italien' }),
  ]
  const sections = menuSections(list(rows))
  expect(sections.map((s) => s.category)).toEqual(['Rött vin', 'Vitt vin', 'Rosévin', 'Mousserande vin', 'Ale', 'Starkvin', '', null])
  expect(sections[0]!.countries.map((c) => c.country)).toEqual(['Italien', 'Österrike', ''])
  expect(sections.at(-1)!.countries[0]!.entries.map((e) => e.name)).toEqual(['Absint', 'Vodka'])
})

it('inom landet: region, producent, namn och årgång', () => {
  const rows = [drink('B', { region: 'Toscana', vintage: 2020 }), drink('B', { region: 'Toscana', vintage: 2018 }), drink('Å', { region: 'Piemonte', producer: 'Z' }), drink('Ö', { region: 'Piemonte', producer: 'A' }), drink('A')]
  expect(list(rows).map((e) => [e.name, e.vintage])).toEqual([['Ö', null], ['Å', null], ['B', 2018], ['B', 2020], ['A', null]])
})

it('bara redo: fönstret gäller viner, och nyår flyttar gränsen', () => {
  const rows = [drink('Till 2026', { drink_from: 2020, drink_to: 2026 }), drink('Från 2027', { drink_from: 2027, drink_to: 2030 }), drink('Okänt'), drink('Öl', { kind: 'beer', category: 'Ale' }), spirit('Gin')]
  expect(names(rows, 'all', true, new Date(2026, 11, 31, 23, 59))).toEqual(['Till 2026', 'Öl', 'Gin'])
  expect(names(rows, 'all', true, new Date(2027, 0, 1))).toEqual(['Från 2027', 'Öl', 'Gin'])
  expect(names(rows)).toHaveLength(5)
})

it('samma vin står en gång, men inte en annan årgång eller storlek', () => {
  const rows = [drink('Barolo', { vintage: 2019 }), drink('barolo ', { vintage: 2019, volume_ml: 750 }), drink('Barolo', { vintage: 2020 }), drink('Barolo', { vintage: 2019, volume_ml: 1500 })]
  const entries = list(rows)
  expect(entries.map((e) => [e.vintage, e.size, e.ids.length])).toEqual([[2019, null, 2], [2019, '150\u00a0cl', 1], [2020, null, 1]])
  const hidden = toggleHidden(entries[0]!, [], rows)
  expect(hidden.sort()).toEqual([rows[0]!.id, rows[1]!.id])
  expect(entries.map((e) => isHidden(e, hidden))).toEqual([true, false, false])
  expect(toggleHidden(entries[0]!, hidden, rows)).toEqual([])
})

it('ett av två lika viner redo räcker, och döljs ändå tillsammans', () => {
  const rows = [drink('Tvilling'), drink('Tvilling', { drink_from: 2020, drink_to: 2030 })]
  expect(list(rows, 'all', true).map((e) => e.ids)).toEqual([rows.map((d) => d.id)])
})

it('id som inte finns längre döljer inget och städas bort', () => {
  const rows = [drink('Kvar')]
  const [entry] = list(rows)
  expect(isHidden(entry!, [99999])).toBe(false)
  expect(toggleHidden(entry!, [99999], rows)).toEqual([rows[0]!.id])
})

it('raden under namnet: bara det som finns och inte redan står i namnet', () => {
  const old = { ...drink('Barolo Bussia', { producer: 'Poderi Colla', region: 'Barolo', grapes: 'Nebbiolo' }), vintage: undefined, volume_ml: undefined, country: undefined } as unknown as Drink
  expect(list([old])[0]).toMatchObject({ detail: 'Poderi Colla, Nebbiolo', vintage: null, size: null, country: '' })
  expect(list([spirit('Gin', { category: 'Gin' }), spirit('Kaffelikör', { category: 'Likör' }), spirit('Talisker 10', { category: 'Whisky', volume_ml: 700 })]).map((e) => [e.name, e.detail, e.size])).toEqual([
    ['Gin', '', null],
    ['Kaffelikör', '', null],
    ['Talisker 10', 'Whisky', null],
  ])
})

it('årgången skrivs inte två gånger när den redan står i namnet', () => {
  const rows = [drink('Barolo 2016', { vintage: 2016 }), drink('Barolo 2016'), drink('1865 Carmenère', { vintage: 2021 })]
  expect(list(rows).map((e) => [e.name, e.vintage, e.ids.length])).toEqual([['1865 Carmenère', 2021, 1], ['Barolo 2016', null, 2]])
})

it('en kategori som heter __proto__ är en vanlig rubrik', () => {
  expect(menuSections(list([drink('Udda', { category: '__proto__', country: 'constructor' })]))).toMatchObject([{ category: '__proto__', countries: [{ country: 'constructor' }] }])
})
