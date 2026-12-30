import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Drink } from '../shared/types.ts'
import { currentStep, KEEP_AFTER, planSteps, servingNeed, type Done, type Need, type Plan, type Step } from './serving.ts'
import { storage } from './storage.ts'

// Serveringsplanerna, en per rad, i webbläsaren som Kassen (src/bag.ts). Bara tiden sparas: stegen räknas ur raden varje gång,
// så en rättad temperatur slår igenom. Id:n hör till ett konto eller en gäst, så `dropPlans` körs där det bytet sker.

const KEY = 'flaskor.serving'

export interface SavedPlan extends Plan {
  id: number
}

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

export function parsePlans(raw: string | null): SavedPlan[] {
  let rows: unknown
  try {
    rows = JSON.parse(raw ?? '[]')
  } catch {
    return []
  }
  if (!Array.isArray(rows)) return []
  const plans = new Map<number, SavedPlan>()
  for (const r of rows as (Partial<SavedPlan> | null)[]) {
    if (!r || !Number.isInteger(r.id) || !isTime(r.at) || !isTime(r.started) || (r.from !== 'room' && r.from !== 'fridge')) continue
    const done = Object.fromEntries(Object.entries(r.done ?? {}).filter(([act, t]) => ['in', 'out', 'freezer', 'decant'].includes(act) && isTime(t))) as Done
    plans.set(r.id!, { id: r.id!, at: r.at, from: r.from, started: r.started, done })
  }
  return [...plans.values()]
}

const load = () => {
  try {
    return parsePlans(storage()?.getItem(KEY) ?? null)
  } catch {
    return []
  }
}

let plans: SavedPlan[] | null = null
const listeners = new Set<() => void>()

export const readPlans = (): SavedPlan[] => (plans ??= load())

function set(next: SavedPlan[]): void {
  plans = next
  for (const notify of listeners) notify()
}

function write(next: SavedPlan[]): void {
  try {
    if (next.length === 0) storage()?.removeItem(KEY)
    else storage()?.setItem(KEY, JSON.stringify(next))
  } catch {
    /* full lagring: planen finns kvar tills sidan laddas om */
  }
  set(next)
}

/** Ny plan för raden, i stället för en gammal. Utgångna planer städas i samma skrivning. */
export function savePlan(plan: SavedPlan, now = Date.now()): void {
  write([...readPlans().filter((p) => p.id !== plan.id && now <= p.at + KEEP_AFTER), plan])
}

export function removePlan(id: number): void {
  write(readPlans().filter((p) => p.id !== id))
}

/** Utloggning, kontobyte och Rensa lokal data. */
export function dropPlans(): void {
  write([])
}

if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) set(load())
  })

function subscribe(notify: () => void): () => void {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

export const usePlans = (): SavedPlan[] => useSyncExternalStore(subscribe, readPlans, readPlans)

export interface ActivePlan {
  plan: SavedPlan
  drink: Drink
  need: Need
  steps: Step[]
  /** Index i `steps` för det som är nu eller näst på tur. */
  current: number
}

/** Planerna som gäller, tidigast nästa steg först. En rad som är borta eller utan något att planera räknas inte, en som är slut bara fram till serveringen. */
export function activePlans(saved: readonly SavedPlan[], drinks: readonly Drink[] | null, now: number): ActivePlan[] {
  return saved
    .flatMap((plan) => {
      const drink = drinks?.find((d) => d.id === plan.id)
      const need = drink ? servingNeed(drink, now < plan.at) : null
      if (!drink || !need || now > plan.at + KEEP_AFTER) return []
      const steps = planSteps(need, plan)
      return [{ plan, drink, need, steps, current: currentStep(steps, now) }]
    })
    .sort((a, b) => a.steps[a.current]!.at - b.steps[b.current]!.at || a.drink.name.localeCompare(b.drink.name, 'sv'))
}

/** Klockan, var 30:e sekund medan något visas. Telefoner pausar tidtagare, så den läses om när sidan syns igen. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, 30_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [active])
  return now
}
