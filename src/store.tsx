import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { FatalError, NotFoundError, TransientError, UnauthorizedError } from '../shared/errors.ts'
import type { Drink, DrinkInput, DrinkPatch, ImportItem } from '../shared/types.ts'
import { api } from './api.ts'
import { latest } from './latest.ts'
import { ImportAbortedError, importItems, localBackend, localDrinks, localSaves, restorable, type Backend } from './local.ts'
import { patient } from './patient.ts'
import { addRow, putRow } from './rows.ts'
import { currentSession, during, endSession, SessionEndedError } from './session.ts'
import { S } from './strings.ts'
import { writeGuard } from './writeGuard.ts'

// Servern är sanningen, klienten cachar senaste hämtning (beslut 11). Skrivningar går direkt till Workern.
const CACHE_KEY = 'flaskor.drinks'
/** Ångra-raden (BACKLOG 40) lever så här länge efter en import eller en massåtgärd. Bara i minnet: en omladdning tar bort den. */
const UNDO_MS = 10 * 60 * 1000

export interface Store {
  /** Gästläget (2026-09-15): allt sparas i webbläsaren, se src/local.ts. */
  guest: boolean
  /** Där rader och avsmakningar läses och skrivs: Workern, eller localStorage för en gäst. */
  backend: Backend
  /** Till inloggningen. Bara meningsfull för en gäst; en inloggad är redan där. */
  signIn(): void
  /** Påminnelsen efter en lokal sparning, eller null. */
  notice: string | null
  dismissNotice(): void
  drinks: Drink[] | null
  error: string | null
  reload(): Promise<unknown>
  /** Ger falskt när ändringen inte gick att spara: listan står då som den är sparad, och felet visas överst. */
  patch(id: number, patch: DrinkPatch): Promise<boolean>
  /** Flera rader i en rendering: massåtgärderna. Ger id:na som sparades, och om alla är klara (en rad som någon annan tagit bort räknas som klar). Med ett tredje värde är antalet en ändring från det. En per rad ritade om hela tabellen per rad (200 rader 11 s, scenariojakten 2026-11-25). */
  patchMany(changes: Array<[id: number, patch: DrinkPatch, countFrom?: number]>): Promise<{ saved: number[]; done: boolean }>
  /** `once`: samma nyckel vid ett nytt försök, så ett svar som kom bort inte ger en dubblett. */
  add(input: DrinkInput, once?: string): Promise<Drink>
  refresh(id: number): Promise<void>
  /** Ger id:na som är borta från servern: bryts en massborttagning får Ångra bara lägga tillbaka dem, annars blir resten dubbletter. */
  remove(id: number | number[]): Promise<number[]>
  /** Raden överst medan en stor ändring väntar ut serverns minuttak (src/patient.ts). */
  setWaiting(waiting: boolean): void
  /** Texten på ångra-raden, eller null när det inte finns något att ångra. */
  undo: string | null
  /** Ångringen pågår. */
  undoing: boolean
  /** `run` svarar sant när allt är tillbaka. Annars står Ångra kvar, och ett nytt tryck ska göra resten. */
  setUndo(label: string, run: () => Promise<boolean>): void
  runUndo(): Promise<void>
  dismissUndo(): void
}

/** Raden är redan borttagen, av en annan enhet eller ett försök vars svar kom bort. Resten av en massåtgärd ska inte stanna för det. */
function ifGone(err: unknown): null {
  if (err instanceof NotFoundError) return null
  throw err
}

const StoreContext = createContext<Store | null>(null)

function readCache(): Drink[] | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    return raw ? (JSON.parse(raw) as Drink[]) : null
  } catch {
    return null
  }
}

function writeCache(list: Drink[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(list))
  } catch {
    /* cachen är en bekvämlighet, inte ett krav */
  }
}

/** Påminnelsen visas efter första sparningen och sedan var femte, så den märks utan att bli brus. */
const remindAt = (saves: number) => saves === 1 || saves % 5 === 0

export function StoreProvider({ onLocked, children, guest = false, onSignIn = () => {} }: { onLocked: () => void; children: ReactNode; guest?: boolean; onSignIn?: () => void }) {
  const backend: Backend = guest ? localBackend : api
  // En gäst har ingen servercache: localStorage är källan, och den går att läsa direkt.
  const [drinks, setDrinks] = useState<Drink[] | null>(() => (guest ? localDrinks() : readCache()))
  const [notice, setNotice] = useState<string | null>(null)
  useEffect(() => {
    if (notice === null) return
    const timer = setTimeout(() => setNotice(null), 10_000)
    return () => clearTimeout(timer)
  }, [notice])
  const [error, setError] = useState<string | null>(null)
  const [undo, setUndoLabel] = useState<string | null>(null)
  const [startPatch] = useState(() => latest<number>())
  const [guard] = useState(writeGuard)
  /** Raderna som de senast bekräftats: dit går listan tillbaka när en ändring inte gick att spara och inte heller att ladda om. */
  const confirmed = useRef(drinks ?? [])
  const undoFn = useRef<(() => Promise<boolean>) | null>(null)
  const [undoing, setUndoing] = useState(false)
  /** En ändring gick inte att spara och listan inte att hämta: antalet på skärmen kan vara från före den. */
  const doubt = useRef(false)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const keep = useCallback(
    (list: Drink[]) => {
      confirmed.current = list
      doubt.current = false
      setDrinks(list)
      if (!guest) writeCache(list)
    },
    [guest],
  )

  /** Ändrar listan utifrån dess senaste värde, aldrig ett gammalt: flera anrop i rad (massåtgärder) ska inte skriva över varandra. */
  const mutate = useCallback((fn: (list: Drink[]) => Drink[]) => {
    setDrinks((list) => {
      const next = fn(list ?? [])
      if (!guest) writeCache(next)
      return next
    })
  }, [guest])

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof SessionEndedError) return
      if (err instanceof UnauthorizedError) {
        onLocked()
        return
      }
      setError(err instanceof Error && err.name === 'TransientError' ? S.error.offline : S.error.generic)
    },
    [onLocked],
  )

  const reload = useCallback(async () => {
    try {
      const session = currentSession()
      keep(await guard.read(() => during(session, () => backend.listDrinks())))
      setError(null)
      return true
    } catch (err) {
      // Minuttaket är nått av något som redan väntar ut det och säger det: låt den texten stå, listan hämtas om senare.
      if (err instanceof FatalError && err.status === 429) setError((e) => e ?? S.error.generic)
      else fail(err)
      return false
    }
  }, [keep, fail, backend, guard])

  /**
   * En nekad skrivning: listan laddas om, och felet sätts efteråt eftersom en lyckad omladdning tar bort det.
   * `landed` frågar den nya listan om skrivningen kom fram ändå (bara svaret kom bort): då är det inget fel, och svaret är sant.
   */
  const recover = useCallback(
    async (err: unknown, landed: (list: Drink[]) => boolean = () => false): Promise<boolean> => {
      if (err instanceof SessionEndedError) return false
      const session = currentSession()
      const reloaded = await reload()
      if (session.aborted) return false
      if (reloaded && err instanceof TransientError && landed(confirmed.current)) return true
      if (!reloaded) {
        doubt.current = true
        mutate(() => confirmed.current)
      }
      fail(err)
      return false
    },
    [reload, fail, mutate],
  )

  const setWaiting = useCallback((waiting: boolean) => setError((e) => (waiting ? S.error.waiting : e === S.error.waiting ? null : e)), [])

  // Hämta om vid start och varje gång fliken får fokus igen: två användare delar listan (beslut 2, 11).
  useEffect(() => {
    void reload()
    let last = -Infinity
    const onVisible = () => {
      // Ett flikbyte ger både visibilitychange och focus: en hämtning räcker.
      if (document.visibilityState !== 'visible' || performance.now() - last < 1000) return
      last = performance.now()
      void reload()
    }
    const onOnline = () => void reload()
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('focus', onVisible)
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('online', onOnline)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('focus', onVisible)
    }
  }, [reload])

  // Allt som startats här hör till det här kontot (src/session.ts).
  useEffect(() => endSession, [])

  /** Radens svar från servern. `show` är falskt för ett äldre svar än radens senaste ändring. */
  const replace = useCallback(
    (row: Drink, show = true, put = putRow) => {
      confirmed.current = put(confirmed.current, row)
      if (show) mutate((list) => put(list, row))
      // Servern svarar igen.
      setError((e) => (e === S.error.offline ? null : e))
    },
    [mutate],
  )

  const dismissUndo = useCallback(() => {
    if (undoTimer.current) clearTimeout(undoTimer.current)
    undoTimer.current = null
    undoFn.current = null
    setUndoLabel(null)
  }, [])

  const store = useMemo<Store>(
    () => ({
      guest,
      backend,
      signIn: onSignIn,
      notice,
      dismissNotice: () => setNotice(null),
      drinks,
      error,
      reload,
      async patch(id, patch) {
        // Optimistiskt: raden ändras direkt, servern bekräftar eller listan laddas om.
        mutate((list) => list.map((d) => (d.id === id ? { ...d, ...patch } : d)))
        // Bara svaret på den senaste ändringen: ett äldre bär ett antal från före nästa tryck, och trycket efter räknade då från det.
        const isLatest = startPatch(id)
        try {
          const session = currentSession()
          // Antalet som en ändring från det som syns. Med owned är det ett bestämt antal (Köpt, önskelistan igen).
          // shortcut: efter ett obekräftat försök skickas antalet som det är, annars räknas samma tryck två gånger; en nyckel per tryck löser det om det märks.
          const from = patch.count === undefined || patch.owned !== undefined || doubt.current ? undefined : drinks?.find((d) => d.id === id)?.count
          const row = await guard.write(() => during(session, () => backend.patchDrink(id, patch, from)))
          replace(row, isLatest())
          return true
        } catch (err) {
          return recover(err, (list) => list.some((d) => d.id === id && Object.entries(patch).every(([k, v]) => d[k as keyof Drink] === v)))
        }
      },
      async patchMany(changes) {
        const session = currentSession()
        const byId = new Map(changes.map(([id, p]) => [id, p]))
        mutate((list) => list.map((d) => (byId.has(d.id) ? { ...d, ...byId.get(d.id) } : d)))
        const rows = new Map<number, Drink>()
        const newest = new Map<number, () => boolean>()
        const gone = new Set<number>()
        const without = (list: Drink[]) => list.filter((d) => !gone.has(d.id))
        try {
          await guard.write(async () => {
            for (const [id, p, from] of changes) {
              const row = await patient(
                session,
                () => {
                  newest.set(id, startPatch(id))
                  return backend.patchDrink(id, p, from)
                },
                setWaiting,
              ).catch(ifGone)
              if (row === null) {
                gone.add(id)
                continue
              }
              rows.set(id, row)
              replace(row, false)
            }
          })
          // En rad som ändrats igen medan resten väntade behåller den ändringen.
          const current = [...rows.values()].filter((row) => newest.get(row.id)!())
          confirmed.current = without(confirmed.current)
          mutate((list) => without(current.reduce(putRow, list)))
        } catch (err) {
          await recover(err)
        }
        return { saved: [...rows.keys()], done: rows.size + gone.size === byId.size }
      },
      async add(input, once) {
        const session = currentSession()
        const row = await guard.write(() => during(session, () => backend.createDrink(input, once)))
        replace(row, true, addRow)
        if (guest && remindAt(localSaves())) setNotice(S.guest.saved)
        return row
      },
      async refresh(id) {
        try {
          if (guest) throw new Error('refresh requires an account')
          replace(await during(currentSession(), () => api.refreshDrink(id)))
        } catch (err) {
          fail(err)
        }
      },
      async remove(ids) {
        const session = currentSession()
        // Raderna försvinner direkt; misslyckas servern laddas listan om och raderna kommer tillbaka.
        const gone = new Set([ids].flat())
        const drop = () => mutate((list) => list.filter((d) => !gone.has(d.id)))
        const removed: number[] = []
        drop()
        try {
          await guard.write(async () => {
            for (const id of gone) {
              await patient(session, () => backend.deleteDrink(id), setWaiting).catch(ifGone)
              removed.push(id)
              confirmed.current = confirmed.current.filter((d) => d.id !== id)
            }
          })
          // Igen: fliken kan ha hämtat om listan medan en stor borttagning väntade.
          drop()
        } catch (err) {
          const tried = [...gone][removed.length]!
          const landed = (list: Drink[]) => !list.some((d) => d.id === tried)
          const complete = await recover(err, (list) => landed(list) && removed.length + 1 === gone.size)
          // Svaret kom bort men raden är borta: den ska med i Ångra.
          if (complete || (err instanceof TransientError && !doubt.current && !session.aborted && landed(confirmed.current))) removed.push(tried)
        }
        return removed
      },
      setWaiting,
      undo,
      undoing,
      setUndo(label, run) {
        dismissUndo()
        undoFn.current = run
        setUndoLabel(label)
        undoTimer.current = setTimeout(dismissUndo, UNDO_MS)
      },
      async runUndo() {
        const fn = undoFn.current
        if (!fn || undoing) return
        const session = currentSession()
        if (undoTimer.current) clearTimeout(undoTimer.current)
        setUndoing(true)
        try {
          const done = await fn()
          if (session.aborted) return
          if (done) {
            if (undoFn.current === fn) dismissUndo()
            await reload()
          }
        } catch (err) {
          await recover(err)
        } finally {
          setUndoing(false)
          // Gick det inte står Ångra kvar, i tio nya minuter.
          if (undoFn.current === fn) undoTimer.current = setTimeout(dismissUndo, UNDO_MS)
        }
      },
      dismissUndo,
    }),
    [guest, backend, onSignIn, notice, drinks, error, reload, replace, fail, recover, setWaiting, mutate, undo, undoing, dismissUndo, startPatch, guard],
  )

  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>
}

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore outside StoreProvider')
  return store
}

/** Massåtgärder ur tabellen (BACKLOG 40), delade mellan Källaren och Barskåpet. Båda med ångra i tio minuter. */
export function useBulkActions() {
  const { patchMany, remove, setUndo, setWaiting, reload, guest, backend } = useStore()
  async function removeMany(rows: Drink[]): Promise<unknown> {
    const session = currentSession()
    let items: ImportItem[]
    try {
      items = await restorable(rows, backend, setWaiting)
    } catch {
      if (session.aborted) return
      // Loggen gick inte att läsa: ta inte bort något som inte går att ångra. Omladdningen säger om servern är nere.
      return reload()
    }
    const removed = new Set(await remove(rows.map((d) => d.id)))
    if (removed.size === 0 || session.aborted) return
    let back = items.filter((_, i) => removed.has(rows[i]!.id))
    const op = crypto.randomUUID()
    setUndo(S.undo.removed(removed.size), async () => {
      try {
        await importItems(back, guest, undefined, setWaiting, undefined, op)
        return true
      } catch (err) {
        if (!(err instanceof ImportAbortedError)) throw err
        // Nästa tryck skickar resten.
        back = back.slice(err.sent)
        throw err.cause
      }
    })
  }
  async function rewishMany(rows: Drink[]) {
    const session = currentSession()
    const moved = new Set((await patchMany(rows.map((d) => [d.id, { owned: false, count: 0, open_level: null }]))).saved)
    if (moved.size === 0 || session.aborted) return
    const back = rows.filter((d) => moved.has(d.id))
    setUndo(S.undo.rewished(moved.size), async () => (await patchMany(back.map((d) => [d.id, { owned: true, count: d.count, open_level: d.open_level }]))).done)
  }
  return { removeMany, rewishMany }
}
