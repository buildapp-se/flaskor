import { useSyncExternalStore } from 'react'
import { storage } from './storage.ts'
import { parseBag, type BagRow } from './unpack.ts'

// Kassen i Packa upp ligger utanför React och inte i usePersisted: uppslag och sparning fortsätter när man lämnar vyn, och
// en vy som stängts skrev annars över kassen, eller lät den som kom tillbaka spara samma flaskor en gång till.

const KEY = 'flaskor.unpack'

interface Bag {
  rows: BagRow[]
  /** Sparningen som pågår, räknad i flaskor. */
  saving: { at: number; of: number } | null
}

const load = () => {
  try {
    return parseBag(storage()?.getItem(KEY) ?? null)
  } catch {
    return []
  }
}

let bag: Bag | null = null
const listeners = new Set<() => void>()

export function readBag(): Bag {
  return (bag ??= { rows: load(), saving: null })
}

function set(next: Bag): void {
  bag = next
  for (const notify of listeners) notify()
}

export function changeBag(fn: (rows: BagRow[]) => BagRow[]): void {
  const rows = fn(readBag().rows)
  try {
    if (rows.length === 0) storage()?.removeItem(KEY)
    else storage()?.setItem(KEY, JSON.stringify(rows))
  } catch {
    /* full lagring: kassen finns kvar tills sidan laddas om */
  }
  set({ ...readBag(), rows })
}

export function setSaving(saving: Bag['saving']): void {
  set({ ...readBag(), saving })
}

/** Utloggning och kontobyte: kassen hör till den som packade den. */
export function dropBag(): void {
  storage()?.removeItem(KEY)
  set({ rows: [], saving: null })
}

function subscribe(notify: () => void): () => void {
  listeners.add(notify)
  return () => listeners.delete(notify)
}

// En annan flik ändrade kassen. Lyssnar alltid, inte bara när kassen syns: annars visade den här fliken senare en kasse som
// redan ställts in, och samma flaskor räknades en gång till.
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) set({ ...readBag(), rows: load() })
  })

export const useBag = (): Bag => useSyncExternalStore(subscribe, readBag)
