import { describe, expect, it } from 'vitest'
import { findNews } from './news.ts'

const NOW = Date.parse('2026-12-23T12:00:00Z')
const row = { owned: false, availability: 'in_stock' as const, price_current: 189, price_previous: 219, changed_at: '2026-12-20T02:00:00.000Z' }

describe('findNews', () => {
  it('billigare med priset före, tillbaka när inget pris sparats', () => {
    expect(findNews(row, NOW)).toEqual({ kind: 'cheaper', was: 219, now: 189 })
    expect(findNews({ ...row, price_previous: null }, NOW)).toEqual({ kind: 'back' })
  })
  it('tyst för köpta rader, slut i lager, oförändrat, äldre än 30 dagar och en cachad rad utan fälten', () => {
    expect(findNews({ ...row, owned: true }, NOW)).toBeNull()
    expect(findNews({ ...row, availability: 'temporarily_out' }, NOW)).toBeNull()
    expect(findNews({ ...row, changed_at: null }, NOW)).toBeNull()
    expect(findNews({ ...row, changed_at: '2026-11-22T02:00:00.000Z' }, NOW)).toBeNull()
    expect(findNews({ ...row, changed_at: undefined, price_previous: undefined } as unknown as typeof row, NOW)).toBeNull()
  })
  it('tyst när sänkningen inte syns i hela kronor eller priset har gått upp igen', () => {
    expect(findNews({ ...row, price_current: 218.9 }, NOW)).toBeNull()
    expect(findNews({ ...row, price_current: 239 }, NOW)).toBeNull()
  })
})
