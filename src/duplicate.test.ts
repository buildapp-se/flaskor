import { describe, expect, it } from 'vitest'
import type { Preview } from '../shared/types.ts'
import { findDuplicate } from './duplicate.ts'
import { blankDrink } from './local.ts'

const row = (id: number, over: object) => ({ ...blankDrink('wine'), id, ...over })
const preview = (over: object): Preview => {
  const { id: _i, household_id: _h, created_at: _c, updated_at: _u, last_drunk_on: _l, last_rating: _r, tasting_count: _t, ...rest } = row(0, over)
  return rest
}

describe('dubblett när en flaska läggs till (2026-12-03)', () => {
  const sb = { name: 'Barolo', producer: 'Colla', vintage: 2021, source_kind: 'systembolaget', source_id: '7562401' }
  it('samma artikelnummer och årgång, även när namnet skrivits om', () => {
    expect(findDuplicate(preview(sb), [row(1, { ...sb, name: 'Min Barolo', owned: true, count: 2 })])?.id).toBe(1)
  })
  it('samma namn och producent utan nummer, oavsett versaler och mellanslag', () => {
    expect(findDuplicate(preview({ name: ' barolo ', producer: 'COLLA', vintage: 2021 }), [row(1, { ...sb })])?.id).toBe(1)
    expect(findDuplicate(preview({ name: 'Absolut', kind: 'spirit' }), [row(1, { name: 'absolut', kind: 'spirit' })])?.id).toBe(1)
  })
  it('annan årgång, annan producent eller annan typ är en egen rad', () => {
    expect(findDuplicate(preview(sb), [row(1, { ...sb, vintage: 2019 })])).toBeNull()
    expect(findDuplicate(preview({ name: 'Barolo', producer: 'Annan', vintage: 2021 }), [row(1, sb)])).toBeNull()
    expect(findDuplicate(preview({ name: 'Barolo', producer: 'Colla', vintage: 2021, kind: 'spirit' }), [row(1, sb)])).toBeNull()
    expect(findDuplicate(preview(sb), [])).toBeNull()
  })
  it('Cavistes lådnummer delas av flera viner och räcker inte', () => {
    const box = { source_kind: 'caviste', source_id: 'CAV0143', vintage: 2022 }
    expect(findDuplicate(preview({ ...box, name: 'Brouilly' }), [row(1, { ...box, name: 'Chablis' })])).toBeNull()
    expect(findDuplicate(preview({ ...box, name: 'Brouilly' }), [row(1, { ...box, name: 'Brouilly' })])?.id).toBe(1)
  })
  it('ägd rad före önskelistan, flest flaskor först', () => {
    const rows = [row(1, { ...sb, owned: false }), row(2, { ...sb, owned: true, count: 0 }), row(3, { ...sb, owned: true, count: 4 })]
    expect(findDuplicate(preview(sb), rows)?.id).toBe(3)
    expect(findDuplicate(preview(sb), rows.slice(0, 2))?.id).toBe(2)
  })
})
