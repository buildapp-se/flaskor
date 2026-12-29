import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { FatalError, NotFoundError } from '../../shared/errors.ts'
import type { Candidate, Drink, DrinkPatch, Preview } from '../../shared/types.ts'
import { api } from '../api.ts'
import { changeBag, readBag, setSaving, useBag } from '../bag.ts'
import { Locked } from '../components/Locked.tsx'
import { Shelf } from '../components/Shelf.tsx'
import { kr } from '../format.ts'
import { navigate, PATHS } from '../hash.ts'
import { IconMinus, IconPlus } from '../icons.tsx'
import { lookUp } from '../importLookup.ts'
import { patient } from '../patient.ts'
import { findBarcode, looksLikeEan, shrink } from '../scan.ts'
import { currentSession } from '../session.ts'
import { priceOf } from '../sort.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { arrive, bottles, change, face, findRow, newRow, plan, put, settle, splitNumbers, step, toInput, total, wishRow, type BagRow } from '../unpack.ts'
import { Bottle, CandidateList, isCaviste, isVivino } from './Add.tsx'

// Packa upp (2026-12-29): hela kassen från Systembolaget på en skärm. Ett tryck per träff eller önskad flaska, en sparning
// för allt. Reglerna ligger i src/unpack.ts, kassen i src/bag.ts.

const WISHES_SHOWN = 6

const nameOf = ({ name, vintage }: { name: string; vintage: number | null }) => (vintage ? `${name} ${vintage}` : name)

export function Unpack() {
  const { drinks, guest, backend, add, patchMany, remove, setUndo, setWaiting, undo, notice } = useStore()
  const { rows, saving } = useBag()
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState<'search' | 'scan' | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** Står vid knappen man tryckte på, inte uppe vid sökfältet. */
  const [saveError, setSaveError] = useState<string | null>(null)
  /** Inget hittades: vägen vidare är att skriva in flaskan för hand. */
  const [byHand, setByHand] = useState(false)
  /** Träffarna att välja bland. `focus`: tillbaka till fältet efter valet, men inte efter ett foto (tangentbordet hoppar upp). */
  const [found, setFound] = useState<{ candidates: Candidate[]; focus: boolean } | null>(null)
  const [locked, setLocked] = useState(false)
  const [allWishes, setAllWishes] = useState(false)
  const [failed, setFailed] = useState<ReadonlySet<string>>(new Set())
  /** Läses upp av skärmläsare och står under fältet: kassen kan ligga utanför skärmen. */
  const [said, setSaid] = useState('')
  const [done, setDone] = useState<{ ids: number[]; bottles: number } | null>(null)
  const field = useRef<HTMLInputElement>(null)
  const fileInput = useRef<HTMLInputElement>(null)
  const bagHead = useRef<HTMLHeadingElement>(null)
  const doneHead = useRef<HTMLHeadingElement>(null)

  // Rader som inte hann hämtas innan sidan laddades om eller vyn lämnades.
  useEffect(() => {
    for (const row of readBag().rows) if (!row.preview) void fetchRow(row)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => {
    if (done) doneHead.current?.focus()
  }, [done])

  const list = drinks ?? []
  const wished = list.filter((d) => !d.owned)
  const pending = rows.some((r) => !r.preview)
  const sum = total(rows)
  const locking = saving !== null

  function clear() {
    setError(null)
    setSaveError(null)
    setByHand(false)
    setFound(null)
    setLocked(false)
    setSaid('')
    setDone(null)
  }

  function putRow(row: BagRow) {
    changeBag((all) => put(all, row))
    setSaid(S.unpack.added(nameOf(face(row)), findRow(readBag().rows, row)!.count))
    setDone(null)
  }

  function putPreviews(previews: Preview[]) {
    for (const preview of previews) putRow(newRow({ preview, count: Math.max(1, preview.count) }))
    if (previews.length > 1) setSaid(S.unpack.addedMany(previews.reduce((n, p) => n + Math.max(1, p.count), 0)))
  }

  function emptyField() {
    setQuery('')
    field.current?.focus()
  }

  async function fetchRow(row: BagRow) {
    const session = currentSession()
    setFailed((keys) => new Set([...keys].filter((k) => k !== row.key)))
    try {
      const preview = await patient(session, () => api.preview(row.candidate!.number), setWaiting)
      changeBag((all) => arrive(all, row.key, preview))
    } catch {
      if (!session.aborted) setFailed((keys) => new Set([...keys, row.key]))
    }
  }

  function pick(number: string) {
    if (!found) return
    const row = newRow({ candidate: found.candidates.find((c) => c.number === number)! })
    putRow(row)
    // Låg flaskan redan i kassen höjdes antalet på den raden, och den är hämtad eller på väg.
    if (readBag().rows.some((r) => r.key === row.key)) void fetchRow(row)
    setFound(null)
    if (found.focus) emptyField()
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const q = query.trim()
    if (q === '' || busy !== null) return
    clear()
    // Före streckkoden: "7602 2054" är två nummer, inte åtta siffror i rad.
    const numbers = splitNumbers(q)
    if (!numbers && looksLikeEan(q)) return runScan({ ean: q.replace(/\s/g, '') }, true)
    const session = currentSession()
    const ask = <T,>(fn: () => Promise<T>) => patient(session, fn, setWaiting)
    setBusy('search')
    try {
      if (numbers) return await addNumbers(numbers, session)
      if (/^https?:|\w\.\w+\//i.test(q) || /^[\d\s]+$/.test(q)) {
        try {
          putPreviews(isCaviste(q) ? await ask(() => api.previewCaviste(q)) : [await ask(() => (isVivino(q) ? api.previewVivino(q) : api.preview(q.replace(/^[\d\s]+$/, (n) => n.replace(/\s/g, '')))))])
          return emptyField()
        } catch (err) {
          // 400: varken ett nummer eller en länk som går att läsa. Då är det ett namn, som i Lägg till.
          if (!(err instanceof FatalError && err.status === 400)) throw err
        }
      }
      const candidates = await ask(() => api.search(q))
      if (candidates.length > 0) setFound({ candidates, focus: true })
      else notFound(S.search.none)
    } catch (err) {
      if (session.aborted) return
      if (err instanceof NotFoundError) notFound(S.add.notFound)
      else setError(S.add.failed)
    } finally {
      setBusy(null)
    }
  }

  function notFound(text: string) {
    setError(text)
    setByHand(true)
  }

  async function addNumbers(numbers: string[], session: AbortSignal) {
    const missing: string[] = []
    const silent: string[] = []
    const previews: Preview[] = []
    await lookUp(
      numbers.map((nr) => ({ nr })),
      (nr) => patient(session, () => api.preview(nr), setWaiting),
      () => !session.aborted,
      ({ nr }, { status, preview }) => {
        if (preview) previews.push(preview)
        else (status === 'notfound' ? missing : silent).push(nr)
      },
    )
    if (session.aborted) return
    putPreviews(previews)
    // Det som inte kom med står kvar i fältet, så det går att rätta eller söka igen.
    if (missing.length + silent.length === 0) return emptyField()
    setQuery([...missing, ...silent].join(' '))
    const text = [missing.length > 0 && S.unpack.unknown(missing), silent.length > 0 && S.unpack.noAnswer(silent)].filter(Boolean).join(' ')
    if (missing.length > 0) notFound(text)
    else setError(text)
  }

  async function runScan(body: { image?: string; ean?: string }, focus: boolean) {
    if (guest) return setLocked(true)
    const session = currentSession()
    setBusy('scan')
    try {
      const result = await api.scan(body)
      if (session.aborted) return
      if (result.candidates.length > 0) setFound({ candidates: result.candidates, focus })
      else if (result.vivino_url) {
        const preview = await api.previewVivino(result.vivino_url)
        if (session.aborted) return
        putPreviews([preview])
        setQuery('')
      } else notFound(S.unpack.noHit)
    } catch (err) {
      if (session.aborted) return
      if (err instanceof NotFoundError) notFound(body.image ? S.scan.noBottle : S.scan.unknownEan)
      else setError(err instanceof FatalError && err.status === 429 ? S.scan.tooMany : S.scan.failed)
    } finally {
      setBusy(null)
    }
  }

  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    clear()
    setBusy('scan')
    try {
      const [image, ean] = await Promise.all([shrink(file), findBarcode(file)])
      await runScan(ean ? { image, ean } : { image }, false)
    } catch {
      setError(S.scan.failed)
      setBusy(null)
    }
  }

  function count(row: BagRow, by: number) {
    changeBag((all) => step(all, row.key, by))
    const name = nameOf(face(row))
    if (row.count + by > 0) return setSaid(S.unpack.added(name, row.count + by))
    setSaid(S.unpack.removed(name))
    // Knappen som trycktes är borta: tangentbordet fortsätter från kassen, inte från sidans topp.
    bagHead.current?.focus()
  }

  async function save() {
    if (readBag().saving) return
    const session = currentSession()
    const of = bottles(rows)
    clear()
    setSaving({ at: 0, of })
    session.addEventListener('abort', () => setSaving(null), { once: true })
    const created: number[] = []
    /** Hur raderna som fanns såg ut före den första ändringen. */
    const before = new Map<number, DrinkPatch>()
    /** Antalet efter sparningen: Ångra drar av skillnaden, så en flaska som druckits sedan dess inte kommer tillbaka. */
    const after = new Map<number, number>()
    const ids = new Set<number>()
    let saved = 0
    let complete = false
    try {
      // Listan som den är nu: någon annan kan ha köpt eller druckit, och ett förra försök kan ha kommit fram utan svar.
      const now: Drink[] = await patient(session, () => backend.listDrinks(), setWaiting)
      const { left, landed } = settle(rows, now)
      changeBag(() => left)
      for (const l of landed) {
        if (!before.has(l.id)) before.set(l.id, l.before)
        after.set(l.id, now.find((d) => d.id === l.id)!.count)
        ids.add(l.id)
        saved += l.count
      }
      for (const s of plan(left, now)) {
        const { drink } = s
        const keys = new Set(s.rows.map((r) => r.key))
        const mark = (sent: Omit<NonNullable<BagRow['sent']>, 'n'>) => changeBag((all) => all.map((r) => (keys.has(r.key) ? { ...r, sent: { ...sent, n: r.count } } : r)))
        setSaving({ at: saved + s.count, of })
        if (drink) {
          const c = change({ ...s, drink })
          mark({ id: drink.id, count: c.patch.count!, before: c.before })
          // Med owned är antalet bestämt; annars läggs skillnaden på, så någon annans tryck på samma flaska står kvar.
          const result = await patchMany([[drink.id, c.patch, drink.owned ? drink.count : undefined]])
          session.throwIfAborted()
          if (!result.saved.includes(drink.id)) throw new FatalError(`drink ${drink.id} was not saved`)
          if (!before.has(drink.id)) before.set(drink.id, c.before)
          after.set(drink.id, c.patch.count!)
          ids.add(drink.id)
        } else {
          mark({ id: null, count: s.count, before: {} })
          const row = await patient(session, () => add(toInput(s), s.rows[0]!.key), setWaiting)
          created.push(row.id)
          ids.add(row.id)
        }
        changeBag((all) => all.filter((r) => !keys.has(r.key)))
        saved += s.count
      }
      complete = true
    } catch {
      // Utloggad eller nytt konto: ingen ångra-rad och inget meddelande i nästa session.
      if (session.aborted) return
      setSaveError(saved > 0 ? S.unpack.partial(saved, of) : S.unpack.nothing)
    }
    setSaving(null)
    if (saved > 0) {
      let changes = [...before]
      let added = created
      let retry = false
      setUndo(S.unpack.undo(saved), async () => {
        if (changes.length > 0) {
          // Vid ett nytt försök är antalet bestämt: skillnaden kan redan vara avdragen, fast svaret kom bort.
          const { saved: back, done: all } = await patchMany(changes.map(([id, b]) => [id, b, retry || b.owned !== undefined ? undefined : after.get(id)]))
          retry = true
          changes = all ? [] : changes.filter(([id]) => !back.includes(id))
          if (!all) return false
        }
        if (added.length > 0) {
          const gone = new Set(await remove(added))
          added = added.filter((id) => !gone.has(id))
        }
        if (added.length > 0) return false
        setDone(null)
        return true
      })
    }
    if (complete) setDone({ ids: [...ids], bottles: saved })
  }

  const shelf = done && list.filter((d) => done.ids.includes(d.id))
  const onlySpirits = shelf !== null && shelf.length > 0 && shelf.every((d) => d.kind === 'spirit')

  return (
    <div className={undo !== null || notice !== null ? 'fl-unpack fl-unpack--raised' : 'fl-unpack'}>
      <div className="fl-head">
        <h1>{S.unpack.title}</h1>
      </div>

      {done && (
        <section className="fl-unpack__done">
          <h2 className="fl-title" ref={doneHead} tabIndex={-1}>
            {S.unpack.done(done.bottles)}
          </h2>
          <Shelf rows={shelf!} />
          <div className="fl-unpack__next">
            <button className="fl-btn fl-btn--primary" type="button" onClick={() => navigate(onlySpirits ? PATHS.bar : PATHS.cellar)}>
              {onlySpirits ? S.unpack.toBar : S.unpack.toCellar}
            </button>
            <button
              className="fl-btn fl-btn--secondary"
              type="button"
              onClick={() => {
                clear()
                requestAnimationFrame(() => field.current?.focus())
              }}
            >
              {S.unpack.again}
            </button>
          </div>
        </section>
      )}

      {!done && (
        <div className="fl-unpack__cols">
          <div className="fl-unpack__find">
            <p className="fl-muted">{S.unpack.lead}</p>
            <form className="fl-unpack__form" onSubmit={submit}>
              {/* Ingen autofokus på pekskärm: tangentbordet skulle dölja Önskelistan. */}
              <input ref={field} className="fl-input" inputMode="search" enterKeyHint="search" aria-label={S.unpack.field} placeholder={S.unpack.field} value={query} disabled={locking} autoFocus={matchMedia('(pointer: fine)').matches} onChange={(e) => setQuery(e.target.value)} />
              <button className="fl-btn fl-btn--secondary" type="submit" disabled={busy !== null || locking}>
                {busy === 'search' ? S.unpack.fetching : S.unpack.search}
              </button>
              <button className="fl-btn fl-btn--secondary fl-unpack__photo" type="button" disabled={busy !== null || locking} onClick={() => (guest ? setLocked(true) : fileInput.current?.click())}>
                {busy === 'scan' ? S.scan.scanning : S.scan.button}
              </button>
              <input ref={fileInput} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
            </form>
            <p className="fl-small fl-muted fl-unpack__said" role="status">
              {said}
            </p>
            {error && (
              <div className="fl-error" role="alert">
                {error}
                {byHand && (
                  <a className="fl-unpack__byhand" href={PATHS.add}>
                    {S.unpack.byHand}
                  </a>
                )}
              </div>
            )}
            {locked && <Locked reason="scan" onClose={() => setLocked(false)} />}

            {found && (
              <section className="fl-card fl-add__card">
                <h2 className="fl-label">{S.unpack.pick}</h2>
                <CandidateList candidates={found.candidates} disabled={locking} onPick={pick} />
                <button type="button" className="fl-textbtn" onClick={() => setFound(null)}>
                  {S.unpack.close}
                </button>
              </section>
            )}

            {wished.length > 0 && (
              <section className="fl-stack-8">
                <h2 className="fl-title">{S.unpack.wishes}</h2>
                <div className="fl-scan__list fl-unpack__wishes">
                  {(allWishes ? wished : wished.slice(0, WISHES_SHOWN)).map((d) => (
                    <Wish key={d.id} drink={d} inBag={findRow(rows, wishRow(d))?.count ?? 0} disabled={locking} onPick={() => { clear(); putRow(wishRow(d)) }} />
                  ))}
                </div>
                {!allWishes && wished.length > WISHES_SHOWN && (
                  <button type="button" className="fl-textbtn" onClick={() => setAllWishes(true)}>
                    {S.unpack.allWishes(wished.length)}
                  </button>
                )}
              </section>
            )}
          </div>

          <section className="fl-bag" aria-labelledby="fl-bag">
            <h2 className="fl-title fl-bag__head" id="fl-bag" ref={bagHead} tabIndex={-1}>
              {S.unpack.bag}
            </h2>
            {rows.length === 0 && <p className="fl-muted fl-bag__empty">{S.unpack.empty}</p>}
            {rows.length > 0 && (
              <ul className="fl-bag__rows">
                {rows.map((row) => (
                  <BagLine key={row.key} row={row} disabled={locking} failed={failed.has(row.key)} status={statusOf(row, list)} onCount={(by) => count(row, by)} onRetry={() => void fetchRow(row)} />
                ))}
              </ul>
            )}
            {rows.length > 0 && (
              <div className="fl-bag__bar">
                {saveError && (
                  <div className="fl-error" role="alert">
                    {saveError}
                  </div>
                )}
                {sum !== null && <span className="fl-amount">{kr(sum)}</span>}
                {/* Väntar in sökningen: en flaska som läggs på en rad som just skrivs försvann annars med raden. */}
                <button className="fl-btn fl-btn--primary" type="button" disabled={locking || pending || busy !== null} onClick={() => void save()}>
                  {saving ? S.unpack.saving(saving.at, saving.of) : S.unpack.save(bottles(rows))}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}

/** Vart raden är på väg, räknat som när den sparas. */
function statusOf(row: BagRow, drinks: Drink[]): string {
  if (!row.preview) return S.unpack.fetching
  const { drink } = plan([row], drinks)[0]!
  if (drink) return drink.owned ? S.unpack.more(drink.count + row.count) : S.unpack.wished
  return row.preview.kind === 'spirit' ? S.unpack.toBar : S.unpack.toCellar
}

function Wish({ drink, inBag, disabled, onPick }: { drink: Drink; inBag: number; disabled: boolean; onPick: () => void }) {
  const price = priceOf(drink)
  return (
    <button type="button" className="fl-scan__item" disabled={disabled} onClick={onPick}>
      <Bottle url={drink.image_url} drink={drink} size="md" />
      <span className="fl-scan__text">
        <span className="fl-scan__name">{nameOf(drink)}</span>
        <span className="fl-small fl-muted">{price !== null && kr(price)}</span>
      </span>
      {inBag > 0 ? <span className="fl-unpack__inbag">{S.unpack.inBag(inBag)}</span> : <IconPlus />}
    </button>
  )
}

function BagLine({ row, status, failed, disabled, onCount, onRetry }: { row: BagRow; status: string; failed: boolean; disabled: boolean; onCount: (by: number) => void; onRetry: () => void }) {
  const f = face(row)
  const name = nameOf(f)
  return (
    <li className="fl-bag__row">
      <Bottle url={f.image_url} drink={f} size="md" />
      <div className="fl-bag__text">
        <span className="fl-bag__name">{name}</span>
        {failed && !row.preview ? (
          <>
            <span className="fl-error">{S.unpack.failed}</span>
            <span>
              <button type="button" className="fl-textbtn" disabled={disabled} aria-label={S.unpack.retryOne(name)} onClick={onRetry}>
                {S.unpack.retry}
              </button>
              <button type="button" className="fl-textbtn" disabled={disabled} aria-label={S.unpack.removeOne(name)} onClick={() => onCount(-row.count)}>
                {S.unpack.remove}
              </button>
            </span>
          </>
        ) : (
          <span className="fl-small fl-muted">
            {f.price !== null && `${kr(f.price)} · `}
            {status}
          </span>
        )}
      </div>
      <div className="fl-stepper fl-stepper--touch fl-bag__count">
        <button type="button" disabled={disabled} aria-label={row.count === 1 ? S.unpack.removeOne(name) : S.unpack.fewer(name)} onClick={() => onCount(-1)}>
          <IconMinus />
        </button>
        <span className="fl-nums">{row.count}</span>
        <button type="button" disabled={disabled} aria-label={S.unpack.oneMore(name)} onClick={() => onCount(1)}>
          <IconPlus />
        </button>
      </div>
    </li>
  )
}
