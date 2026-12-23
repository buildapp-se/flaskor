import type { Drink } from '../shared/types.ts'

/**
 * Lägger in radens svar från servern. Bara hela listan bär avsmakningarnas sammandrag, en enskild rad säger alltid noll:
 * det gamla behålls. Annars försvann "Drucken" ur raden, och Ångra efter en borttagning lade tillbaka flaskan utan logg.
 */
export function putRow(list: Drink[], row: Drink): Drink[] {
  const old = list.find((d) => d.id === row.id)
  if (!old) return [...list, row]
  const next = { ...row, last_drunk_on: old.last_drunk_on, last_rating: old.last_rating, tasting_count: old.tasting_count }
  return list.map((d) => (d.id === row.id ? next : d))
}
