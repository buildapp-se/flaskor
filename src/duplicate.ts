import type { Drink, Preview } from '../shared/types.ts'

const key = (s: string | null) => (s ?? '').trim().toLowerCase()

/** Samma vin i samma årgång: samma Systembolagsnummer, eller samma namn och producent. */
export function sameBottle(a: Preview, b: Preview): boolean {
  const number = a.source_kind === 'systembolaget' ? a.source_id : null
  return a.kind === b.kind && a.vintage === b.vintage && ((number !== null && b.source_kind === 'systembolaget' && b.source_id === number) || (key(a.name) === key(b.name) && key(a.producer) === key(b.producer)))
}

/**
 * Raden som redan finns när en flaska läggs till (2026-12-03): samma Systembolagsnummer, eller samma namn och
 * producent, och i båda fallen samma årgång, för en rad är ett vin i en viss årgång (CONTEXT §Domänord).
 * Cavistes nummer delas av alla viner i lådan och räknas därför inte. Ägda rader före önskelistan, flest flaskor först.
 */
export function findDuplicate(preview: Preview, drinks: readonly Drink[]): Drink | null {
  const same = drinks.filter((d) => sameBottle(preview, d))
  return same.sort((a, b) => Number(b.owned) - Number(a.owned) || b.count - a.count)[0] ?? null
}
