import type { Kind } from '../shared/types.ts'
import { storage } from './storage.ts'

// Påbörjade formulär (Ändra och Skriv in själv) överlever en omladdning (2026-12-28) och erbjuds tillbaka i samma vy.
// De försvinner när flaskan sparats eller när man slänger dem. Utloggning och kontobyte tar bort dem, som importutkastet.

const KEY = 'flaskor.formDrafts'

export interface FormDraft {
  kind: Kind
  /** När det senast skrevs i formuläret, ISO. */
  at: string
  /** Bara fälten som skiljer sig från raden, som text: det andra hunnit ändra i övriga fält står kvar. */
  values: Record<string, string>
}
type Drafts = Record<string, FormDraft>

/** Läses om varje gång: en annan flik kan ha sparat ett eget utkast. */
function read(): Drafts {
  try {
    return (JSON.parse(storage()?.getItem(KEY) ?? '{}') as Drafts | null) ?? {}
  } catch {
    return {}
  }
}

function write(drafts: Drafts): void {
  try {
    if (Object.keys(drafts).length === 0) storage()?.removeItem(KEY)
    else storage()?.setItem(KEY, JSON.stringify(drafts))
  } catch {
    /* full lagring: formuläret fungerar som förut, utan utkast */
  }
}

/** Gästens flaskor har egna nummer, så ett utkast för gästens flaska 3 hör inte till kontots flaska 3. */
export const editKey = (guest: boolean, id: number) => `${guest ? 'guest' : 'account'}-${id}`
/** Varje ny flaska får ett eget utkast, så en påbörjad till inte skriver över den förra. */
export const newKey = () => `new-${crypto.randomUUID()}`

export function findDraft(key: string): FormDraft | null {
  return read()[key] ?? null
}

/** Påbörjade nya flaskor, senaste först. */
export function newDrafts(): Array<[string, FormDraft]> {
  return Object.entries(read())
    .filter(([key]) => key.startsWith('new-'))
    .sort(([, a], [, b]) => b.at.localeCompare(a.at))
}

export function saveDraft(key: string, kind: Kind, values: Record<string, string>): void {
  const { [key]: _old, ...rest } = read()
  write(Object.keys(values).length === 0 ? rest : { ...rest, [key]: { kind, at: new Date().toISOString(), values } })
}

export function dropDraft(key: string): void {
  const { [key]: _gone, ...rest } = read()
  write(rest)
}

/** Gästens rader är borta och numren börjar om: ett kvarglömt utkast hade hamnat på fel flaska. */
export function dropGuestEdits(): void {
  write(Object.fromEntries(Object.entries(read()).filter(([key]) => !key.startsWith('guest-'))))
}

export function dropAllDrafts(): void {
  storage()?.removeItem(KEY)
}
