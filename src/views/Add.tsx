import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type SyntheticEvent } from 'react'
import { FatalError, NotFoundError } from '../../shared/errors.ts'
import type { Candidate, Drink, DrinkPatch, Kind, LabelGuess, Preview, ScanResult } from '../../shared/types.ts'
import { windowState } from '../../shared/window.ts'
import { api } from '../api.ts'
import { useBag } from '../bag.ts'
import type { BottleSubject } from '../bottleLook.ts'
import { DraftOffer } from '../components/DraftOffer.tsx'
import { DrawnBottle } from '../components/DrawnBottle.tsx'
import { Locked } from '../components/Locked.tsx'
import { Pill } from '../components/Pill.tsx'
import { Rating } from '../components/Rating.tsx'
import { dropDraft, findDraft, newDrafts, newKey, saveDraft } from '../draft.ts'
import { findDuplicate } from '../duplicate.ts'
import { checkedAt, dateShort, isYear, kr, pct, volume } from '../format.ts'
import { detailPath, navigate, PATHS } from '../hash.ts'
import { blankDrink } from '../local.ts'
import { findBarcode, looksLikeEan, shrink } from '../scan.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { bottles } from '../unpack.ts'
import { EditForm } from './Detail.tsx'

// Lägg till (design §3 "Lägg till mobil"): fält, förhandsvisning, förifyllt fönster, två sparknappar.
// Vägar in: Systembolagets nummer eller länk, en Vivino-länk, "Skriv in själv" med formuläret från Ändra (2026-09-06),
// och "Fota flaskan" eller streckkodens siffror (2026-09-08, BACKLOG 37): Workern gissar flaskan och ger upp till tre
// Systembolagskandidater att välja bland, sedan samma förhandsvisning som för ett artikelnummer.
// Desktop saknar artboard: samma innehåll i en kolumn på 560 px. Bokfört i HANDOFF §Val tagna åt Patrik.

const blank = blankDrink

/** Formuläret förifyllt med det som lästes från flaskan, när ingen Systembolagsträff passade. */
function fromGuess(g: LabelGuess): Drink {
  const base = blank(g.kind)
  return { ...base, name: g.name, producer: g.producer, vintage: g.vintage, volume_ml: g.volume_ml, alcohol: g.alcohol, category: g.category ?? base.category }
}

/** "Producent Namn", utan att upprepa producenten när namnet redan bär den. */
function describe(g: LabelGuess): string {
  const name = g.producer && !g.name.toLowerCase().includes(g.producer.toLowerCase()) ? `${g.producer} ${g.name}` : g.name
  return g.vintage ? `${name} ${g.vintage}` : name
}

export function isVivino(q: string): boolean {
  return /vivino\.com\//i.test(q)
}

export function isCaviste(q: string): boolean {
  return /caviste\.se\//i.test(q)
}

export function Add({ q: asked = '' }: { q?: string }) {
  const { add, guest, drinks, patch } = useStore()
  const packed = bottles(useBag().rows)
  // Från Sipdecks inköpshjälp (ADR 0001): söket körs direkt, och produkten väljs här innan något sparas.
  useEffect(() => {
    if (asked.trim() !== '') void searchByName(asked.trim())
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  /** Gästen tryckte på något som kräver konto (2026-09-15). */
  const [locked, setLocked] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState(asked)
  /** Rutan ändrad sedan senaste hämtningen: då behövs Hämta igen, också ovanför en förhandsvisning. */
  const [typed, setTyped] = useState(false)
  const [preview, setPreview] = useState<Preview | null>(null)
  const [fetchedAt, setFetchedAt] = useState<string | null>(null)
  const [editingWindow, setEditingWindow] = useState(false)
  const [busy, setBusy] = useState<'fetch' | 'scan' | 'search' | 'save' | null>(null)
  const [error, setError] = useState<string | null>(null)
  /** "Skriv in själv": raden formuläret utgår från, tom eller förifylld från en skanning. */
  const [manual, setManual] = useState<Drink | null>(null)
  /** Utkastet bakom formuläret och bakom förhandsvisningen som kom ur det, tills flaskan sparats. */
  const [draftKey, setDraftKey] = useState<string | null>(null)
  const [, redraw] = useState(0)
  const [scan, setScan] = useState<ScanResult | null>(null)
  /** Träffar på ett fritextnamn hos Systembolaget (BACKLOG P3, 2026-09-09). */
  const [found, setFound] = useState<Candidate[] | null>(null)
  /** Vinerna i en Caviste-låda, att välja ur (beslut 6). */
  const [box, setBox] = useState<Preview[] | null>(null)
  /** Flaskan användaren valt att spara trots att den redan finns ("Spara ändå"). En annan flaska varnar på nytt. */
  const [dupOk, setDupOk] = useState<string | null>(null)

  /** Nyckeln för flaskan i förhandsvisningen: samma vid ett nytt försök, ny för en annan flaska. */
  const once = useRef({ bottle: '', key: '' })

  function openManual(drink: Drink, key = newKey()) {
    setDraftKey(key)
    setManual(drink)
  }

  /** Drickfönstret i förhandsvisningen. Kom den ur Skriv in själv hör ändringen till samma utkast. */
  function editWindow(field: 'drink_from' | 'drink_to', text: string) {
    if (!preview) return
    setPreview({ ...preview, [field]: text === '' ? null : Number(text) })
    if (draftKey) saveDraft(draftKey, preview.kind, { ...findDraft(draftKey)?.values, [field]: text })
  }

  function reset() {
    setDraftKey(null)
    setError(null)
    setPreview(null)
    setManual(null)
    setScan(null)
    setFound(null)
    setBox(null)
  }

  async function fetchPreview(event: FormEvent) {
    event.preventDefault()
    const q = query.trim()
    if (q === '') return
    setTyped(false)
    if (looksLikeEan(q)) return runScan({ ean: q.replace(/\s/g, '') })
    // Rena bokstäver är ett namn: sök direkt. Med siffror i får /api/systembolaget försöka först och
    // namnsöket ta vid på 400, så "Absolut 100" fungerar utan att vi bygger en egen gissning på klienten.
    if (!/\d/.test(q) && !/^https?:/i.test(q)) return searchByName(q)
    setBusy('fetch')
    reset()
    try {
      if (isCaviste(q)) {
        const wines = await api.previewCaviste(q)
        // En låda med ett enda vin behöver ingen valruta.
        if (wines.length === 1) setPreview(wines[0]!)
        else setBox(wines)
      } else setPreview(isVivino(q) ? await api.previewVivino(q) : await api.preview(q))
      setFetchedAt(new Date().toISOString())
      setEditingWindow(false)
    } catch (err) {
      // 400 betyder att frågan varken är ett artikelnummer eller en länk. Då är det ett namn: sök på det i stället
      // för att be användaren skriva om sig. ponytail: ingen egen gissning på klienten om vad som är ett namn.
      if (err instanceof FatalError && err.status === 400) {
        await searchByName(q)
        return
      }
      if (err instanceof NotFoundError) setError(S.add.notFound)
      else setError(S.add.failed)
    } finally {
      setBusy(null)
    }
  }

  /** Fritextsök hos Systembolaget. Träffarna väljs som skanningens kandidater, med samma lista. */
  async function searchByName(q: string) {
    setBusy('search')
    reset()
    try {
      const candidates = await api.search(q)
      if (candidates.length === 0) setError(S.search.none)
      else setFound(candidates)
    } catch {
      setError(S.add.failed)
    } finally {
      setBusy(null)
    }
  }

  /** Streckkod och/eller foto till Workern. Svaret blir kandidater att välja bland, ett Vivino-vin, eller ett förifyllt formulär. */
  async function runScan(body: { image?: string; ean?: string }) {
    if (guest) return setLocked(true)
    setBusy('scan')
    reset()
    try {
      const result = await api.scan(body)
      if (result.candidates.length > 0) setScan(result)
      else if (result.vivino_url) {
        setPreview(await api.previewVivino(result.vivino_url))
        setFetchedAt(new Date().toISOString())
        setEditingWindow(false)
      } else {
        openManual(fromGuess(result.guess))
        setError(S.scan.noHit)
      }
    } catch (err) {
      if (err instanceof NotFoundError) setError(body.image ? S.scan.noBottle : S.scan.unknownEan)
      else if (err instanceof FatalError && err.status === 400) setError(S.add.badInput)
      else if (err instanceof FatalError && err.status === 429) setError(S.scan.tooMany)
      else setError(S.scan.failed)
    } finally {
      setBusy(null)
    }
  }

  /** Fotot krymps i webbläsaren, streckkoden läses där webbläsaren kan (Android), sedan går allt till Workern. */
  async function onPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setBusy('scan')
    setError(null)
    let image: string
    let ean: string | null
    try {
      ;[image, ean] = await Promise.all([shrink(file), findBarcode(file)])
    } catch {
      setError(S.scan.failed)
      setBusy(null)
      return
    }
    await runScan(ean ? { image, ean } : { image })
  }

  /** Vald kandidat: hela raden hämtas från produktsidan, som för ett inskrivet artikelnummer. */
  async function pick(number: string) {
    setBusy('fetch')
    setError(null)
    try {
      setPreview(await api.preview(number))
      setFetchedAt(new Date().toISOString())
      setEditingWindow(false)
      setScan(null)
      setFound(null)
    } catch {
      setError(S.add.failed)
    } finally {
      setBusy(null)
    }
  }

  /** "Skriv in själv": formuläret ger en patch ovanpå den tomma raden, som sedan visas som vanlig förhandsvisning. */
  function manualDone(kind: Kind, patch: DrinkPatch) {
    const { id: _id, household_id: _h, created_at: _c, updated_at: _u, ...rest } = { ...blank(kind), ...patch }
    setPreview(rest)
    setFetchedAt(null)
    setManual(null)
    setError(null)
    setEditingWindow(false)
  }

  async function save(owned: boolean) {
    if (!preview || dupKey === null) return
    setBusy('save')
    setError(null)
    if (once.current.bottle !== dupKey) once.current = { bottle: dupKey, key: crypto.randomUUID() }
    try {
      // Direkt till källaren: en flaska, inköpspris = dagens pris om det finns. Ändras sedan i detaljvyn.
      // Caviste-lådan säger hur många flaskor av vinet den innehåller; övriga vägar ger 0 och blir en flaska.
      const row = await add(owned ? { ...preview, owned: true, count: preview.count > 0 ? preview.count : 1, price_paid: preview.price_paid ?? preview.price_current } : { ...preview, count: 0 }, once.current.key)
      if (draftKey) dropDraft(draftKey)
      navigate(owned ? detailPath(row.id) : PATHS.wishlist)
    } catch {
      setError(S.error.generic)
      setBusy(null)
    }
  }

  /** "Öka antalet" på raden som redan finns, i stället för en rad till som splittrar antal och drickloggen. */
  async function addToExisting(dup: Drink) {
    if (!preview) return
    setBusy('save')
    // Gick det inte att spara står felet överst och förhandsvisningen kvar.
    if (await patch(dup.id, { count: dup.count + (preview.count > 0 ? preview.count : 1) })) {
      if (draftKey) dropDraft(draftKey)
      navigate(detailPath(dup.id))
    } else setBusy(null)
  }

  const dupKey = preview ? [preview.source_id, preview.name, preview.vintage].join('|') : null
  const dup = preview && dupKey !== dupOk ? findDuplicate(preview, drinks ?? []) : null
  const state = preview ? (preview.kind === 'wine' ? windowState(preview.drink_from, preview.drink_to) : null) : null
  const windowManual = preview !== null && preview.source_kind === 'systembolaget' && state !== 'unknown' && !editingWindow
  const fromVivino = preview !== null && preview.source_kind === 'manual' && preview.vivino_url !== null && fetchedAt !== null
  // Samma krav som i Ändra: inte 2030 till 2020, och inte år 20.
  const from = preview?.drink_from ?? null
  const to = preview?.drink_to ?? null
  const badWindow = [from, to].some((y) => y !== null && !isYear(y)) ? S.badYear : from !== null && to !== null && to < from ? S.badWindow : null
  const idle = !preview && manual === null && scan === null && found === null && box === null && query.trim() === ''

  return (
    <div className="fl-add">
      <div className="fl-head">
        <h1>{S.add.title}</h1>
      </div>
      <form className="fl-add__form" onSubmit={fetchPreview}>
        <input className="fl-input" inputMode="url" placeholder={S.add.placeholder} value={query} onChange={(e) => { setQuery(e.target.value); setTyped(true) }} autoFocus />
        <div className="fl-small fl-muted">
          {asked !== '' && found !== null ? S.sipdeck.fromShopping : S.add.hint} {fetchedAt && S.add.fetched(dateShort(fetchedAt))}
        </div>
        {error && <div className="fl-error">{error}</div>}
        {(!preview || typed) && query.trim() !== '' && (
          <button className="fl-btn fl-btn--secondary" type="submit" disabled={busy !== null}>
            {busy === 'scan' ? S.scan.scanning : busy === 'search' ? S.search.searching : busy === 'fetch' ? S.add.fetching : S.add.fetch}
          </button>
        )}
        {idle && (
          <>
            <button className="fl-btn fl-btn--primary" type="button" disabled={busy !== null} onClick={() => (guest ? setLocked(true) : fileInput.current?.click())}>
              {busy === 'scan' ? S.scan.scanning : S.scan.button}
            </button>
            <input ref={fileInput} type="file" accept="image/*" capture="environment" hidden onChange={onPhoto} />
            <div className="fl-small fl-muted">{S.scan.hint}</div>
            <button className="fl-btn fl-btn--secondary" type="button" onClick={() => navigate(PATHS.unpack)}>
              {packed > 0 ? S.unpack.resume(packed) : S.unpack.open}
            </button>
            <a className="fl-link fl-small" href={PATHS.import}>
              {S.import.link}
            </a>
            <div className="fl-add__manual">
              <span className="fl-small fl-muted">{S.add.manual}:</span>
              {(['wine', 'spirit', 'beer'] as const).map((k) => (
                <button key={k} type="button" className="fl-chip" onClick={() => openManual(blank(k))}>
                  {S.add.manualKind[k]}
                </button>
              ))}
            </div>
          </>
        )}
      </form>

      {idle &&
        newDrafts().map(([key, d]) => (
          <DraftOffer
            key={key}
            text={S.draft.add(d.values['name']?.trim() || S.add.manualKind[d.kind], checkedAt(d.at))}
            onResume={() => openManual(blank(d.kind), key)}
            onDiscard={() => {
              dropDraft(key)
              redraw((n) => n + 1)
            }}
          />
        ))}

      {locked && <Locked reason="scan" onClose={() => setLocked(false)} />}

      {scan && (
        <div className="fl-card fl-add__card">
          <div className="fl-label">{S.scan.pick}</div>
          <div className="fl-small fl-muted">{scan.via === 'barcode' && scan.guess.ean ? S.scan.readBarcode(scan.guess.ean, describe(scan.guess)) : S.scan.read(describe(scan.guess))}</div>
          <CandidateList candidates={scan.candidates} disabled={busy !== null} onPick={pick} />
          <button
            type="button"
            className="fl-textbtn"
            onClick={() => {
              openManual(fromGuess(scan.guess))
              setScan(null)
            }}
          >
            {S.scan.none}
          </button>
        </div>
      )}

      {found && (
        <div className="fl-card fl-add__card">
          <div className="fl-label">{S.scan.pick}</div>
          <div className="fl-small fl-muted">{S.search.hits(found.length)}</div>
          <CandidateList candidates={found} disabled={busy !== null} onPick={pick} />
        </div>
      )}

      {box && (
        <div className="fl-card fl-add__card">
          <div className="fl-label">{S.caviste.pick}</div>
          <div className="fl-small fl-muted">{S.caviste.lead(box.length)}</div>
          <div className="fl-scan__list">
            {box.map((w) => (
              <button
                key={w.name}
                type="button"
                className="fl-scan__item"
                disabled={busy !== null}
                onClick={() => {
                  setPreview(w)
                  setBox(null)
                  setFetchedAt(new Date().toISOString())
                  setEditingWindow(false)
                }}
              >
                <Bottle url={w.image_url} drink={w} size="md" />
                <span className="fl-scan__text">
                  <span className="fl-scan__name">{w.vintage ? `${w.name} ${w.vintage}` : w.name}</span>
                  <span className="fl-small fl-muted">{[S.caviste.bottles(w.count), w.category, w.price_current !== null ? kr(w.price_current) : null].filter(Boolean).join(' · ')}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {manual !== null && draftKey !== null && (
        <div className="fl-card fl-add__card">
          <div className="fl-label">
            {S.add.manualTitle} · {S.add.manualKind[manual.kind]}
          </div>
          <EditForm drink={manual} draftKey={draftKey} onCancel={() => setManual(null)} onSave={(p) => manualDone(manual.kind, p)} saveLabel={S.add.manualNext} />
        </div>
      )}

      {preview && (
        <div className="fl-add__body">
          <div className="fl-card fl-add__card">
            <div className="fl-add__top">
              <Bottle url={preview.image_url} drink={preview} size="lg" />
              <div className="fl-add__facts">
                <div className="fl-add__name">{preview.vintage ? `${preview.name} ${preview.vintage}` : preview.name}</div>
                <div className="fl-small fl-muted">{[preview.producer, [preview.region, preview.country].filter(Boolean).join(', ')].filter(Boolean).join(' · ')}</div>
                <div className="fl-small fl-muted">
                  {[preview.grapes, preview.category, preview.volume_ml !== null ? volume(preview.volume_ml) : null, preview.alcohol !== null ? pct(preview.alcohol) : null].filter(Boolean).join(' · ')}
                  {preview.vivino_rating !== null && <Rating drink={{ ...preview, id: 0, household_id: 0, price_previous: null, changed_at: null, last_drunk_on: null, last_rating: null, tasting_count: 0, created_at: '', updated_at: '' }} count />}
                </div>
                {(preview.price_current ?? preview.price_paid) !== null && <div className="fl-add__price">{kr((preview.price_current ?? preview.price_paid)!)}</div>}
                {fromVivino && <div className="fl-small fl-muted">{S.add.fromVivino}</div>}
              </div>
            </div>
            {preview.kind === 'wine' && (
              <>
                <div className="fl-rule" />
                <div className="fl-stack-8">
                  <div className="fl-row-between">
                    <span className="fl-label">{windowManual ? S.add.window : S.add.windowManual}</span>
                    <button type="button" className="fl-textbtn" onClick={() => setEditingWindow((v) => !v)}>
                      {editingWindow ? S.add.done : S.add.change}
                    </button>
                  </div>
                  {editingWindow ? (
                    <div className="fl-years">
                      <label>
                        <span className="fl-label">{S.add.from}</span>
                        <input className="fl-input" type="number" inputMode="numeric" value={preview.drink_from ?? ''} onChange={(e) => editWindow('drink_from', e.target.value)} />
                      </label>
                      <label>
                        <span className="fl-label">{S.add.to}</span>
                        <input className="fl-input" type="number" inputMode="numeric" value={preview.drink_to ?? ''} onChange={(e) => editWindow('drink_to', e.target.value)} />
                      </label>
                    </div>
                  ) : (
                    <div>
                      <Pill state={state ?? 'unknown'} large from={preview.drink_from} to={preview.drink_to} />
                    </div>
                  )}
                  {badWindow && <div className="fl-error">{badWindow}</div>}
                </div>
              </>
            )}
            {preview.food && (
              <div className="fl-stack-8">
                <span className="fl-label">{S.detail.food}</span>
                <p className="fl-add__taste">{preview.food}</p>
              </div>
            )}
            {preview.taste && (
              <div className="fl-stack-8">
                <span className="fl-label">{S.add.taste(preview.source_kind)}</span>
                <p className="fl-add__taste">{preview.taste}</p>
              </div>
            )}
          </div>
          {dup ? (
            <div className="fl-add__actions">
              <div className="fl-add__dup" role="status">
                {dup.owned ? S.add.dupOwned(dup.count, dup.kind === 'spirit' ? S.nav.bar : S.nav.cellar, dup.open_level !== null) : S.add.dupWished}
              </div>
              {dup.owned ? (
                <button className="fl-btn fl-btn--primary" type="button" disabled={busy !== null || badWindow !== null} onClick={() => addToExisting(dup)}>
                  {busy === 'save' ? S.add.saving : S.add.dupMore}
                </button>
              ) : (
                <button className="fl-btn fl-btn--primary" type="button" onClick={() => navigate(detailPath(dup.id))}>
                  {S.add.dupShow}
                </button>
              )}
              <button className="fl-btn fl-btn--secondary" type="button" disabled={busy !== null} onClick={() => setDupOk(dupKey)}>
                {S.add.dupAnyway}
              </button>
            </div>
          ) : (
            <div className="fl-add__actions">
              <button className="fl-btn fl-btn--primary" type="button" disabled={busy !== null || badWindow !== null} onClick={() => save(false)}>
                {busy === 'save' ? S.add.saving : S.add.toWishlist}
              </button>
              <button className="fl-btn fl-btn--secondary" type="button" disabled={busy !== null || badWindow !== null} onClick={() => save(true)}>
                {preview.kind === 'spirit' ? S.add.toBar : S.add.toCellar}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

/** Träfflistan, delad av skanningens tre kandidater och namnsökets träffar. Ett tryck hämtar hela raden. */
export function CandidateList({ candidates, disabled, onPick }: { candidates: Candidate[]; disabled: boolean; onPick: (number: string) => void }) {
  return (
    <div className="fl-scan__list">
      {candidates.map((c) => (
        <button key={c.number} type="button" className="fl-scan__item" disabled={disabled} onClick={() => onPick(c.number)}>
          <Bottle url={c.image_url} drink={c} size="md" />
          <span className="fl-scan__text">
            <span className="fl-scan__name">{c.vintage ? `${c.name} ${c.vintage}` : c.name}</span>
            <span className="fl-small fl-muted">{[c.producer, c.category, c.volume_ml !== null ? volume(c.volume_ml) : null, c.price !== null ? kr(c.price) : null].filter(Boolean).join(' · ')}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

/** Flaskfotot: Systembolagets frilagda bild, eller en tecknad flaska av rätt sort när bild saknas. */
export function Bottle({ url, drink, size }: { url: string | null; drink: BottleSubject; size: 'sm' | 'md' | 'lg' | 'xl' | 'shelf' }) {
  // Äldre produkter saknar webp på Systembolagets CDN (516 Bacardi Carta Blanca gav 404 2026-09-13) men har alltid png.
  // Ett byte; saknas även png (eller svarar en egen bildlänk 404) visas teckningen i stället för en trasig ruta.
  const [broken, setBroken] = useState<string | null>(null)
  const fallback = (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget
    if (img.src.endsWith('_200.webp')) img.src = img.src.replace(/_200\.webp$/, '_200.png')
    else setBroken(url)
  }
  return url && broken !== url ? <img className={`fl-bottle fl-bottle--${size}`} src={url} alt="" loading="lazy" onError={fallback} /> : <DrawnBottle drink={drink} className={`fl-bottle fl-bottle--${size} fl-bottle--drawn`} />
}
