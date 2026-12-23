import type { Drink } from '../shared/types.ts'

/** Så länge är en sänkning eller en återkomst en nyhet. */
const NEWS_MS = 30 * 86_400_000

export type WishNews = { kind: 'cheaper'; was: number; now: number } | { kind: 'back' }

/** Vad Önskelistan säger om raden överst (förslag 9390c162add76a31), eller null. Bara det som går att köpa nu, och bara en sänkning som syns i hela kronor. */
export function findNews(d: Pick<Drink, 'owned' | 'availability' | 'price_current' | 'price_previous' | 'changed_at'>, now = Date.now()): WishNews | null {
  // changed_at saknas helt i en lista som cachats före migrering 0011.
  if (d.owned || d.availability !== 'in_stock' || !d.changed_at || now - Date.parse(d.changed_at) > NEWS_MS) return null
  if (d.price_previous === null) return { kind: 'back' }
  if (d.price_current === null || Math.round(d.price_current) >= Math.round(d.price_previous)) return null
  return { kind: 'cheaper', was: d.price_previous, now: d.price_current }
}
