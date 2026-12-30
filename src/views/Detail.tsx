import { useEffect, useState } from 'react'
import { LONG_TEXT_MAX, TEXT_MAX, URL_MAX } from '../../shared/sanitize.ts'
import type { Drink, DrinkPatch } from '../../shared/types.ts'
import { windowState } from '../../shared/window.ts'
import { DraftOffer } from '../components/DraftOffer.tsx'
import { Locked } from '../components/Locked.tsx'
import { Pill } from '../components/Pill.tsx'
import { Serving } from '../components/Serving.tsx'
import { Stock } from '../components/Stock.tsx'
import { Tastings } from '../components/Tastings.tsx'
import { dropDraft, editKey, findDraft, saveDraft } from '../draft.ts'
import { articleNo, availabilityText, checkedAt, dateShort, decimalText, isDecimal, isYear, kr, parseDecimal, pct, temp } from '../format.ts'
import { navigate, PATHS } from '../hash.ts'
import { IconExternal, IconMinus, IconPlus } from '../icons.tsx'
import { blankDrink } from '../local.ts'
import { drinksLink } from '../sipdeck.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { Bottle } from './Add.tsx'
import { SpiritCard } from './Bar.tsx'

// Vindetalj (design §3 "Vindetalj desktop", beslut 17): foto, namn, fönster som tidslinje, fakta, smak, kommentar, antal, priser, länkar.
// Mobil saknar artboard: samma block i en kolumn. Redigering saknas i leveransen: "Ändra" byter mittkolumnen mot ett formulär.
export function Detail({ id }: { id: number }) {
  const { drinks, patch, refresh, remove, guest } = useStore()
  const [locked, setLocked] = useState(false)
  /** Raden som den var när Ändra öppnades, eller null. Bara det som ändrats sedan dess sparas, så en annan enhets ändringar i andra fält står kvar. */
  const [editing, setEditing] = useState<Drink | null>(null)
  const [saving, setSaving] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  // Ta bort i två tryck i stället för en dialogruta: första trycket byter text, andra tar bort.
  const [armed, setArmed] = useState(false)
  /** Ett slängt utkast ligger inte i något tillstånd, så vyn ritas om härifrån. */
  const [, redraw] = useState(0)
  if (drinks === null) return <div className="fl-muted">{S.loading}</div>
  const drink = drinks.find((d) => d.id === id)
  if (!drink)
    return (
      <div className="fl-head">
        <h1>{S.detail.notFound}</h1>
      </div>
    )

  const draftKey = editKey(guest, drink.id)
  const draft = editing ? null : findDraft(draftKey)
  // Hann ändringen sparas innan sidan laddades om finns inget kvar att erbjuda.
  const unsaved = draft !== null && Object.keys(changes({ ...formValues(drink), ...draft.values }, drink)).length > 0
  const spirit = drink.kind === 'spirit'
  const wine = drink.kind === 'wine'
  const state = wine ? windowState(drink.drink_from, drink.drink_to) : null
  const title = drink.vintage ? `${drink.name} ${drink.vintage}` : drink.name
  const meta = [
    [drink.region, drink.country].filter(Boolean).join(', '),
    drink.grapes,
    S.categoryShort[drink.category ?? ''] ?? drink.category,
    drink.alcohol !== null ? pct(drink.alcohol) : null,
  ]
    .filter(Boolean)
    .join(' · ')
  // Önskelistan först: en önskad sprit hör dit, inte till Barskåpet.
  const parent = !drink.owned ? { path: PATHS.wishlist, label: S.nav.wishlist } : spirit ? { path: PATHS.bar, label: S.nav.bar } : { path: PATHS.cellar, label: S.nav.cellar }
  const vivino = `https://www.vivino.com/search/wines?q=${encodeURIComponent(drink.name)}`
  const distiller = `https://distiller.com/search?term=${encodeURIComponent(drink.name)}`

  async function doRefresh() {
    if (guest) return setLocked(true)
    setRefreshing(true)
    await refresh(drink!.id)
    setRefreshing(false)
  }

  return (
    <div className="fl-detail">
      <div className="fl-crumbs">
        <span>
          <a href={parent.path}>{parent.label}</a>
          {drink.category && (
            <>
              <span className="fl-crumbs__sep">/</span>
              <span>{S.categoryShort[drink.category] ?? drink.category}</span>
            </>
          )}
        </span>
        {!editing && !unsaved && (
          <button className="fl-textbtn" onClick={() => setEditing(drink)}>
            {S.detail.edit}
          </button>
        )}
      </div>

      {unsaved && (
        <DraftOffer
          text={S.draft.edit(checkedAt(draft.at))}
          onResume={() => setEditing(drink)}
          onDiscard={() => {
            dropDraft(draftKey)
            redraw((n) => n + 1)
          }}
        />
      )}

      <div className="fl-detail__photo">
        <Bottle url={drink.image_url} drink={drink} size="xl" />
      </div>

      {editing ? (
        // Rubriken står kvar i formulärläget: sidan saknade annars h1, och man ser vad man ändrar.
        <div className="fl-detail__main">
          <h1 className="fl-detail__title">{title}</h1>
          <EditForm
            drink={editing}
            draftKey={draftKey}
            busy={saving}
            onCancel={() => setEditing(null)}
            onSave={async (all) => {
              const p: DrinkPatch = Object.fromEntries(Object.entries(all).filter(([k, v]) => v !== editing[k as keyof Drink]))
              if (Object.keys(p).length === 0) {
                dropDraft(draftKey)
                return setEditing(null)
              }
              // Formuläret står kvar tills servern svarat: utan nät försvann annars det man skrivit.
              setSaving(true)
              const saved = await patch(drink.id, p)
              setSaving(false)
              if (!saved) return
              dropDraft(draftKey)
              setEditing(null)
              // Rättad Vivino-länk: hämta betyget från den nya vinsidan direkt, annars står det gamla kvar till natten.
              if (!guest && p.vivino_url !== undefined) await refresh(drink.id)
            }}
          />
        </div>
      ) : (
        <div className="fl-detail__main">
          <div className="fl-stack-8">
            {drink.producer && <div className="fl-small fl-muted">{drink.producer}</div>}
            <h1 className="fl-detail__title">{title}</h1>
            {meta && <div className="fl-detail__meta">{meta}</div>}
          </div>

          {state !== null && (
            <div className="fl-detail__window">
              <div className="fl-detail__pillrow">
                <Pill state={state} large from={drink.drink_from} to={drink.drink_to} />
                {(state === 'drink' || state === 'soon') && drink.drink_from !== null && drink.drink_to !== null && (
                  <span className="fl-small fl-muted">{S.detail.yearOf(new Date().getFullYear() - drink.drink_from + 1, drink.drink_to - drink.drink_from + 1)}</span>
                )}
              </div>
              {drink.drink_from !== null && drink.drink_to !== null && <Timeline from={drink.drink_from} to={drink.drink_to} />}
            </div>
          )}

          <div className="fl-facts">
            <Fact label={S.detail.serving} value={drink.serve_temp ? temp(drink.serve_temp) : null} />
            <Fact label={S.detail.decant} value={drink.decant_hours ? S.detail.decantHours(drink.decant_hours) : S.detail.decantNone} />
            <Fact label={S.detail.food} value={drink.food} />
            <Fact label={S.detail.alcohol} value={drink.alcohol !== null ? pct(drink.alcohol) : null} />
          </div>

          <Serving drink={drink} />

          {drink.taste && (
            <div className="fl-stack-8">
              <span className="fl-label">{S.detail.taste(drink.source_kind)}</span>
              <p className="fl-detail__taste">{drink.taste}</p>
            </div>
          )}
          {drink.note && (
            <div className="fl-stack-8">
              <span className="fl-label">{S.detail.note}</span>
              <p className="fl-detail__note">”{drink.note}”</p>
            </div>
          )}
        </div>
      )}

      <aside className="fl-detail__aside">
        <div className="fl-card fl-detail__count">
          <div className="fl-row-between">
            <span className="fl-label">{S.detail.countAtHome}</span>
            <span className="fl-detail__big">{drink.count}</span>
          </div>
          <div className="fl-detail__pair">
            <button className="fl-detail__act" disabled={drink.count === 0} onClick={() => patch(drink.id, { count: drink.count - 1 })}>
              <IconMinus />
              {S.detail.drankOne}
            </button>
            {/* På en önskad rad betyder Köpte fler att den finns hemma nu, som Köpt i Önskelistan; annars låg antalet dolt kvar där. */}
            <button className="fl-detail__act" onClick={() => patch(drink.id, drink.owned ? { count: drink.count + 1 } : { owned: true, count: drink.count + 1 })}>
              <IconPlus />
              {S.detail.boughtMore}
            </button>
          </div>
          {/* Sprit: öppnad flaska och fjärdedelar som i Barskåpet. Slut: lägg på önskelistan igen (beslut 30). */}
          {spirit && drink.owned && (drink.count > 0 || drink.open_level !== null) && <SpiritCard drink={drink} onPatch={(p) => patch(drink.id, p)} />}
          {drink.owned && drink.count === 0 && drink.open_level === null && (
            <button className="fl-textbtn" onClick={() => patch(drink.id, { owned: false, count: 0, open_level: null })}>
              {S.cellar.rewish}
            </button>
          )}
        </div>

        <div className="fl-card fl-detail__prices">
          {drink.price_paid !== null && <Line label={S.detail.pricePaid} value={kr(drink.price_paid)} strong />}
          {drink.price_current !== null && <Line label={S.detail.priceCurrent} value={kr(drink.price_current)} strong />}
          {drink.owned && <Line label={S.detail.added} value={dateShort(drink.created_at)} />}
          {drink.source_kind === 'systembolaget' && drink.source_id && <Line label={S.detail.number} value={articleNo(drink.source_id)} />}
          {drink.source_kind === 'systembolaget' && drink.availability !== 'unknown' && <Line label={S.detail.availability} value={availabilityText(drink)} />}
          {drink.price_checked_at && <Line label={S.detail.checked} value={dateShort(drink.price_checked_at)} />}
          <div className="fl-rule" />
          {drink.source_url && (
            <a className="fl-link fl-small" href={drink.source_url} target="_blank" rel="noreferrer">
              {drink.source_kind === 'caviste' ? S.detail.caviste : S.detail.systembolaget}
              <IconExternal />
            </a>
          )}
          {wine && (
            <a className="fl-link fl-small" href={drink.vivino_url ?? vivino} target="_blank" rel="noreferrer">
              {drink.vivino_rating !== null ? S.detail.vivinoRated(String(drink.vivino_rating).replace('.', ','), drink.vivino_count) : S.detail.vivino}
              <IconExternal />
            </a>
          )}
          {!wine && (
            <a className="fl-link fl-small" href={drink.rating_url ?? distiller} target="_blank" rel="noreferrer">
              {drink.rating !== null ? S.detail.ownRated(String(drink.rating).replace('.', ',')) : S.detail.distiller}
              <IconExternal />
            </a>
          )}
          {/* ADR 0001: bara för det som finns hemma, och inte öl. Sipdeck avgör vilken ingrediens flaskan är. */}
          {drink.owned && (drink.count > 0 || drink.open_level !== null) && drink.kind !== 'beer' && (
            <a className="fl-link fl-small" href={drinksLink(drink)} target="_blank" rel="noreferrer">
              {S.sipdeck.drinks}
              <IconExternal />
            </a>
          )}
          {(drink.source_kind === 'systembolaget' || wine) && (
            <button className="fl-link fl-small fl-detail__refresh" disabled={refreshing} onClick={doRefresh}>
              {refreshing ? S.detail.refreshing : drink.source_kind === 'systembolaget' ? S.detail.refresh : S.detail.refreshVivino}
            </button>
          )}
        </div>
        {locked && <Locked reason="refresh" onClose={() => setLocked(false)} />}

        <Stock drink={drink} />

        <Tastings drinkId={drink.id} />

        <button
          className="fl-textbtn fl-detail__remove"
          onClick={async () => {
            if (!armed) {
              setArmed(true)
              return
            }
            if ((await remove(drink.id)).length > 0) dropDraft(draftKey)
            navigate(parent.path)
          }}
          onBlur={() => setArmed(false)}
        >
          {armed ? S.detail.removeConfirm : S.detail.remove}
        </button>
      </aside>
    </div>
  )
}

function Fact({ label, value }: { label: string; value: string | null }) {
  if (!value) return null
  return (
    <div className="fl-fact">
      <span className="fl-label">{label}</span>
      <span className="fl-fact__value">{value}</span>
    </div>
  )
}

function Line({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="fl-line">
      <span className="fl-muted">{label}</span>
      <span className={strong ? 'fl-line__strong' : undefined}>{value}</span>
    </div>
  )
}

/** Tidslinjen ur designen: ett år före fönstret till ett år efter, tonat fönster, mörkare del fram till i dag, markör för i dag. */
function Timeline({ from, to }: { from: number; to: number }) {
  const start = from - 1
  const end = to + 1
  const total = end - start
  const now = new Date()
  const today = now.getFullYear() + (now.getMonth() + 0.5) / 12
  const pos = (year: number) => Math.min(100, Math.max(0, ((year - start) / total) * 100))
  // "i dag" står där dagen hör hemma bland åren: före fönstret för ett vin som ska vänta, efter för ett som passerat.
  // Ett år räknas till och med sista dagen, därför jämförs "till" som året efter.
  const labels = [
    { key: 'start', at: start, text: String(start) },
    { key: 'from', at: from, text: String(from) },
    { key: 'now', at: today, text: S.detail.today, now: true },
    { key: 'to', at: to + 1, text: String(to) },
    { key: 'end', at: end + 1, text: String(end) },
  ].sort((a, b) => a.at - b.at)
  return (
    <div className="fl-timeline">
      <div className="fl-timeline__bar">
        <div className="fl-timeline__window" style={{ left: `${pos(from)}%`, right: `${100 - pos(to + 1)}%` }} />
        <div className="fl-timeline__past" style={{ left: `${pos(from)}%`, width: `${Math.max(0, pos(Math.min(today, to + 1)) - pos(from))}%` }} />
        <div className="fl-timeline__today" style={{ left: `${pos(today)}%` }} />
      </div>
      <div className="fl-timeline__labels">
        {labels.map((l) => (
          <span key={l.key} className={l.now ? 'fl-timeline__now' : undefined}>
            {l.text}
          </span>
        ))}
      </div>
    </div>
  )
}

type Field = keyof typeof S.detail.fields
const TEXTAREAS: ReadonlyArray<Field> = ['food', 'note', 'taste']
const NUMBERS: ReadonlyArray<Field> = ['vintage', 'alcohol', 'volume', 'drink_from', 'drink_to', 'decant_hours', 'price_paid', 'rating']
const YEARS: ReadonlyArray<Field> = ['vintage', 'drink_from', 'drink_to']
const WINE_ONLY:ReadonlyArray<Field> = ['drink_from', 'drink_to', 'decant_hours', 'grapes', 'vintage', 'vivino_url']
/** Vivino täcker vinets betyg, så det egna betygsfältet är bara till för sprit och öl. */
const RATING_ONLY: ReadonlyArray<Field> = ['rating', 'rating_url']
/** Samma tak som servern (shared/sanitize.ts): ett längre namn sparades av gästen men nekades kontot med 400. */
const URLS: ReadonlyArray<Field> = ['rating_url', 'vivino_url', 'image_url']

/** Radens fält som texten i formuläret. */
function formValues(drink: Drink): Record<Field, string> {
  return {
    name: drink.name,
    producer: drink.producer ?? '',
    vintage: drink.vintage?.toString() ?? '',
    country: drink.country ?? '',
    region: drink.region ?? '',
    category: drink.category ?? '',
    grapes: drink.grapes ?? '',
    alcohol: decimalText(drink.alcohol),
    volume: drink.volume_ml?.toString() ?? '',
    drink_from: drink.drink_from?.toString() ?? '',
    drink_to: drink.drink_to?.toString() ?? '',
    serve_temp: drink.serve_temp ?? '',
    decant_hours: decimalText(drink.decant_hours),
    food: drink.food ?? '',
    price_paid: decimalText(drink.price_paid),
    note: drink.note ?? '',
    taste: drink.taste ?? '',
    rating: decimalText(drink.rating),
    rating_url: drink.rating_url ?? '',
    vivino_url: drink.vivino_url ?? '',
    image_url: drink.image_url ?? '',
  }
}

/** Fälten som skiljer sig från raden, eller från en tom rad för en ny flaska (också det skanningen fyllt i är värt att spara). */
function changes(values: Record<Field, string>, drink: Drink): Record<string, string> {
  const from = formValues(drink.id === 0 ? blankDrink(drink.kind) : drink)
  return Object.fromEntries(Object.entries(values).filter(([f, v]) => v !== from[f as Field]))
}

/**
 * Formuläret med alla fält. Används av Ändra i detaljvyn och av "Skriv in själv" i Lägg till (då med egna knapptexter).
 * Det som skrivs sparas som utkast under `draftKey` och fylls i igen nästa gång; den som sparar flaskan tar bort utkastet.
 */
export function EditForm({ drink, draftKey, onCancel, onSave, saveLabel = S.detail.save, busy = false }: { drink: Drink; draftKey: string; onCancel: () => void; onSave: (p: DrinkPatch) => void; saveLabel?: string; busy?: boolean }) {
  const [values, setValues] = useState<Record<Field, string>>(() => ({ ...formValues(drink), ...findDraft(draftKey)?.values }))
  // En ny flaska som skanningen fyllt i är ett utkast direkt, inte först när man skrivit något.
  useEffect(() => {
    if (drink.id === 0) saveDraft(draftKey, drink.kind, changes(values, drink))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  function edit(f: Field, text: string) {
    const next = { ...values, [f]: text }
    setValues(next)
    saveDraft(draftKey, drink.kind, changes(next, drink))
  }
  const fields = (Object.keys(S.detail.fields) as Field[]).filter((f) => (drink.kind === 'wine' || !WINE_ONLY.includes(f)) && (drink.kind !== 'wine' || !RATING_ONLY.includes(f)))

  /** Felet i ett siffer- eller länkfält, eller null. Ett tal är inte nog: "2019,5" blev årgången 2019.5 och betyget 9 "★ 9" (2026-12-09). */
  function problem(f: Field): string | null {
    // Samma krav som servern, som nekar hela ändringen med 400 (shared/sanitize.ts).
    if (URLS.includes(f)) return values[f].trim() === '' || /^https?:\/\//.test(values[f].trim()) ? null : S.badUrl
    if (!NUMBERS.includes(f)) return null
    if (!isDecimal(values[f])) return S.badNumber
    const n = parseDecimal(values[f])
    if (n === null) return null
    if (YEARS.includes(f) && !isYear(n)) return S.badYear
    if (f === 'rating' && (n < 1 || n > 5)) return S.badRating
    if (f === 'alcohol' && n > 100) return S.badAlcohol
    if (f === 'drink_to' && isDecimal(values.drink_from) && n < (parseDecimal(values.drink_from) ?? n)) return S.badWindow
    return null
  }

  function submit(form: HTMLFormElement) {
    // "1 299" blev NaN och sparades som tomt (2026-11-24): ett sifferfält som inte är ett tal stoppar nu sparningen.
    const bad = fields.find((f) => problem(f) !== null)
    if (bad) {
      const input = form.elements.namedItem(bad)
      if (input instanceof HTMLInputElement) {
        input.setCustomValidity(problem(bad)!)
        input.reportValidity()
      }
      return
    }
    const p: Record<string, unknown> = {}
    for (const f of fields) {
      const raw = values[f].trim()
      const key = f === 'volume' ? 'volume_ml' : f
      p[key] = raw === '' ? null : NUMBERS.includes(f) ? parseDecimal(raw) : raw
    }
    if (typeof p['name'] !== 'string') p['name'] = drink.name
    onSave(p as DrinkPatch)
  }

  return (
    <form
      className="fl-edit"
      onSubmit={(e) => {
        e.preventDefault()
        submit(e.currentTarget)
      }}
    >
      <div className="fl-edit__grid">
        {fields.map((f) => (
          <label key={f} className={TEXTAREAS.includes(f) ? 'fl-field fl-edit__wide' : 'fl-field'}>
            <span className="fl-label">{S.detail.fields[f]}</span>
            {TEXTAREAS.includes(f) ? (
              <textarea className="fl-input fl-edit__area" rows={3} maxLength={LONG_TEXT_MAX} value={values[f]} onChange={(e) => edit(f, e.target.value)} />
            ) : (
              <input className="fl-input" name={f} required={f === 'name'} maxLength={URLS.includes(f) ? URL_MAX : TEXT_MAX} inputMode={NUMBERS.includes(f) ? 'decimal' : undefined} value={values[f]} onChange={(e) => {
                  // Alla fält, inte bara det här: Drick till bär felet när det är Drick från som rättas.
                  e.target.form?.querySelectorAll('input').forEach((i) => i.setCustomValidity(''))
                  edit(f, e.target.value)
                }} />
            )}
          </label>
        ))}
      </div>
      <div className="fl-sheet__actions">
        <button type="button" className="fl-btn fl-btn--secondary" onClick={() => {
            dropDraft(draftKey)
            onCancel()
          }}>
          {S.detail.cancel}
        </button>
        <button type="submit" className="fl-btn fl-btn--primary" disabled={busy}>
          {busy ? S.add.saving : saveLabel}
        </button>
      </div>
    </form>
  )
}
