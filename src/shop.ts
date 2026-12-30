import type { Drink, Stock } from '../shared/types.ts'

// Handla i butiken (2026-12-30): ordning och urval, utan React och utan nät. Vyn ligger i src/views/Shop.tsx.

/** Raderna är id:n i ett konto eller hos en gäst, så nyckeln rensas där Vinlistans (MENU_KEY) rensas. */
export const SHOP_KEY = 'flaskor.shop'

/** Saldot med tiden det hämtades. Tiden står per rad: en rad som inte svarar vid Kolla om behåller sin gamla. */
export interface ShopStock extends Stock {
  at: string
}

export interface ShopState {
  store: string | null
  stock: Record<number, ShopStock>
}
export const SHOP_INITIAL: ShopState = { store: null, stock: {} }

function isStock(value: unknown): value is ShopStock {
  const s = value as Partial<ShopStock> | null | undefined
  return typeof s?.stock === 'number' && typeof s.in_assortment === 'boolean' && (s.shelf === null || typeof s.shelf === 'string') && !Number.isNaN(Date.parse(s.at ?? ''))
}

/** Det sparade saldot som gäller: rätt butik, rader som fortfarande visas, och bara det som går att läsa. */
export function knownStock(state: ShopState, storeId: string | null, rows: readonly Drink[]): Record<number, ShopStock> {
  if (storeId === null || state.store !== storeId) return {}
  return Object.fromEntries(rows.flatMap((d) => (isStock(state.stock?.[d.id]) ? [[d.id, state.stock[d.id]!]] : [])))
}

const byName = (a: Drink, b: Drink) => a.name.localeCompare(b.name, 'sv') || (a.vintage ?? 0) - (b.vintage ?? 0)

/** Hyllnumret, eller null när Systembolaget inte anger något. */
export const shelfOf = (stock: Stock | undefined): string | null => stock?.shelf?.trim() || null

/** I hyllordning, siffra för siffra: 2-10-01 före 14-02-01. Rader utan hylla sist. */
function byShelf(a: string | null, b: string | null): number {
  if (a === null || b === null) return Number(a === null) - Number(b === null)
  return a.localeCompare(b, 'sv', { numeric: true })
}

/** `here` finns i butiken, `absent` är slut eller förs inte, `unchecked` har inget saldo. */
export function shopGroups(rows: readonly Drink[], stock: Record<number, ShopStock>): { here: Drink[]; unchecked: Drink[]; absent: Drink[] } {
  const sorted = [...rows].sort(byName)
  const inStore = (d: Drink) => stock[d.id]!.in_assortment && stock[d.id]!.stock > 0
  const checked = sorted.filter((d) => stock[d.id])
  return {
    here: checked.filter(inStore).sort((a, b) => byShelf(shelfOf(stock[a.id]), shelfOf(stock[b.id]))),
    unchecked: sorted.filter((d) => !stock[d.id]),
    absent: checked.filter((d) => !inStore(d)),
  }
}

/** Äldsta saldot bland raderna, så en halv Kolla om aldrig får gamla siffror att se färska ut. */
export const oldestAt = (stock: Record<number, ShopStock>): string | null => Object.values(stock).map((s) => s.at).sort()[0] ?? null

/** Utgångna varor frågas sist: de kan stå kvar på en hylla, men gör det sällan. */
export function askOrder(rows: readonly Drink[]): Drink[] {
  const gone = (d: Drink) => Number(d.availability === 'discontinued' || d.availability === 'sold_out')
  return [...rows].sort((a, b) => gone(a) - gone(b))
}
