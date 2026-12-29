import type { Drink } from '../shared/types.ts'
import { windowState } from '../shared/window.ts'
import { compare } from './sort.ts'

// "Dags att dricka": inne i drickfönstret eller i dess sista år. Sista året först, det är de flaskorna det brådskar med.
const DUE = ['soon', 'drink'] as const

export function isDue(d: Drink, today = new Date()): boolean {
  const state = windowState(d.drink_from, d.drink_to, today)
  return DUE.some((s) => s === state)
}

const byEnd = compare('windowEnd', 'asc')
const byPrice = compare('price', 'desc')
const byName = compare('name', 'asc')

/** Raderna som är redo, kortast tid kvar först i varje grupp. Tomma grupper följer inte med. */
export function dueGroups(rows: readonly Drink[], today = new Date()): { state: (typeof DUE)[number]; rows: Drink[] }[] {
  return DUE.map((state) => ({
    state,
    rows: rows.filter((d) => windowState(d.drink_from, d.drink_to, today) === state).sort((a, b) => byEnd(a, b) || byPrice(a, b) || byName(a, b)),
  })).filter((g) => g.rows.length > 0)
}
