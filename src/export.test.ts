import { afterEach, describe, expect, it, vi } from 'vitest'
import { blankDrink } from './local.ts'
import { exportName, toCsv, download, toJson, parseExport } from './export.ts'

describe('CSV för svensk Excel', () => {
  it('semikolon, decimalkomma, citat där det behövs, BOM först', () => {
    const d = { ...blankDrink('wine'), name: 'Château "Le" Pin; Pomerol', owned: true, count: 2, alcohol: 13.5, price_paid: 1299.5, note: 'rad ett\nrad två' }
    const csv = toCsv([d])
    expect(csv.startsWith('﻿Typ;Namn;')).toBe(true)
    const row = csv.split('\r\n')[1]!
    expect(row).toContain('Vin;"Château ""Le"" Pin; Pomerol";')
    expect(row).toContain(';ja;2;;1299,5;')
    expect(row).toContain(';13,5;')
    expect(row).toContain('"rad ett\nrad två"')
  })
  // OWASP 2026-09-16, låg: en cell som börjar med formeltecken blir text i Excel, minustal är fortfarande tal.
  it('formeltecken först i text får en apostrof, tal lämnas', () => {
    const csv = toCsv([{ ...blankDrink('wine'), name: '=HYPERLINK("https://evil.example")', producer: '+Plus', price_paid: -5 }])
    const row = csv.split('\r\n')[1]!
    expect(row).toContain(`;"'=HYPERLINK(""https://evil.example"")";'+Plus;`)
    expect(row).toContain(';-5;')
  })
  it('sätter inte apostrof om formeltecknet är inuti texten', () => {
    const csv = toCsv([{ ...blankDrink('wine'), name: 'Château+Pin' }])
    const row = csv.split('\r\n')[1]!
    expect(row).toContain(';Château+Pin;')
    expect(row).not.toContain(";'Château+Pin;")
  })
  it('tomma fält är tomma, inte "null"', () => {
    expect(toCsv([blankDrink('beer')])).not.toContain('null')
  })
  it('tomma fält blir helt tomma i CSV:n', () => {
    const csv = toCsv([blankDrink('beer')])
    expect(csv).toContain(';;')
    expect(csv).not.toContain('Stryker')
  })
  it('filnamnet bär lokalt datum', () => {
    expect(exportName('csv', new Date(2026, 8, 5, 23, 30))).toBe('flaskor-2026-09-05.csv')
  })
  it('innehåller alla förväntade kolumner i headern', () => {
    const csv = toCsv([])
    const header = csv.split('\r\n')[0]!
    expect(header).toBe('﻿Typ;Namn;Producent;Årgång;Land;Region;Kategori;Druvor;Hemma;Antal;Öppnad;Inköpspris;Dagspris;Volym (ml);Alkohol (%);Drick från;Drick till;Servering;Karaffering (h);Mat;Kommentar;Eget betyg;Vivino-betyg;Senast drucken;Antal avsmakningar;Källa;Artikelnummer;Länk')
  })
  // Nattpass 6, 2026-12-09: CSV:n tappade den öppnade flaskan i Barskåpet och det egna betyget när Vivino också hade ett.
  it('tar med öppnad nivå och båda betygen', () => {
    const csv = toCsv([{ ...blankDrink('spirit'), owned: true, count: 1, open_level: 2, rating: 5, vivino_rating: 3.8 }])
    const row = csv.split('\r\n')[1]!
    expect(row).toContain(';ja;1;Halv;')
    expect(row).toContain(';5;3,8;')
  })
  it('översätter dryckestyp', () => {
    expect(toCsv([blankDrink('wine')])).toContain('\r\nVin;')
    expect(toCsv([blankDrink('spirit')])).toContain('\r\nSprit;')
    expect(toCsv([blankDrink('beer')])).toContain('\r\nÖl;')
  })
  it('exporterar fält för producent, årgång, ursprung och druvor', () => {
    const d = { 
      ...blankDrink('wine'),
      producer: 'Producenten',
      vintage: 2020,
      country: 'Sverige',
      region: 'Skåne',
      category: 'Rött',
      grapes: 'Pinot Noir'
    }
    const csv = toCsv([d])
    const row = csv.split('\r\n')[1]!
    expect(row).toContain(';Producenten;2020;Sverige;Skåne;Rött;Pinot Noir;')
  })
  it('exporterar dagspris, volym, drickfönster, servering, karaffering, mat och senast drucken', () => {
    const d = {
      ...blankDrink('wine'),
      price_current: 349.5,
      volume_ml: 750,
      drink_from: 2024,
      drink_to: 2032,
      serve_temp: '16-18°C',
      decant_hours: 2.5,
      food: 'Lammracks',
      last_drunk_on: '2026-05-15',
    }
    const csv = toCsv([d])
    const row = csv.split('\r\n')[1]!
    const fields = row.split(';')
    expect(fields[12]).toBe('349,5')
    expect(fields[13]).toBe('750')
    expect(fields[15]).toBe('2024')
    expect(fields[16]).toBe('2032')
    expect(fields[17]).toBe('16-18°C')
    expect(fields[18]).toBe('2,5')
    expect(fields[19]).toBe('Lammracks')
    expect(fields[23]).toBe('2026-05-15')
  })
  it('exporterar antal avsmakningar, källa, artikelnummer och länk', () => {
    const d = {
      ...blankDrink('wine'),
      tasting_count: 3,
      source_kind: 'systembolaget' as const,
      source_id: '71234',
      source_url: 'https://www.systembolaget.se/produkt/vin/71234/',
    }
    const csv = toCsv([d])
    const row = csv.split('\r\n')[1]!
    const fields = row.split(';')
    expect(fields[24]).toBe('3')
    expect(fields[25]).toBe('Systembolaget')
    expect(fields[26]).toBe('71234')
    expect(fields[27]).toBe('https://www.systembolaget.se/produkt/vin/71234/')
  })
  it('skriver eget betyg och Vivino-betyg i var sin kolumn', () => {
    const fields = (d: Partial<ReturnType<typeof blankDrink>>) => toCsv([{ ...blankDrink('wine'), ...d }]).split('\r\n')[1]!.split(';').slice(21, 23)
    expect(fields({ vivino_rating: 4.5, rating: null })).toEqual(['', '4,5'])
    expect(fields({ vivino_rating: null, rating: 3 })).toEqual(['3', ''])
    expect(fields({ vivino_rating: 4.5, rating: 3 })).toEqual(['3', '4,5'])
  })
  it('översätter falskt till nej', () => {
    expect(toCsv([{ ...blankDrink('wine'), owned: false }])).toContain(';nej;')
  })
  it('avslutas med en nyrad', () => {
    const csv = toCsv([])
    expect(csv.endsWith('\r\n')).toBe(true)
  })
})

describe('JSON-export', () => {
  it('formaterar JSON snyggt', () => {
    const data = { app: 'flaskor' } as any
    expect(toJson(data)).toBe('{\n  "app": "flaskor"\n}')
  })
})

describe('Nedladdning', () => {
  // stubGlobal återställs efter testet, en rak tilldelning av URL och document läcker till nästa test.
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('skapar en länk och klickar på den', async () => {
    const revokeMock = vi.fn()
    const clickMock = vi.fn()
    const aMock = { click: clickMock, download: '', href: '' }
    const createElement = vi.fn(() => aMock)

    let blobPromise!: Promise<string>
    let blobType = ''

    vi.stubGlobal('URL', {
      createObjectURL: vi.fn((blob: Blob) => {
        blobPromise = blob.text()
        blobType = blob.type
        return 'blob:test'
      }),
      revokeObjectURL: revokeMock,
    })
    vi.stubGlobal('document', { createElement })

    vi.useFakeTimers()

    download('test.txt', 'hello', 'text/plain')
    
    const blobText = await blobPromise

    expect(blobText).toBe('hello')
    expect(blobType).toBe('text/plain')
    expect(createElement).toHaveBeenCalledWith('a')
    expect(aMock.download).toBe('test.txt')
    expect(aMock.href).toBe('blob:test')
    expect(clickMock).toHaveBeenCalled()

    vi.runAllTimers()
    expect(revokeMock).toHaveBeenCalledWith('blob:test')
  })
})

describe('parseExport: exportfilen tillbaka till rader', () => {
  const file = (drinks: unknown[], tastings: unknown[] = []) => JSON.stringify({ app: 'flaskor', exported_at: '2026-10-06T20:00:00Z', household: null, drinks, tastings })
  const wine = { ...blankDrink('wine'), id: 7, household_id: 3, name: 'Barolo', owned: true, count: 2, created_at: '2026-01-01 10:00:00', updated_at: '2026-01-01 10:00:00', last_drunk_on: '2026-09-01', last_rating: 4, tasting_count: 1 }

  it('en export går runt: fälten kvar, serverfälten borta, avsmakningen på rätt rad', () => {
    const other = { ...blankDrink('spirit'), id: 8, name: 'Gin', open_level: 2 as const }
    const items = parseExport(toJson({ app: 'flaskor', exported_at: 'x', household: 'Hemma', drinks: [wine, other], tastings: [{ id: 1, drink_id: 7, drunk_on: '2026-09-01', rating: 4, note: 'gott', created_at: 'x' }] }))
    expect(items).toHaveLength(2)
    expect(items[0]).toMatchObject({ name: 'Barolo', kind: 'wine', owned: true, count: 2, tastings: [{ drunk_on: '2026-09-01', rating: 4, note: 'gott' }] })
    expect(items[1]).toMatchObject({ name: 'Gin', owned: false, open_level: 2, tastings: [] })
    for (const key of ['id', 'household_id', 'created_at', 'updated_at', 'last_drunk_on', 'last_rating', 'tasting_count']) expect(items[0]).not.toHaveProperty(key)
    expect(items[0]!.tastings![0]).not.toHaveProperty('id')
  })
  it('nekar det som inte är en Flaskor-export', () => {
    expect(() => parseExport('inte json')).toThrow('not json')
    expect(() => parseExport('null')).toThrow('not a flaskor export')
    expect(() => parseExport(JSON.stringify({ app: 'annat', drinks: [] }))).toThrow('not a flaskor export')
    expect(() => parseExport(JSON.stringify({ app: 'flaskor', drinks: 'x' }))).toThrow('not a flaskor export')
  })
  it('en enda dålig rad fäller hela filen', () => {
    expect(() => parseExport(file([wine, { ...wine, name: '' }]))).toThrow('name is required')
    expect(() => parseExport(file([{ ...wine, kind: 'cider' }]))).toThrow('kind must be one of')
    expect(() => parseExport(file([{ ...wine, count: '2' }]))).toThrow('count must be a number')
    expect(() => parseExport(file([{ ...wine, count: -1 }]))).toThrow('count must not be negative')
    expect(() => parseExport(file([{ ...wine, availability: 'kanske' }]))).toThrow('availability must be one of')
    expect(() => parseExport(file([{ ...wine, source_kind: 'vivino' }]))).toThrow('source_kind must be one of')
    expect(() => parseExport(file([{ ...wine, open_level: 9 }]))).toThrow('open_level')
    expect(() => parseExport(file([wine], [{ drink_id: 7, drunk_on: 'i går' }]))).toThrow('drunk_on')
  })
  // Länkfälten renderas som href: en fil får inte smuggla in javascript: i gästläget, där ingen server kontrollerar.
  it('nekar en länk som inte är http(s)', () => {
    expect(() => parseExport(file([{ ...wine, source_url: 'javascript:alert(1)' }]))).toThrow('source_url must be an http(s) url')
  })
  // Utan kontrollen matchar undefined === undefined, och varje avsmakning utan drink_id hamnar på varje flaska utan id.
  it('avsmakningar hängs bara på ett id som är ett tal, och samma id två gånger nekas', () => {
    const { id: _id, ...noId } = wine
    const items = parseExport(file([noId, { ...noId, name: 'Annan' }, wine], [{ drunk_on: '2026-09-01' }, { drink_id: 7, drunk_on: '2026-09-02' }]))
    expect(items.map((i) => i.tastings!.length)).toEqual([0, 0, 1])
    expect(parseExport(file([{ ...noId, id: '7' }], [{ drink_id: '7', drunk_on: '2026-09-01' }]))[0]!.tastings).toEqual([])
    expect(() => parseExport(file([wine, { ...wine, name: 'Kopia' }], [{ drink_id: 7, drunk_on: '2026-09-01' }]))).toThrow('duplicate id')
  })
  it('okända fält följer inte med', () => {
    expect(parseExport(file([{ ...wine, __proto__x: 1, extra: 'x' }]))[0]).not.toHaveProperty('extra')
  })
  it('kräver att name finns och inte bara består av blanksteg', () => {
    expect(() => parseExport(file([{ kind: 'wine' }]))).toThrow('name is required')
    expect(() => parseExport(file([{ kind: 'wine', name: '   ' }]))).toThrow('name is required')
    expect(() => parseExport(file([{ kind: 'wine', name: null }]))).toThrow('name must not be null')
  })
  it('tillåter att valfria fält som source_kind, availability och count utelämnas', () => {
    const minimal = { kind: 'wine', name: 'Riesling' }
    const items = parseExport(file([minimal]))
    expect(items).toHaveLength(1)
    expect(items[0]).toMatchObject({ name: 'Riesling', kind: 'wine', owned: false, tastings: [] })
    expect(items[0]!.source_kind).toBeUndefined()
    expect(items[0]!.availability).toBeUndefined()
    expect(items[0]!.count).toBeUndefined()
  })
  it('validerar att count är ett heltal och inte null', () => {
    expect(() => parseExport(file([{ ...wine, count: 1.5 }]))).toThrow('count must be a whole number')
    expect(() => parseExport(file([{ ...wine, count: null }]))).toThrow('count must not be null')
  })
  it('kopplar inte avsmakningar till flaskor utan numeriskt id, även om avsmakningen saknar drink_id', () => {
    const { id: _id, ...noId } = wine
    const items = parseExport(file([noId], [{ drink_id: null, drunk_on: '2026-09-01' }]))
    expect(items[0]!.tastings).toEqual([])
  })
  it('ignorerar avsmakningar som är null, odefinierade eller inte objekt', () => {
    const items = parseExport(file([wine], [
      null,
      undefined,
      42,
      'inte ett objekt',
      false,
      { drink_id: 7, drunk_on: '2026-09-01' },
      { drink_id: 999, drunk_on: '2026-09-02' },
    ]))
    expect(items[0]!.tastings).toEqual([{ drunk_on: '2026-09-01', rating: null, note: null }])
  })
  it('godkänner alla giltiga dryckestyper inklusive öl', () => {
    for (const kind of ['wine', 'spirit', 'beer'] as const) {
      const items = parseExport(file([{ kind, name: `Test ${kind}` }]))
      expect(items[0]!.kind).toBe(kind)
    }
  })
  it('godkänner alla källor: systembolaget, caviste och manual', () => {
    for (const source_kind of ['systembolaget', 'caviste', 'manual'] as const) {
      const items = parseExport(file([{ ...wine, source_kind }]))
      expect(items[0]!.source_kind).toBe(source_kind)
    }
  })
  it('godkänner alla tillgänglighetsstatusar', () => {
    const statuses = ['in_stock', 'temporarily_out', 'supplier_out', 'sold_out', 'discontinued', 'unknown'] as const
    for (const availability of statuses) {
      const items = parseExport(file([{ ...wine, availability }]))
      expect(items[0]!.availability).toBe(availability)
    }
  })
  it('kopplar avsmakningar till rätt flaska baserat på numeriskt id', () => {
    const d1 = { ...wine, id: 101, name: 'Vin 1' }
    const d2 = { ...wine, id: 102, name: 'Vin 2' }
    const items = parseExport(file([d1, d2], [
      { drink_id: 101, drunk_on: '2026-10-01' },
      { drink_id: 102, drunk_on: '2026-10-02' },
    ]))
    expect(items[0]!.tastings).toHaveLength(1)
    expect(items[0]!.tastings![0]!.drunk_on).toBe('2026-10-01')
    expect(items[1]!.tastings).toHaveLength(1)
    expect(items[1]!.tastings![0]!.drunk_on).toBe('2026-10-02')
  })
})
