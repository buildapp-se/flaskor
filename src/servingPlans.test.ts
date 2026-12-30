import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Drink } from '../shared/types.ts'
import { blankDrink } from './local.ts'
import { activePlans, dropPlans, parsePlans, readPlans, removePlan, savePlan, type SavedPlan } from './servingPlans.ts'

const HOUR = 3_600_000
const NOW = new Date(2026, 11, 30, 12).getTime()
const plan = (id: number, over: Partial<SavedPlan> = {}): SavedPlan => ({ id, at: NOW + 7 * HOUR, from: 'room', started: NOW, done: {}, ...over })
const drink = (id: number, over: Partial<Drink> = {}): Drink => ({ ...blankDrink('wine'), id, owned: true, count: 1, name: `Vin ${id}`, serve_temp: '16-18', ...over })

describe('sparade planer', () => {
  const disk = new Map<string, string>()
  beforeEach(() => vi.stubGlobal('localStorage', { getItem: (k: string) => disk.get(k) ?? null, setItem: (k: string, v: string) => disk.set(k, v), removeItem: (k: string) => disk.delete(k) }))
  afterEach(() => {
    dropPlans()
    vi.unstubAllGlobals()
  })

  it('en plan per rad: en ny ersätter den gamla, utgångna städas', () => {
    savePlan(plan(1), NOW)
    savePlan(plan(2, { at: NOW - 4 * HOUR }), NOW)
    savePlan(plan(1, { from: 'fridge' }), NOW)
    expect(readPlans()).toEqual([plan(1, { from: 'fridge' })])
    expect(parsePlans(disk.get('flaskor.serving')!)).toEqual(readPlans())
  })
  it('sista planen borta tar bort nyckeln, som utloggningen', () => {
    savePlan(plan(1), NOW)
    removePlan(1)
    expect(disk.size).toBe(0)
    savePlan(plan(1), NOW)
    dropPlans()
    expect([disk.size, readPlans().length]).toEqual([0, 0])
  })
  it('trasig lagring ger bara det som går att läsa', () => {
    for (const raw of [null, '', '{', '{}', 'null', '7']) expect(parsePlans(raw)).toEqual([])
    expect(parsePlans(JSON.stringify([null, 3, {}, plan(1, { id: 1.5 }), { ...plan(1), at: '19:00' }, { ...plan(1), from: 'kylen' }, { ...plan(3), done: { decant: 5, hopp: 1, in: 'x' } }]))).toEqual([plan(3, { done: { decant: 5 } })])
  })
})

describe('planerna som gäller', () => {
  it('tidigast nästa steg först', () => {
    const rows = activePlans([plan(1), plan(2, { at: NOW + 2 * HOUR })], [drink(1), drink(2)], NOW)
    expect(rows.map((r) => r.drink.id)).toEqual([2, 1])
  })
  it('inte en rad som är borta eller på önskelistan, och inget medan listan laddas', () => {
    expect(activePlans([plan(1), plan(3)], [drink(3, { owned: false, count: 0 })], NOW)).toEqual([])
    expect(activePlans([plan(1)], null, NOW)).toEqual([])
  })
  it('sista flaskan avräknad när den öppnades: planen gäller fram till serveringen', () => {
    const of = (now: number) => activePlans([plan(1)], [drink(1, { count: 0 })], now).length
    expect([of(NOW + 6 * HOUR), of(NOW + 7 * HOUR)]).toEqual([1, 0])
  })
  it('borta tre timmar efter serveringen', () => {
    const of = (now: number) => activePlans([plan(1)], [drink(1)], now).length
    expect([of(NOW + 10 * HOUR), of(NOW + 10 * HOUR + 1)]).toEqual([1, 0])
  })
  it('en rättad temperatur slår igenom', () => {
    const keys = (serve_temp: string) => activePlans([plan(1)], [drink(1, { serve_temp })], NOW)[0]!.steps.map((s) => s.key)
    expect(keys('16-18')).toEqual(['in', 'serve'])
    expect(keys('12')).toEqual(['in', 'out', 'serve'])
  })
})
