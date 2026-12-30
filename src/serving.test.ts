import { describe, expect, it } from 'vitest'
import type { Drink } from '../shared/types.ts'
import { blankDrink } from './local.ts'
import { currentStep, dayOffset, defaultAt, doneActs, minutesLeft, nextAt, parseTemp, planSteps, servingNeed, tooLate, type Need, type Place } from './serving.ts'

const MIN = 60_000
const time = (h: number, m = 0, day = 30) => new Date(2026, 11, day, h, m).getTime()
const hhmm = (t: number) => new Date(t).toTimeString().slice(0, 5)
const drink = (over: Partial<Drink>): Drink => ({ ...blankDrink('wine'), id: 1, owned: true, count: 1, name: 'Barolo', ...over })
const need = (high: number | null, hours = 0): Need => ({ low: high, high, guide: false, decantMinutes: hours * 60 })
/** "17:00 decant, 18:30 in, 19:00 serve": stegen till 19:00, planerade i god tid. */
const plan = (n: Need, from: Place, started = time(6)) => planSteps(n, { at: time(19), from, started }).map((s) => `${hhmm(s.at)} ${s.key}`).join(', ')

describe('temperaturen', () => {
  it('läser ett tal eller ett spann, med valfritt streck, decimalkomma och gradtecken', () => {
    expect(parseTemp('16-18')).toEqual({ low: 16, high: 18 })
    expect(parseTemp('16–18')).toEqual({ low: 16, high: 18 })
    expect(parseTemp(' 18 - 16 °C')).toEqual({ low: 16, high: 18 })
    expect(parseTemp('10')).toEqual({ low: 10, high: 10 })
    expect(parseTemp('13,5')).toEqual({ low: 13.5, high: 13.5 })
    for (const t of ['8 till 10', '8 till 10 grader', 'ca 8-10 °C', '8°–10°', 'Cirka 8 — 10 grader']) expect(parseTemp(t)).toEqual({ low: 8, high: 10 })
  })
  it('allt annat är oläsligt, också orimliga tal', () => {
    for (const t of [null, undefined, '', 'Rumstemperatur', '-5', '0', '61', '16-', '8 till', 'till 10', 'ca']) expect(parseTemp(t)).toBeNull()
  })
  it('ett vin utan temperatur får Systembolagets riktvärde för sin sort, annars inget', () => {
    expect(servingNeed(drink({ category: 'Rött vin' }))).toEqual({ low: 16, high: 18, guide: true, decantMinutes: 0 })
    for (const category of ['Vitt vin', 'Torrt vitt vin', 'Rosévin', 'Mousserande vin']) expect(servingNeed(drink({ category, serve_temp: 'kall' }))).toMatchObject({ low: 8, high: 10, guide: true })
    expect(servingNeed(drink({ category: 'Rött vin', serve_temp: '14' }))).toMatchObject({ high: 14, guide: false })
    for (const category of [null, 'Aperitif & dessert']) expect(servingNeed(drink({ category }))).toBeNull()
    expect(servingNeed(drink({ category: null, decant_hours: 1 }))).toMatchObject({ high: null, decantMinutes: 60 })
  })
  it('bara vin och öl som finns hemma', () => {
    const ok = { serve_temp: '10' }
    expect(servingNeed(drink({ ...ok, kind: 'beer' }))).not.toBeNull()
    expect(servingNeed(drink({ kind: 'beer', category: 'Rött vin' }))).toBeNull()
    for (const over of [{ kind: 'spirit' }, { owned: false }, { count: 0 }] as Partial<Drink>[]) expect(servingNeed(drink({ ...ok, ...over }))).toBeNull()
  })
})

describe('stegen', () => {
  it.each([
    [18, '18:30 in, 19:00 serve', '18:00 out, 19:00 serve'],
    [14, '18:30 in, 19:00 serve', '18:00 out, 19:00 serve'],
    [13.5, '16:30 in, 18:30 out, 19:00 serve', '18:30 out, 19:00 serve'],
    [13, '16:30 in, 18:30 out, 19:00 serve', '18:30 out, 19:00 serve'],
    [11, '16:30 in, 18:30 out, 19:00 serve', '18:30 out, 19:00 serve'],
    [10.5, '17:00 in, 19:00 serve', '19:00 serveOut'],
    [10, '17:00 in, 19:00 serve', '19:00 serveOut'],
    [8, '17:00 in, 19:00 serve', '19:00 serveOut'],
    [7, '16:45 in, 18:45 freezer, 19:00 serve', '18:45 freezer, 19:00 serve'],
  ])('%s grader, från rummet och från kylen', (high, room, fridge) => {
    expect(plan(need(high), 'room')).toBe(room)
    expect(plan(need(high), 'fridge')).toBe(fridge)
  })

  it.each([
    // [grader, timmar, från rummet, från kylen]
    [18, 2, '17:00 decant, 18:30 in, 19:00 serve', '17:00 decantOut, 19:00 serve'],
    [18, 1, '18:00 decant, 18:30 in, 19:00 serve', '18:00 decantOut, 19:00 serve'],
    [18, 0.5, '18:30 decantIn, 19:00 serve', '18:00 out, 18:30 decant, 19:00 serve'],
    [12, 3, '16:00 decant, 16:30 in, 18:30 out, 19:00 serve', '16:00 decantIn, 18:30 out, 19:00 serve'],
    [12, 2, '16:30 in, 17:00 decantIn, 18:30 out, 19:00 serve', '17:00 decantIn, 18:30 out, 19:00 serve'],
    [12, 0.5, '16:30 in, 18:30 decantOut, 19:00 serve', '18:30 decantOut, 19:00 serve'],
    [10, 2, '17:00 decantIn, 19:00 serve', '17:00 decantIn, 19:00 serve'],
    [10, 1, '17:00 in, 18:00 decantIn, 19:00 serve', '18:00 decantIn, 19:00 serve'],
    // Aldrig frysen när vinet karafferas.
    [7, 1, '16:45 in, 18:00 decantIn, 19:00 serve', '18:00 decantIn, 19:00 serve'],
    [null, 1, '18:00 decant, 19:00 serve', '18:00 decant, 19:00 serve'],
  ])('%s grader och %s h karaff', (high, hours, room, fridge) => {
    expect(plan(need(high, hours), 'room')).toBe(room)
    expect(plan(need(high, hours), 'fridge')).toBe(fridge)
  })

  it('säger karaffen efter karafferingen och flaskan före', () => {
    const carafe = (n: Need, from: Place) => planSteps(n, { at: time(19), from, started: 0 }).map((s) => s.carafe)
    expect(carafe(need(18, 2), 'room')).toEqual([false, true, true])
    expect(carafe(need(12, 2), 'room')).toEqual([false, false, true, true])
  })
})

describe('sent ute', () => {
  it('säger när det tidigast hinns, uppåt till hela fem minuter', () => {
    const p = { at: time(19), from: 'room' as const }
    expect(tooLate(need(18, 2), p, time(17))).toBeNull()
    expect(tooLate(need(18, 2), p, time(17, 5))).toBeNull()
    expect(hhmm(tooLate(need(18, 2), p, time(18, 33))!)).toBe('20:35')
    expect(tooLate(need(10), { ...p, from: 'fridge' }, time(18, 59))).toBeNull()
  })
  it('det missade görs nu, i ett steg när det sammanfaller', () => {
    expect(plan(need(18, 2), 'room', time(18, 10))).toBe('18:10 decant, 18:30 in, 19:00 serve')
    expect(plan(need(18, 2), 'room', time(18, 40))).toBe('18:40 decantIn, 19:00 serve')
    // In och ut på samma minut: bara in. Kylen och frysen: bara frysen.
    expect(plan(need(12), 'room', time(18, 40))).toBe('18:40 in, 19:00 serve')
    expect(plan(need(6), 'room', time(18, 50))).toBe('18:50 freezer, 19:00 serve')
  })
})

describe('ändrad tid', () => {
  const old = planSteps(need(18, 2), { at: time(19), from: 'room', started: time(12) })
  it('det som är gjort görs inte om, resten räknas från den nya tiden', () => {
    const moved = { at: time(19, 30), from: 'room' as const, started: time(17, 20), done: doneActs(old, time(17, 20)) }
    expect(planSteps(need(18, 2), moved).map((s) => `${hhmm(s.at)} ${s.key}`)).toEqual(['17:00 decant', '19:00 in', '19:30 serve'])
    expect(tooLate(need(18, 2), moved, time(17, 20))).toBeNull()
  })
  it('en flaska som redan står i kylen ber inte om det igen', () => {
    const white = planSteps(need(10, 2), { at: time(19), from: 'room', started: time(12) })
    const moved = { at: time(19, 30), from: 'room' as const, started: time(18), done: doneActs(white, time(18)) }
    expect(planSteps(need(10, 2), moved).map((s) => `${hhmm(s.at)} ${s.key}`)).toEqual(['17:00 decantIn', '19:30 serve'])
  })
  it('ett svalt vin står kvar i kylen också när dess nya klockslag inte kommit än', () => {
    for (const [high, keys] of [[10, ['17:00 in', '20:00 serve']], [12, ['16:30 in', '19:30 out', '20:00 serve']]] as const) {
      const cold = planSteps(need(high), { at: time(19), from: 'room', started: time(12) })
      const moved = { at: time(20), from: 'room' as const, started: time(17, 5), done: doneActs(cold, time(17, 5), time(20)) }
      expect(planSteps(need(high), moved).map((s) => `${hhmm(s.at)} ${s.key}`)).toEqual(keys)
    }
  })
  it('en försenad middag föreslås samma kväll, och nästa dag börjar planen om', () => {
    const done = doneActs(old, time(19, 10))
    expect(defaultAt(need(18, 2), 'room', time(19, 10), done)).toBe(time(19, 30))
    expect(doneActs(old, time(19, 10), time(19, 30))).toEqual(done)
    expect(doneActs(old, time(19, 10), time(19, 0, 31))).toEqual({})
  })
})

describe('klockslaget', () => {
  it('19:00 när allt hinns, annars första halvtimmen då det gör det', () => {
    expect(defaultAt(need(18, 2), 'room', time(12))).toBe(time(19))
    expect(defaultAt(need(18, 2), 'room', time(17))).toBe(time(19))
    expect(defaultAt(need(18, 2), 'room', time(17, 1))).toBe(time(19, 30))
    expect(defaultAt(need(10), 'fridge', time(18, 50))).toBe(time(19))
  })
  it('sent på kvällen går förslaget över midnatt', () => {
    expect(defaultAt(need(18, 2), 'room', time(22, 40))).toBe(time(1, 0, 31))
  })
  it('ett passerat klockslag är i morgon, minuten som är nu är i dag', () => {
    expect(nextAt('19:00', time(12))).toBe(time(19))
    expect(nextAt('19:00', time(19) + 30_000)).toBe(time(19))
    expect(nextAt('19:00', time(19, 1))).toBe(time(19, 0, 31))
    expect(dayOffset(time(0, 30, 31), time(23, 50))).toBe(1)
    expect(dayOffset(time(23, 50), time(0, 30, 31))).toBe(-1)
  })
  it('stegen räknas i verkliga minuter över sommartidsbytet', () => {
    const at = new Date(2027, 2, 28, 3, 30).getTime()
    expect(at - planSteps(need(18, 2), { at, from: 'room', started: 0 })[0]!.at).toBe(120 * MIN)
  })
})

describe('steget som gäller', () => {
  const steps = planSteps(need(18, 2), { at: time(19), from: 'room', started: 0 })
  it('nu i en kvart, sedan nästa; efter serveringen står den kvar', () => {
    const at = (h: number, m: number) => steps[currentStep(steps, time(h, m))]!.key
    expect([at(16, 59), at(17, 0), at(17, 14), at(17, 15), at(18, 30), at(19, 0), at(21, 0)]).toEqual(['decant', 'decant', 'decant', 'in', 'in', 'serve', 'serve'])
  })
  it('minuterna kvar', () => {
    expect(minutesLeft(time(19), time(18, 35))).toBe(25)
    expect(minutesLeft(time(19), time(18, 59) + 1)).toBe(1)
    expect(minutesLeft(time(19), time(19, 14))).toBe(0)
    expect(minutesLeft(time(19), time(19, 40))).toBe(-40)
  })
})
