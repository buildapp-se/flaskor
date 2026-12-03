import type { Drink, Preview } from '../shared/types.ts'

const key = (s: string | null) => (s ?? '').trim().toLowerCase()

/**
 * Raden som redan finns när en flaska läggs till (2026-12-03): samma Systembolagsnummer, eller samma namn och
 * producent, och i båda fallen samma årgång, för en rad är ett vin i en viss årgång (CONTEXT §Domänord).
 * Cavistes nummer delas av alla viner i lådan och räknas därför inte. Ägda rader före önskelistan, flest flaskor först.
 */
export function findDuplicate(preview: Preview, drinks: readonly Drink[]): Drink | null {
  const number = preview.source_kind === 'systembolaget' ? preview.source_id : null
  const same = drinks.filter(
    (d) =>
      d.kind === preview.kind &&
      d.vintage === preview.vintage &&
      ((number !== null && d.source_kind === 'systembolaget' && d.source_id === number) || (key(d.name) === key(preview.name) && key(d.producer) === key(preview.producer))),
  )
  return same.sort((a, b) => Number(b.owned) - Number(a.owned) || b.count - a.count)[0] ?? null
}
