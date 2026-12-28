import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dropAllDrafts, dropDraft, dropGuestEdits, editKey, findDraft, newDrafts, newKey, saveDraft } from './draft.ts'

let store: Map<string, string>
beforeEach(() => {
  store = new Map()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  })
  vi.useFakeTimers()
})

describe('utkasten i Ändra och Skriv in själv', () => {
  it('håller isär flaskor, gäst och konto, och försvinner när de släpps', () => {
    saveDraft(editKey(true, 3), 'wine', { note: 'gästens' })
    saveDraft(editKey(false, 3), 'wine', { note: 'kontots' })
    expect(findDraft(editKey(true, 3))?.values).toEqual({ note: 'gästens' })
    dropDraft(editKey(true, 3))
    expect(findDraft(editKey(true, 3))).toBeNull()
    expect(findDraft(editKey(false, 3))?.values).toEqual({ note: 'kontots' })
  })

  it('ett formulär utan ändringar är inget utkast och lämnar inget i lagringen', () => {
    saveDraft('account-1', 'wine', { note: 'x' })
    saveDraft('account-1', 'wine', {})
    expect(store.size).toBe(0)
  })

  it('en ny flaska till skriver inte över den förra, senaste står först', () => {
    vi.setSystemTime('2026-12-28T10:00:00Z')
    saveDraft(newKey(), 'wine', { name: 'Barolo' })
    vi.setSystemTime('2026-12-28T11:00:00Z')
    saveDraft(newKey(), 'beer', { name: 'IPA' })
    saveDraft(editKey(true, 1), 'wine', { name: 'inte ny' })
    expect(newDrafts().map(([, d]) => [d.kind, d.values.name])).toEqual([['beer', 'IPA'], ['wine', 'Barolo']])
  })

  it('när gästens rader rensas går bara deras utkast: numren börjar om', () => {
    saveDraft(editKey(true, 1), 'wine', { note: 'x' })
    saveDraft(editKey(false, 1), 'wine', { note: 'y' })
    saveDraft(newKey(), 'wine', { name: 'Barolo' })
    dropGuestEdits()
    expect(findDraft(editKey(true, 1))).toBeNull()
    expect(findDraft(editKey(false, 1))).not.toBeNull()
    expect(newDrafts()).toHaveLength(1)
    dropAllDrafts()
    expect(store.size).toBe(0)
  })

  it('trasig, spärrad eller full lagring fäller inte formuläret', () => {
    store.set('flaskor.formDrafts', '{trasig')
    expect(newDrafts()).toEqual([])
    store.set('flaskor.formDrafts', 'null')
    expect(findDraft('account-1')).toBeNull()
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => { throw new DOMException('full', 'QuotaExceededError') }, removeItem: () => {} })
    expect(() => saveDraft('account-1', 'wine', { note: 'x' })).not.toThrow()
  })
})
