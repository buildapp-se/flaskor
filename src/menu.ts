import type { Drink } from '../shared/types.ts'
import { isDue } from './due.ts'
import { volume } from './format.ts'
import { categoryRank } from './sort.ts'

// Vinlistan: det som finns hemma, som gästen ser det. Pris, antal, anteckningar och betyg följer aldrig med härifrån.

export type MenuScope = 'all' | 'cellar' | 'bar'

export interface MenuState {
  title: string
  scope: MenuScope
  dueOnly: boolean
  /** Rad-id som lämnats utanför. De hör till ett konto eller en gäst, så nyckeln rensas med övrig privat data. */
  hidden: number[]
}

export const MENU_KEY = 'flaskor.menu'
export const MENU_INITIAL: MenuState = { title: '', scope: 'all', dueOnly: false, hidden: [] }

/** Allt som får stå i listan. `ids` är raderna posten står för: samma vin köpt två gånger är två rader. */
export interface MenuEntry {
  ids: number[]
  name: string
  /** null också när årgången redan står i namnet. */
  vintage: number | null
  size: string | null
  /** Producent, region och druvor, bara det som finns och inte redan står i namnet. */
  detail: string
  bar: boolean
  category: string
  country: string
}

export interface MenuSection {
  /** Kategorin, '' när den saknas. null: barskåpet. */
  category: string | null
  countries: { country: string; entries: MenuEntry[] }[]
}

/** Samma regel som Källaren och Barskåpet: en öppnad sprit finns hemma fast antalet är noll. */
export function atHome(d: Drink): boolean {
  return d.owned && (d.count > 0 || (d.kind === 'spirit' && d.open_level != null))
}

const text = (s: string | null | undefined) => (s ?? '').trim()
const byText = (a: string | null | undefined, b: string | null | undefined) => Number(!text(a)) - Number(!text(b)) || text(a).localeCompare(text(b), 'sv')

/** Rött först som i Källaren, saknad kategori sist, barskåpet efter vinerna. */
function byMenuOrder(a: Drink, b: Drink): number {
  const bar = Number(a.kind === 'spirit') - Number(b.kind === 'spirit')
  if (bar !== 0) return bar
  const category = categoryRank(text(a.category)) - categoryRank(text(b.category)) || byText(a.category, b.category)
  if (a.kind === 'spirit') return category || byText(a.name, b.name)
  return category || byText(a.country, b.country) || byText(a.region, b.region) || byText(a.producer, b.producer) || byText(a.name, b.name) || (a.vintage ?? 9999) - (b.vintage ?? 9999)
}

function toEntry(d: Drink): MenuEntry {
  const bar = d.kind === 'spirit'
  const name = text(d.name)
  const parts = (bar ? [d.category, d.producer, d.region] : [d.producer, d.region, d.grapes]).map(text)
  return {
    ids: [d.id],
    name,
    vintage: d.vintage && !name.includes(String(d.vintage)) ? d.vintage : null,
    size: d.kind === 'wine' && d.volume_ml && d.volume_ml !== 750 ? volume(d.volume_ml) : null,
    detail: parts.filter((p) => p && !name.toLowerCase().includes(p.toLowerCase())).join(', '),
    bar,
    category: text(d.category),
    country: text(d.country),
  }
}

/** Posterna i listans ordning. "Bara redo" gäller viner: öl och sprit har inget fönster. */
export function menuEntries(drinks: readonly Drink[], { scope, dueOnly }: Pick<MenuState, 'scope' | 'dueOnly'>, today = new Date()): MenuEntry[] {
  const entries = new Map<string, MenuEntry & { due: boolean }>()
  for (const d of drinks.filter((d) => atHome(d) && (scope === 'all' || (scope === 'bar') === (d.kind === 'spirit'))).sort(byMenuOrder)) {
    const entry = toEntry(d)
    const due = d.kind !== 'wine' || isDue(d, today)
    const key = JSON.stringify([d.kind, entry.name.toLowerCase(), text(d.producer).toLowerCase(), entry.vintage, entry.size])
    const same = entries.get(key)
    if (same) {
      same.ids.push(d.id)
      same.due ||= due
    } else entries.set(key, { ...entry, due })
  }
  return [...entries.values()].filter((e) => !dueOnly || e.due)
}

/** Rubrikerna runt posterna, i den ordning de kommer. */
export function menuSections(entries: readonly MenuEntry[]): MenuSection[] {
  const sections = new Map<string | null, Map<string, MenuEntry[]>>()
  for (const e of entries) {
    const category = e.bar ? null : e.category
    const country = e.bar ? '' : e.country
    const countries = sections.get(category) ?? new Map<string, MenuEntry[]>()
    sections.set(category, countries.set(country, [...(countries.get(country) ?? []), e]))
  }
  return [...sections].map(([category, countries]) => ({ category, countries: [...countries].map(([country, rows]) => ({ country, entries: rows })) }))
}

export const isHidden = (e: MenuEntry, hidden: readonly number[]) => e.ids.some((id) => hidden.includes(id))

/** Lämnar en post utanför eller tar tillbaka den, med alla dess rader. Id:n som inte finns längre städas bort. */
export function toggleHidden(e: MenuEntry, hidden: readonly number[], drinks: readonly Drink[]): number[] {
  const rest = hidden.filter((id) => !e.ids.includes(id) && drinks.some((d) => d.id === id))
  return isHidden(e, hidden) ? rest : [...rest, ...e.ids]
}
