import { describe, expect, it, vi } from 'vitest'
import { kr, pct, temp, volume, yearRange, dateShort, articleNo, availabilityText, decimalText, isDecimal, isYear, parseDecimal } from './format.ts'
import { S } from './strings.ts'

// Hårt mellanslag (U+00A0) i belopp och enheter, så de aldrig radbryts.
const N = '\u00a0'

describe('format', () => {
  it('belopp med mellanslag som tusentalsavgränsare', () => {
    expect(kr(1125)).toBe(`1${N}125${N}kr`)
    expect(kr(499)).toBe(`499${N}kr`)
    expect(kr(12500)).toBe(`12${N}500${N}kr`)
    expect(kr(1234567)).toBe(`1${N}234${N}567${N}kr`)
    expect(kr(-1125)).toBe(`-1${N}125${N}kr`)
    expect(kr(0)).toBe(`0${N}kr`)
  })
  it('procent med decimalkomma', () => {
    expect(pct(12.5)).toBe(`12,5${N}%`)
    expect(pct(13)).toBe(`13${N}%`)
  })
  it('årsintervall', () => {
    expect(yearRange(2025, 2032)).toBe('2025–2032')
    expect(yearRange(null, 2032)).toBeNull()
    expect(yearRange(2025, null)).toBeNull()
  })
  it('temperatur och volym', () => {
    expect(temp('16-18')).toBe(`16–18${N}°C`)
    expect(temp('10')).toBe(`10${N}°C`)
    expect(volume(750)).toBe(`75${N}cl`)
    expect(volume(375)).toBe(`37,5${N}cl`)
  })
  it('datum i kort svenskt format', () => {
    expect(dateShort('2026-09-05T12:00:00Z')).toBe('5 sep 2026')
  })
  // D1:s datetime('now') är UTC utan Z: 23.30 på nyårsafton i UTC är 00.30 på nyårsdagen i Stockholm.
  it('D1:s tidsstämpel läses som UTC, ett rent datum flyttas inte', () => {
    vi.stubEnv('TZ', 'Europe/Stockholm')
    expect(dateShort('2026-12-31 23:30:00')).toBe('1 jan 2027')
    expect(dateShort('2026-07-01 22:30:00')).toBe('2 juli 2026')
    expect(dateShort('2026-12-31')).toBe('31 dec 2026')
    vi.unstubAllEnvs()
  })
  it('artikelnummer format', () => {
    expect(articleNo('7562401')).toBe(`75624${N}01`)
    expect(articleNo('12345')).toBe(`123${N}45`)
    expect(articleNo('1234')).toBe('1234')
  })

  it('tillgänglighet som "sortiment · status"', () => {
    expect(availabilityText({ availability: 'in_stock', sb_assortment: 'FS' })).toBe('Fast sortiment · Finns hos Systembolaget')
    expect(availabilityText({ availability: 'in_stock', sb_assortment: 'BS' })).toBe('Ordervara · Går att beställa')
    expect(availabilityText({ availability: 'supplier_out', sb_assortment: 'BS' })).toBe('Ordervara · Slut hos leverantören')
    expect(availabilityText({ availability: 'sold_out', sb_assortment: null })).toBe('Slutsåld')
    // Utgått står ensamt: sortimentet är inte längre sant.
    expect(availabilityText({ availability: 'discontinued', sb_assortment: 'FS' })).toBe('Utgått ur sortimentet')
  })
})

describe('parseDecimal', () => {
  it('läser tal som de skrivs på svenska', () => {
    expect(parseDecimal('1 299')).toBe(1299)
    expect(parseDecimal(`1${N}299`)).toBe(1299)
    expect(parseDecimal('129,90')).toBe(129.9)
    expect(parseDecimal('129.9')).toBe(129.9)
    expect(parseDecimal(' 149 kr ')).toBe(149)
    expect(parseDecimal('13,5 %')).toBe(13.5)
  })
  it('tomt är inget värde, felskrivning kastar i stället för NaN', () => {
    expect(parseDecimal('  ')).toBeNull()
    expect(() => parseDecimal('abc')).toThrow()
    expect(() => parseDecimal('1,2,3')).toThrow()
    // Inget sifferfält i formulären kan vara negativt: -50 kr blev en negativ summa i Barskåpet (2026-11-24).
    expect(() => parseDecimal('-50')).toThrow()
    expect(parseDecimal('0')).toBe(0)
    expect(isDecimal('')).toBe(true)
    expect(isDecimal('12x')).toBe(false)
  })
  it('decimalText skriver tillbaka med decimalkomma', () => {
    expect(decimalText(13.5)).toBe('13,5')
    expect(decimalText(null)).toBe('')
    expect(parseDecimal(decimalText(129.9))).toBe(129.9)
  })
})

describe('karaffering', () => {
  it('halva timmar med decimalkomma', () => {
    expect(S.detail.decantHours(1.5)).toBe('1,5 timmar')
    expect(S.detail.decantHours(1)).toBe('1 timme')
  })
})

describe('Vivino-röster', () => {
  it('tusentalsavgränsare i antalet röster', () => {
    expect(S.detail.vivinoRated('4,2', 1200)).toBe('★ 4,2 på Vivino (1 200 röster)')
    expect(S.rating.votes(12500)).toBe('Vivino, 12 500 röster')
  })
})

it('ett år är ett helt tal med fyra siffror', () => {
  expect([2019, 1000, 9999].every(isYear)).toBe(true)
  expect([20, 203, 20190, 2019.5, 0].some(isYear)).toBe(false)
})
