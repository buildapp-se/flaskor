import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { IMPORT_ROW_TASTINGS_MAX, IMPORT_WEIGHT_MAX, importWeight, type ImportItem } from '../shared/types.ts'
import { api } from './api.ts'
import { parseExport, toJson } from './export.ts'
import { FatalError, TransientError } from '../shared/errors.ts'
import { IMPORT_BYTES_MAX, blankDrink, chunkImport, localBackend, clearLocal, importItems, restorable, localCount, localExport, localSaves, uploadLocal, ImportAbortedError, ImportTooLargeError } from './local.ts'
import { currentSession, endSession, SessionEndedError } from './session.ts'

const { id: _i, household_id: _h, created_at: _c, updated_at: _u, last_drunk_on: _l, last_rating: _r, tasting_count: _t, ...base } = blankDrink('wine')
const item = (name: string, tastings = 0): ImportItem => ({ ...base, name, tastings: Array.from({ length: tastings }, () => ({ drunk_on: '2026-09-01', rating: null, note: null })) })
const weight = importWeight

describe('uppladdningen i bitar (gäst till konto)', () => {
  it('ingen bit väger mer än servern tar emot, och ingen rad tappas eller byter plats', () => {
    const items = Array.from({ length: 100 }, (_, i) => item(`vin ${i}`, i % 7))
    const chunks = chunkImport(items)
    expect(chunks.every((c) => weight(c) <= IMPORT_WEIGHT_MAX)).toBe(true)
    expect(chunks.flat().map((i) => i.name)).toEqual(items.map((i) => i.name))
  })
  // BACKLOG §Gästläge och export P3: gästuppladdningen kapade tyst en logg till 39 avsmakningar.
  it('en rad med 400 avsmakningar skickas hel', () => {
    const chunks = chunkImport([item('a'), item('loggad', 400), item('b')])
    expect(chunks.flat().map((i) => [i.name, i.tastings?.length])).toEqual([['a', 0], ['loggad', 400], ['b', 0]])
    expect(chunks.every((c) => weight(c) <= IMPORT_WEIGHT_MAX)).toBe(true)
  })
  it('en logg som inte ryms i ett anrop kapas till det som ryms, på antal och på byte', () => {
    const many = chunkImport([item('loggad', IMPORT_ROW_TASTINGS_MAX + 50)])[0]![0]!
    expect(many.tastings).toHaveLength(IMPORT_ROW_TASTINGS_MAX)
    const wordy = { ...item('pratig'), tastings: Array.from({ length: 300 }, () => ({ drunk_on: '2026-09-01', rating: null, note: 'å'.repeat(400) })) }
    const cut = chunkImport([wordy])[0]![0]!
    expect(cut.tastings!.length).toBeGreaterThan(50)
    expect(cut.tastings!.length).toBeLessThan(300)
    expect(new TextEncoder().encode(JSON.stringify({ drinks: [cut] })).length).toBeLessThanOrEqual(65_536)
  })
  // Workern nekar en kropp över 65 536 byte (BODY_MAX): vikten räcker inte när raderna bär lång text.
  it('ingen bit blir större än servern läser, också med långa anteckningar och å, ä, ö', () => {
    const items = Array.from({ length: 60 }, (_, i) => ({ ...item(`vin ${i}`, i % 3), note: 'å'.repeat(1500), taste: 'x'.repeat(2000) }))
    const chunks = chunkImport(items)
    const body = (c: ImportItem[]) => new TextEncoder().encode(JSON.stringify({ drinks: c })).length
    expect(Math.max(...chunks.map(body))).toBeLessThanOrEqual(65_536)
    expect(chunks.length).toBeGreaterThan(Math.ceil(weight(items) / IMPORT_WEIGHT_MAX))
    expect(chunks.every((c) => weight(c) <= IMPORT_WEIGHT_MAX)).toBe(true)
    expect(chunks.flat().map((i) => i.name)).toEqual(items.map((i) => i.name))
  })
  it('tom lista ger inga anrop', () => {
    expect(chunkImport([])).toEqual([])
  })
})

describe('localBackend', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    globalThis.localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
      clear: () => store.clear(),
      length: 0,
      key: () => null
    } as any
    clearLocal()
  })

  // Scenariojakt 2026-11-25: Ångra efter massborttagning gav tillbaka raderna utan loggen.
  it('restorable plus importItems ger tillbaka raden med loggen', async () => {
    const row = await localBackend.createDrink({ ...base, name: 'Barolo', note: 'köp mer' })
    await localBackend.addTasting(row.id, { drunk_on: '2026-11-01', rating: 4, note: 'fint' })
    await localBackend.addTasting(row.id, { drunk_on: '2026-11-15', rating: 5, note: null })
    const [listed] = await localBackend.listDrinks()
    const items = await restorable([listed!], localBackend)
    await localBackend.deleteDrink(row.id)
    await importItems(items, true)
    const [back] = await localBackend.listDrinks()
    expect(back).toMatchObject({ name: 'Barolo', note: 'köp mer', tasting_count: 2, last_drunk_on: '2026-11-15', last_rating: 5 })
  })

  it('restorable behåller en lång logg mot kontot, kapar bara det ett importanrop inte rymmer, och frågar inte rader utan logg', async () => {
    const log = (n: number) => Array.from({ length: n }, (_, i) => ({ id: i, drink_id: 7, drunk_on: '2026-01-01', rating: null, note: null, created_at: '' }))
    const listTastings = vi.fn(async () => log(50))
    const rows = [{ ...blankDrink('wine'), id: 7, name: 'A', tasting_count: 50 }, { ...blankDrink('wine'), id: 8, name: 'B' }]
    const [a, b] = await restorable(rows, { ...localBackend, listTastings })
    expect(a!.tastings).toHaveLength(50)
    const [huge] = await restorable([rows[0]!], { ...localBackend, listTastings: async () => log(IMPORT_ROW_TASTINGS_MAX + 5) })
    expect(huge!.tastings).toHaveLength(IMPORT_ROW_TASTINGS_MAX)
    expect(b!.tastings).toEqual([])
    expect(listTastings).toHaveBeenCalledTimes(1)
  })

  it('kan skapa och spara en dryck med rätt tidsformat', async () => {
    const drink = await localBackend.createDrink({ kind: 'wine' } as any)
    expect(drink.kind).toBe('wine')
    expect(drink.id).toBe(1)
    expect(drink.created_at).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
    
    const list = await localBackend.listDrinks()
    expect(list).toHaveLength(1)
    expect(list[0]!.id).toBe(1)
  })

  it('hanterar tom data (falsy raw) och trasig JSON i localStorage', async () => {
    localStorage.setItem('flaskor.local', '{ trasig json')
    let list = await localBackend.listDrinks()
    expect(list).toEqual([])
    
    localStorage.removeItem('flaskor.local')
    list = await localBackend.listDrinks()
    expect(list).toEqual([])
  })

  it('räknar ut antal och senaste avsmakning (inkluderar ej andras)', async () => {
    const d1 = await localBackend.createDrink({ kind: 'wine' } as any)
    const d2 = await localBackend.createDrink({ kind: 'beer' } as any)

    await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 3, note: null })
    await localBackend.addTasting(d1.id, { drunk_on: '2026-09-10', rating: 4, note: null })
    await localBackend.addTasting(d1.id, { drunk_on: '2026-08-15', rating: 2, note: null })

    const list = await localBackend.listDrinks()
    
    const read1 = list.find(d => d.id === d1.id)!
    expect(read1.tasting_count).toBe(3)
    expect(read1.last_drunk_on).toBe('2026-09-10')
    expect(read1.last_rating).toBe(4)

    const read2 = list.find(d => d.id === d2.id)!
    expect(read2.tasting_count).toBe(0)
    expect(read2.last_drunk_on).toBeNull()
    expect(read2.last_rating).toBeNull()
  })

  it('kastar fel vid uppdatering av obefintlig dryck', async () => {
    await expect(localBackend.patchDrink(999, {} as any)).rejects.toThrow('drink 999 not found')
  })

  it('uppdaterar rätt dryck i lagringen och lämnar andra orörda', async () => {
    const d1 = await localBackend.createDrink({ ...base, name: 'Barolo' })
    const d2 = await localBackend.createDrink({ ...base, name: 'Rioja' })
    await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 4, note: null })

    const patched = await localBackend.patchDrink(d1.id, { name: 'Barolo Riserva', count: 3 })
    expect(patched.name).toBe('Barolo Riserva')
    expect(patched.count).toBe(3)
    expect(patched.tasting_count).toBe(1)

    const list = await localBackend.listDrinks()
    expect(list.map((d) => [d.id, d.name, d.count, d.tasting_count])).toEqual([
      [d1.id, 'Barolo Riserva', 3, 1],
      [d2.id, 'Rioja', 0, 0],
    ])
  })

  it('tar bort dryck och dess avsmakningar utan att röra andra, och kastar fel om den saknas', async () => {
    const d1 = await localBackend.createDrink({ ...base, name: 'Barolo' })
    const d2 = await localBackend.createDrink({ ...base, name: 'Rioja' })
    await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 4, note: null })
    const t2 = await localBackend.addTasting(d2.id, { drunk_on: '2026-09-02', rating: 5, note: null })

    await expect(localBackend.deleteDrink(999)).rejects.toThrow('drink 999 not found')
    await localBackend.deleteDrink(d1.id)

    expect((await localBackend.listDrinks()).map((d) => d.id)).toEqual([d2.id])
    expect(await localBackend.listTastings(d1.id)).toEqual([])
    expect((await localBackend.listTastings(d2.id)).map((t) => t.id)).toEqual([t2.id])
  })

  it('sorterar avsmakningar med nyaste datum först och högsta id först vid lika datum', async () => {
    const d1 = await localBackend.createDrink({ ...base, name: 'Barolo' })
    const t1 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-10', rating: 4, note: 'nyast' })
    const t2 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-05', rating: 3, note: 'mitten 1' })
    const t3 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-05', rating: 5, note: 'mitten 2' })
    const t4 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 2, note: 'äldst' })
    const t5 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-08', rating: 4, note: 'mellan' })

    expect((await localBackend.listTastings(d1.id)).map((t) => t.id)).toEqual([t1.id, t5.id, t3.id, t2.id, t4.id])
  })

  it('tar bort en avsmakning och kastar fel om den saknas eller tillhör en annan dryck', async () => {
    const d1 = await localBackend.createDrink({ ...base, name: 'Barolo' })
    const d2 = await localBackend.createDrink({ ...base, name: 'Rioja' })
    const t1 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 3, note: null })
    const t2 = await localBackend.addTasting(d1.id, { drunk_on: '2026-09-02', rating: 4, note: null })

    await expect(localBackend.deleteTasting(d1.id, 999)).rejects.toThrow('tasting 999 not found')
    await expect(localBackend.deleteTasting(d2.id, t1.id)).rejects.toThrow(`tasting ${t1.id} not found`)

    await localBackend.deleteTasting(d1.id, t1.id)
    expect((await localBackend.listTastings(d1.id)).map((t) => t.id)).toEqual([t2.id])
  })

  it('räknar nuvarande antal drycker i localCount och totalt sparade i localSaves även efter borttagning', async () => {
    expect(localCount()).toBe(0)
    expect(localSaves()).toBe(0)

    const d1 = await localBackend.createDrink({ ...base, name: 'Barolo' })
    await localBackend.createDrink({ ...base, name: 'Rioja' })
    expect(localCount()).toBe(2)
    expect(localSaves()).toBe(2)

    await localBackend.deleteDrink(d1.id)
    expect(localCount()).toBe(1)
    expect(localSaves()).toBe(2)

    clearLocal()
    expect(localCount()).toBe(0)
    expect(localSaves()).toBe(0)
  })
})

describe('uploadLocal', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('skickar lokala drycker med rätt avsmakningar utan lokala fält och rensar lagringen', async () => {
    const d1 = await localBackend.createDrink({ ...base, name: 'Barolo', owned: true, count: 2 })
    const d2 = await localBackend.createDrink({ ...base, name: 'Rioja', owned: false, count: 0 })
    await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 4, note: 'fylligt' })
    await localBackend.addTasting(d2.id, { drunk_on: '2026-09-05', rating: 3, note: 'fruktigt' })

    const sent: ImportItem[][] = []
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => (sent.push(chunk), chunk.length))

    expect(await uploadLocal()).toBe(2)
    expect(sent).toEqual([
      [
        { ...base, name: 'Barolo', owned: true, count: 2, tastings: [{ drunk_on: '2026-09-01', rating: 4, note: 'fylligt' }] },
        { ...base, name: 'Rioja', owned: false, count: 0, tastings: [{ drunk_on: '2026-09-05', rating: 3, note: 'fruktigt' }] },
      ],
    ])
    expect(localCount()).toBe(0)
    expect(localSaves()).toBe(0)
  })

  it('byts kontot under uppladdningen stannar resten lokalt, och det som kom fram tas bort', async () => {
    for (let i = 0; i < IMPORT_WEIGHT_MAX + 5; i++) await localBackend.createDrink({ ...base, name: `vin ${i}` })
    const spy = vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => (endSession(), chunk.length))
    await expect(uploadLocal()).rejects.toBeInstanceOf(SessionEndedError)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(localExport().drinks.map((d) => d.name)).toEqual(Array.from({ length: 5 }, (_, i) => `vin ${IMPORT_WEIGHT_MAX + i}`))
  })

  // Felinjektion 2026-12-23: svaret kom bort, eller två flikar loggade in samtidigt, och kontot fick alla flaskor två gånger.
  it('samma flaskor skickas om med samma nyckel, andra flaskor med en annan', async () => {
    await localBackend.createDrink({ ...base, name: 'Barolo' })
    const spy = vi.spyOn(api, 'importDrinks').mockRejectedValueOnce(new TransientError('network')).mockResolvedValue(1)
    await expect(uploadLocal()).rejects.toThrow('network')
    await uploadLocal()
    await localBackend.createDrink({ ...base, name: 'Rioja' })
    await uploadLocal()
    const keys = spy.mock.calls.map(([, once]) => once)
    expect(keys[0]).toMatch(/^[0-9a-f]{64}$/)
    expect(keys[1]).toBe(keys[0])
    expect(keys[2]).not.toBe(keys[0])
  })
  it('en flaska som en annan flik sparar under uppladdningen blir kvar', async () => {
    await localBackend.createDrink({ ...base, name: 'Barolo' })
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => (await localBackend.createDrink({ ...base, name: 'Sent sparad' }), chunk.length))
    await uploadLocal()
    expect(localExport().drinks.map((d) => d.name)).toEqual(['Sent sparad'])
  })
  it('antalet är en skillnad från det som syntes, som på servern', async () => {
    const d = await localBackend.createDrink({ ...base, name: 'Barolo', count: 5 })
    await localBackend.patchDrink(d.id, { count: 3 })
    expect((await localBackend.patchDrink(d.id, { count: 4 }, 5)).count).toBe(2)
    expect((await localBackend.patchDrink(d.id, { count: 0 }, 5)).count).toBe(0)
  })

  it('tar bort varje skickad bit direkt så ett nätfel halvvägs bara lämnar kvar osparade drycker och avsmakningar', async () => {
    const d1 = await localBackend.createDrink({ ...base, name: 'vin 0' })
    await localBackend.addTasting(d1.id, { drunk_on: '2026-09-01', rating: 4, note: 'första' })
    for (let i = 1; i < IMPORT_WEIGHT_MAX - 1; i++) {
      await localBackend.createDrink({ ...base, name: `vin ${i}` })
    }
    const last = await localBackend.createDrink({ ...base, name: 'sista' })
    await localBackend.addTasting(last.id, { drunk_on: '2026-09-02', rating: 5, note: 'kvar' })

    const landed: string[] = []
    let failSecond = true
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => {
      if (failSecond && landed.length > 0) throw new TransientError('network')
      landed.push(...chunk.map((i) => i.name))
      return chunk.length
    })

    await expect(uploadLocal()).rejects.toThrow('network')
    expect(localExport().drinks.map((d) => d.name)).toEqual(['sista'])
    expect(localExport().tastings.map((t) => [t.drink_id, t.note])).toEqual([[last.id, 'kvar']])

    failSecond = false
    expect(await uploadLocal()).toBe(1)
    expect(landed).toContain('vin 0')
    expect(landed).toContain('sista')
    expect(landed).toHaveLength(IMPORT_WEIGHT_MAX)
    expect(localCount()).toBe(0)
    expect(localSaves()).toBe(0)
  })
})

describe('importItems i gästläget', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('export, rensa, import ger samma lista tillbaka, med loggen på rätt flaska', async () => {
    const a = await localBackend.createDrink({ ...base, name: 'Barolo', owned: true, count: 2 })
    const b = await localBackend.createDrink({ ...base, kind: 'spirit', name: 'Gin', owned: true, open_level: 3 })
    await localBackend.addTasting(b.id, { drunk_on: '2026-09-10', rating: 5, note: 'bra' })
    const text = toJson(localExport())
    clearLocal()
    expect(await importItems(parseExport(text), true)).toBe(2)
    const list = await localBackend.listDrinks()
    expect(list.map((d) => [d.name, d.kind, d.owned, d.count, d.open_level, d.tasting_count, d.last_rating])).toEqual([
      ['Barolo', 'wine', true, 2, null, 0, null],
      ['Gin', 'spirit', true, 0, 3, 1, 5],
    ])
    expect(a.id).not.toBe(b.id)
    expect(await localBackend.listTastings(list[1]!.id)).toMatchObject([{ drunk_on: '2026-09-10', rating: 5, note: 'bra' }])
  })
  it('lägger till utan att röra det som finns, och nya id:n krockar inte', async () => {
    const kept = await localBackend.createDrink({ ...base, name: 'Kvar' })
    await localBackend.addTasting(kept.id, { drunk_on: '2026-01-01', rating: null, note: null })
    const text = toJson(localExport())
    await importItems(parseExport(text), true)
    const list = await localBackend.listDrinks()
    expect(list.map((d) => d.name)).toEqual(['Kvar', 'Kvar'])
    expect(new Set(list.map((d) => d.id)).size).toBe(2)
    expect(list.map((d) => d.tasting_count)).toEqual([1, 1])
    const next = await localBackend.createDrink({ ...base, name: 'Ny' })
    expect(list.map((d) => d.id)).not.toContain(next.id)
  })
})

describe('importItems till ett konto', () => {
  afterEach(() => vi.restoreAllMocks())
  it('skickar raderna i bitar som servern tar emot, utan serverfält, och summerar svaret', async () => {
    const sent: ImportItem[][] = []
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => (sent.push(chunk), chunk.length))
    const drinks = Array.from({ length: 90 }, (_, i) => ({ ...blankDrink('wine'), id: i + 1, household_id: 5, name: `vin ${i}`, owned: true, count: 1 }))
    const tastings = [{ id: 1, drink_id: 90, drunk_on: '2026-09-01', rating: 3, note: null, created_at: 'x' }]
    const items = parseExport(toJson({ app: 'flaskor', exported_at: 'x', household: 'H', drinks, tastings }))
    expect(await importItems(items, false)).toBe(90)
    expect(sent.every((c) => importWeight(c) <= IMPORT_WEIGHT_MAX)).toBe(true)
    expect(sent.flat().map((i) => i.name)).toEqual(drinks.map((d) => d.name))
    expect(sent.flat()[89]).toMatchObject({ owned: true, tastings: [{ drunk_on: '2026-09-01', rating: 3, note: null }] })
    expect(sent.flat()[0]).not.toHaveProperty('id')
    expect(sent.flat()[0]).not.toHaveProperty('household_id')
  })
})

describe('importItems till ett konto: avbrott, tak och för stora rader', () => {
  afterEach(() => vi.restoreAllMocks())
  const many = (n: number) => Array.from({ length: n }, (_, i) => item(`vin ${i}`))

  // Kvotbatch 2026-12-23, omgång 2: api.ts skickar den inloggades token, så resten hamnade i nästa konto.
  it('byts kontot under väntan eller under ett anrop skickas inget mer', async () => {
    let calls = 0
    const spy = vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => {
      if (++calls === 2) throw new FatalError('too many requests, wait a minute', 429)
      return chunk.length
    })
    await expect(importItems(many(100), false, async () => endSession())).rejects.toBeInstanceOf(SessionEndedError)
    expect(spy).toHaveBeenCalledTimes(2)
    spy.mockReset().mockImplementation(async (chunk) => (endSession(), chunk.length))
    await expect(importItems(many(100), false)).rejects.toBeInstanceOf(SessionEndedError)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  // Kvotbatch 2026-12-23, omgång 3: Konto läser filen innan importen börjar, och ett kontobyte däremellan syntes inte.
  it('tog sessionen slut innan importen började skrivs ingenting, varken i kontot eller lokalt', async () => {
    const spy = vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => chunk.length)
    const setItem = vi.fn()
    vi.stubGlobal('localStorage', { getItem: () => null, setItem, removeItem: () => undefined })
    const session = currentSession()
    endSession()
    for (const guest of [false, true]) await expect(importItems([item('a')], guest, undefined, undefined, session)).rejects.toBeInstanceOf(SessionEndedError)
    expect(spy).not.toHaveBeenCalled()
    expect(setItem).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('429 väntas ut och samma bit skickas igen, ingen rad två gånger', async () => {
    const landed: string[] = []
    let calls = 0
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => {
      if (++calls === 2 || calls === 3) throw new FatalError('too many requests, wait a minute', 429)
      landed.push(...chunk.map((i) => i.name))
      return chunk.length
    })
    const wait = vi.fn(async () => undefined)
    expect(await importItems(many(100), false, wait)).toBe(100)
    expect(wait).toHaveBeenCalledTimes(2)
    expect(landed).toEqual(many(100).map((i) => i.name))
  })
  it('429 utan slut ger upp med antalet som kom fram', async () => {
    let calls = 0
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => {
      if (++calls > 1) throw new FatalError('too many requests, wait a minute', 429)
      return chunk.length
    })
    await expect(importItems(many(100), false, async () => undefined)).rejects.toMatchObject({ name: 'ImportAbortedError', sent: IMPORT_WEIGHT_MAX })
  })
  it('ett avbrott säger hur många rader som kom fram, och fortsättningen skickar bara resten', async () => {
    const landed: string[] = []
    let fail = true
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => {
      if (fail && landed.length === IMPORT_WEIGHT_MAX) throw new TransientError('network')
      landed.push(...chunk.map((i) => i.name))
      return chunk.length
    })
    const items = many(100)
    const wait = vi.fn(async () => undefined)
    const error = await importItems(items, false, wait).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ImportAbortedError)
    expect((error as ImportAbortedError).sent).toBe(IMPORT_WEIGHT_MAX)
    expect(wait).not.toHaveBeenCalled()
    fail = false
    expect(await importItems(items.slice((error as ImportAbortedError).sent), false, wait)).toBe(100 - IMPORT_WEIGHT_MAX)
    expect(landed).toEqual(items.map((i) => i.name))
  })
  it('biten vars svar kom bort får samma nyckel när resten fortsätter', async () => {
    const keys: string[] = []
    vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk, once) => {
      keys.push(once!)
      if (keys.length === 2) throw new TransientError('network')
      return chunk.length
    })
    const items = many(100)
    const error = (await importItems(items, false, undefined, undefined, undefined, 'op-nyckel').catch((e: unknown) => e)) as ImportAbortedError
    await importItems(items.slice(error.sent), false, undefined, undefined, undefined, 'op-nyckel')
    expect(keys[2]).toBe(keys[1])
    expect(new Set(keys).size).toBe(keys.length - 1)
  })
  it('en flaska som inte ryms i ett anrop fäller importen innan något skickats', async () => {
    const spy = vi.spyOn(api, 'importDrinks').mockResolvedValue(1)
    await expect(importItems([item('a'), item('loggad', IMPORT_ROW_TASTINGS_MAX + 1)], false)).rejects.toBeInstanceOf(ImportTooLargeError)
    const fat = { ...item('tjock', 30), tastings: Array.from({ length: 30 }, () => ({ drunk_on: '2026-09-01', rating: null, note: 'x'.repeat(3000) })) }
    await expect(importItems([item('a'), fat], false)).rejects.toBeInstanceOf(ImportTooLargeError)
    expect(spy).not.toHaveBeenCalled()
    expect(await importItems([item('a'), item('loggad', IMPORT_ROW_TASTINGS_MAX)], false)).toBe(2)
    // 400 avsmakningar nekades förut (40 eller fler); nu går flaskan fram med hela loggen.
    expect(await importItems([item('a'), item('husets', 400)], false)).toBe(2)
    expect(spy.mock.calls.flatMap(([items]) => items).find((i) => i.name === 'husets')!.tastings).toHaveLength(400)
  })
  it('standardväntan vid 429 väntar ut pausen innan nästa försök', async () => {
    vi.useFakeTimers()
    try {
      let calls = 0
      vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => {
        if (++calls === 1) throw new FatalError('too many requests', 429)
        return chunk.length
      })
      const promise = importItems([item('a')], false)
      await vi.advanceTimersByTimeAsync(64_999)
      expect(calls).toBe(1)
      await vi.advanceTimersByTimeAsync(1)
      expect(calls).toBe(2)
      expect(await promise).toBe(1)
    } finally {
      vi.useRealTimers()
    }
  })
})

// Mutationspass 2026-12-02: gränserna och felvägarna som Stryker visade att inget test höll i.
describe('local.ts: gränser och felvägar', () => {
  beforeEach(() => {
    const store = new Map<string, string>()
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  const jsonLen = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length
  /** En rad vars JSON är exakt n byte. Utan nyckeln tastings om den inte skickas med. */
  const sized = (n: number, extra: Partial<ImportItem> = {}): ImportItem => {
    const bare = { ...base, name: 'stor', ...extra, note: '' }
    return { ...bare, note: 'x'.repeat(n - jsonLen(bare)) }
  }
  const sip = { drunk_on: '2026-09-01', rating: null, note: null }

  it('en tom rad: vin förifylls som Rött vin, sprit och öl utan kategori, inga stämplar', () => {
    expect(blankDrink('wine').category).toBe('Rött vin')
    expect(blankDrink('spirit').category).toBeNull()
    expect(blankDrink('beer').category).toBeNull()
    expect(blankDrink('wine')).toMatchObject({ created_at: '', updated_at: '' })
  })

  it('gästens rader ligger under nyckeln flaskor.local', async () => {
    await localBackend.createDrink({ ...base, name: 'Barolo' })
    expect(JSON.parse(localStorage.getItem('flaskor.local')!).drinks).toHaveLength(1)
  })

  it('en avsmakning på en rad som inte finns nekas och sparas inte', async () => {
    await expect(localBackend.addTasting(999, sip)).rejects.toThrow('drink 999 not found')
    expect(localExport().tastings).toEqual([])
  })

  it('gästimport av en rad utan logg ger ingen avsmakning', async () => {
    const { tastings: _t, ...bare } = item('utan logg')
    expect(await importItems([bare], true)).toBe(1)
    expect(localExport().tastings).toEqual([])
    expect((await localBackend.listDrinks())[0]).toMatchObject({ name: 'utan logg', tasting_count: 0 })
  })

  it('Ångra i gästläget behåller en logg som är längre än ett importanrop rymmer', async () => {
    const n = IMPORT_ROW_TASTINGS_MAX + 5
    const tastings = Array.from({ length: n }, (_, i) => ({ ...sip, id: i + 2, drink_id: 1, created_at: '' }))
    localStorage.setItem('flaskor.local', JSON.stringify({ next: n + 2, drinks: [{ ...blankDrink('wine'), id: 1, name: 'Husets' }], tastings, saves: 1 }))
    const [row] = await localBackend.listDrinks()
    const [back] = await restorable([row!], localBackend)
    expect(back!.tastings).toHaveLength(n)
  })

  it('kontoimporten tar en rad på exakt IMPORT_BYTES_MAX med kommat, och nekar en byte till innan något skickats', async () => {
    const spy = vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => chunk.length)
    expect(await importItems([sized(IMPORT_BYTES_MAX - 1)], false)).toBe(1)
    spy.mockClear()
    const error = await importItems([sized(IMPORT_BYTES_MAX)], false).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ImportTooLargeError)
    expect(error).toMatchObject({ name: 'ImportTooLargeError', message: 'a row does not fit in one import call' })
    expect(spy).not.toHaveBeenCalled()
  })

  it('en logg som fyller anropet till sista byten går fram hel, en avsmakning till nekas', async () => {
    const spy = vi.spyOn(api, 'importDrinks').mockImplementation(async (chunk) => chunk.length)
    const each = jsonLen(sip) + 1
    const row = sized(IMPORT_BYTES_MAX - 900 * each - 1, { tastings: [] })
    const full = { ...row, tastings: Array.from({ length: 900 }, () => sip) }
    // fitTastings räknar ett komma per avsmakning, också den sista: summan når taket en byte före raden själv.
    expect(jsonLen(full) + 2).toBe(IMPORT_BYTES_MAX)
    expect(await importItems([full], false)).toBe(1)
    expect(spy.mock.calls[0]![0][0]!.tastings).toHaveLength(900)
    await expect(importItems([{ ...row, tastings: Array.from({ length: 901 }, () => sip) }], false)).rejects.toBeInstanceOf(ImportTooLargeError)
  })

  it('kapningen räknar radens egen text: stor rad med pratig logg ryms i ett anrop', () => {
    const wordy = { ...sized(30_000, { tastings: [] }), tastings: Array.from({ length: 300 }, () => ({ ...sip, note: 'å'.repeat(400) })) }
    const cut = chunkImport([wordy])[0]![0]!
    expect(cut.tastings!.length).toBeGreaterThan(0)
    expect(jsonLen(cut) + 1).toBeLessThanOrEqual(IMPORT_BYTES_MAX)
  })

  it('två rader som tillsammans är exakt IMPORT_BYTES_MAX delar bit, den tredje får en egen', () => {
    const half = () => sized(IMPORT_BYTES_MAX / 2 - 1)
    expect(chunkImport([half(), half(), half()]).map((c) => c.length)).toEqual([2, 1])
  })

  it('en rad som ensam är för stor ger ingen tom bit, och kommer tillbaka orörd', () => {
    const big = sized(IMPORT_BYTES_MAX + 500)
    const alone = chunkImport([big])
    expect(alone).toHaveLength(1)
    expect(alone[0]![0]).toBe(big)
    expect(chunkImport([item('a'), big, item('b')]).map((c) => c.length)).toEqual([1, 1, 1])
  })

  it('ett fel som inte är 429 avbryter direkt utan väntan, också ett 400 från servern', async () => {
    const spy = vi.spyOn(api, 'importDrinks').mockRejectedValue(new FatalError('name is required', 400))
    const wait = vi.fn(async () => undefined)
    const error = await importItems([item('a')], false, wait).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ImportAbortedError)
    expect((error as Error).message).toBe('import aborted after 0 rows: FatalError: name is required')
    expect(wait).not.toHaveBeenCalled()
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('429 väntas ut tre gånger per bit, 65 sekunder var, sedan ger importen upp', async () => {
    const spy = vi.spyOn(api, 'importDrinks').mockRejectedValue(new FatalError('too many requests', 429))
    const wait = vi.fn(async (_ms: number) => undefined)
    await expect(importItems([item('a')], false, wait)).rejects.toMatchObject({ name: 'ImportAbortedError', sent: 0 })
    expect(spy).toHaveBeenCalledTimes(4)
    expect(wait.mock.calls).toEqual([[65_000], [65_000], [65_000]])
  })
})
