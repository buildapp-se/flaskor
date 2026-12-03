import { describe, expect, it } from 'vitest'
import { ruleOfThumb, windowState } from './window.ts'

const today = new Date('2026-09-05')

describe('windowState (beslut 12)', () => {
  it('saknat fält ger unknown', () => {
    expect(windowState(null, 2030, today)).toBe('unknown')
    expect(windowState(2020, null, today)).toBe('unknown')
  })
  it('före fönstret ger wait', () => expect(windowState(2027, 2035, today)).toBe('wait'))
  it('inne i fönstret ger drink', () => expect(windowState(2025, 2032, today)).toBe('drink'))
  it('sista tolv månaderna ger soon', () => {
    expect(windowState(2022, 2026, today)).toBe('soon')
    expect(windowState(2022, 2026, new Date('2026-01-01'))).toBe('soon')
    expect(windowState(2022, 2026, new Date('2025-12-31'))).toBe('drink')
  })
  it('efter 31 december drink_to ger past', () => {
    expect(windowState(2019, 2024, today)).toBe('past')
    expect(windowState(2019, 2025, new Date('2026-01-01'))).toBe('past')
    expect(windowState(2019, 2025, new Date('2025-12-31'))).toBe('soon')
  })
  it('första dagen i fönstret är drink', () => expect(windowState(2026, 2030, new Date('2026-01-01'))).toBe('drink'))
})

describe('ruleOfThumb (beslut 13)', () => {
  it('rött vin i tre prisband', () => {
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 149)).toEqual({ drink_from: 2020, drink_to: 2023 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 150)).toEqual({ drink_from: 2021, drink_to: 2026 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 300)).toEqual({ drink_from: 2021, drink_to: 2026 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 301)).toEqual({ drink_from: 2022, drink_to: 2030 })
  })
  it('vitt, rosé, mousserande', () => {
    expect(ruleOfThumb('wine', 'Vitt vin', 2023, 164)).toEqual({ drink_from: 2023, drink_to: 2027 })
    expect(ruleOfThumb('wine', 'Rosévin', 2024, 500)).toEqual({ drink_from: 2024, drink_to: 2027 })
    expect(ruleOfThumb('wine', 'Mousserande vin', 2015, 800)).toEqual({ drink_from: 2016, drink_to: 2023 })
  })
  it('vitt vin även i lågt och högt prisband', () => {
    expect(ruleOfThumb('wine', 'Vitt vin', 2023, 100)).toEqual({ drink_from: 2023, drink_to: 2025 })
    expect(ruleOfThumb('wine', 'Vitt vin', 2023, 400)).toEqual({ drink_from: 2024, drink_to: 2031 })
  })
  it('rosévin även i lågt och medelhögt prisband', () => {
    expect(ruleOfThumb('wine', 'Rosévin', 2024, 100)).toEqual({ drink_from: 2024, drink_to: 2026 })
    expect(ruleOfThumb('wine', 'Rosévin', 2024, 200)).toEqual({ drink_from: 2024, drink_to: 2026 })
  })
  it('mousserande vin även i lågt och medelhögt prisband', () => {
    expect(ruleOfThumb('wine', 'Mousserande vin', 2015, 100)).toEqual({ drink_from: 2015, drink_to: 2017 })
    expect(ruleOfThumb('wine', 'Mousserande vin', 2015, 200)).toEqual({ drink_from: 2015, drink_to: 2019 })
  })
  it('starkvin och söta viner även under andra nivå 2-namn', () => {
    expect(ruleOfThumb('wine', 'Starkvin, söta viner', 2000, 100)).toEqual({ drink_from: 2000, drink_to: 2010 })
    expect(ruleOfThumb('wine', 'Starkvin', 2000, 200)).toEqual({ drink_from: 2000, drink_to: 2015 })
    expect(ruleOfThumb('wine', 'Dessertvin', 2000, 400)).toEqual({ drink_from: 2000, drink_to: 2025 })
  })
  it('sprit, saknad årgång, saknat pris och okänd kategori ger null', () => {
    expect(ruleOfThumb('spirit', 'Vodka', 2020, 200)).toBeNull()
    expect(ruleOfThumb('wine', 'Rött vin', null, 200)).toBeNull()
    expect(ruleOfThumb('wine', 'Rött vin', 2020, null)).toBeNull()
    expect(ruleOfThumb('wine', 'Sake', 2020, 200)).toBeNull()
    expect(ruleOfThumb('wine', null, 2020, 200)).toBeNull()
  })
  it('sprit ger null även för en kategori som finns i tumregeln', () => {
    expect(ruleOfThumb('spirit', 'Rött vin', 2020, 200)).toBeNull()
    expect(ruleOfThumb('spirit', 'Starkvin', 2000, 100)).toBeNull()
  })
})

describe('tumregelns undantag på druva och region (2026-12-03)', () => {
  it('Barolo och Beaujolais i samma prisband får olika fönster', () => {
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 250, 'Nebbiolo, Barolo, Piemonte')).toEqual({ drink_from: 2023, drink_to: 2031 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 250, 'Gamay, Beaujolais')).toEqual({ drink_from: 2021, drink_to: 2024 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 250, 'Merlot, Chile')).toEqual({ drink_from: 2021, drink_to: 2026 })
  })
  it('förlängning bara från 150 kr, förkortning alltid, slutet aldrig före starten', () => {
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 99, 'Bordeaux')).toEqual({ drink_from: 2020, drink_to: 2023 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 150, 'Bordeaux')).toEqual({ drink_from: 2022, drink_to: 2030 })
    expect(ruleOfThumb('wine', 'Vitt vin', 2023, 99, 'Sauvignon Blanc')).toEqual({ drink_from: 2023, drink_to: 2024 })
    expect(ruleOfThumb('wine', 'Rosévin', 2024, 99, 'Gamay')).toEqual({ drink_from: 2024, drink_to: 2024 })
  })
  it('första träffen gäller, diakriter och versaler spelar ingen roll, utan ursprung som förut', () => {
    expect(ruleOfThumb('wine', 'Vitt vin', 2020, 200, 'RIESLING, Mosel')).toEqual({ drink_from: 2020, drink_to: 2027 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 400, 'Syrah, Côte-Rôtie')).toEqual({ drink_from: 2023, drink_to: 2034 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 400, 'Tempranillo, Rioja')).toEqual({ drink_from: 2022, drink_to: 2032 })
    expect(ruleOfThumb('wine', 'Mousserande vin', 2015, 500, 'Chardonnay, Champagne')).toEqual({ drink_from: 2016, drink_to: 2026 })
    expect(ruleOfThumb('wine', 'Mousserande vin', 2022, 120, 'Glera, Prosecco')).toEqual({ drink_from: 2022, drink_to: 2023 })
    expect(ruleOfThumb('wine', 'Rött vin', 2020, 250, null)).toEqual({ drink_from: 2021, drink_to: 2026 })
    expect(ruleOfThumb('spirit', 'Rött vin', 2020, 250, 'Barolo')).toBeNull()
  })
})
