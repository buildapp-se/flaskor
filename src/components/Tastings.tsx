import { useEffect, useRef, useState } from 'react'
import { NotFoundError } from '../../shared/errors.ts'
import type { Drink, Tasting } from '../../shared/types.ts'
import { LONG_TEXT_MAX } from '../../shared/sanitize.ts'
import { dateShort } from '../format.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { Confirm } from './Confirm.tsx'

// Drucken-logg per rad (beslut 16, backlog P3): datum, betyg 1 till 5, kommentar.
// "Drack en" rör inte loggen. Beslut 16 säger uttryckligen ingen ruta och inget betyg vid nedräkningen, och
// friktion vid fel tillfälle är precis varför loggar slutar användas. Här skrivs den när man faktiskt har en
// åsikt, i efterhand om man vill.
// ponytail: hela loggen hämtas per rad när detaljvyn öppnas. Listan får bara senaste avsmakningen, som följer
// med i GET /api/drinks som aggregat (backlog P3), så inget flöde behöver ett anrop per rad.

/** Senaste avsmakningen som en rad text: "Drucken 3 sep 2026 ★★★★ · 2 ggr". Inget alls när raden aldrig druckits. */
export function LastDrunk({ drink }: { drink: Drink }) {
  if (drink.last_drunk_on === null) return null
  return (
    <span className="fl-drunk">
      {S.tasting.drunkOn(dateShort(drink.last_drunk_on))}
      {drink.last_rating !== null && <span className="fl-drunk__rating">{'★'.repeat(drink.last_rating)}</span>}
      {S.tasting.times(drink.tasting_count)}
    </span>
  )
}

/** Dagens datum som YYYY-MM-DD i lokal tid. `toISOString` ger UTC och blir fel datum sent på kvällen. */
function today(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
}

export function Tastings({ drinkId }: { drinkId: number }) {
  const { backend, reload } = useStore()
  const [list, setList] = useState<Tasting[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [date, setDate] = useState(today())
  const [rating, setRating] = useState<number | null>(null)
  const [note, setNote] = useState('')
  /** Formulärets nyckel tills det sparats: ett nytt försök efter ett svar som kom bort ger inte en anteckning till. */
  const once = useRef<string | null>(null)

  useEffect(() => {
    let alive = true
    backend
      .listTastings(drinkId)
      .then((t) => alive && setList(t))
      .catch(() => alive && setError(S.tasting.loadFailed))
    return () => {
      alive = false
    }
  }, [drinkId, backend])

  async function save() {
    // Också i koden: WebKit struntar i datumfältets max vid sparning, och 1 jan 2099 hamnade överst i loggen.
    if (date > today()) return setError(S.tasting.future)
    setBusy(true)
    setError(null)
    try {
      const saved = await backend.addTasting(drinkId, { drunk_on: date, rating, note: note.trim() || null }, (once.current ??= crypto.randomUUID()))
      once.current = null
      // Senast druckna först, som listan kommer från servern, också när datumet sätts bakåt.
      setList((prev) => [saved, ...(prev ?? [])].sort((a, b) => b.drunk_on.localeCompare(a.drunk_on)))
      // Raden i listan bär senaste avsmakningen ("Drucken 3 sep"); hämta om, annars står den gammal till nästa omladdning.
      void reload()
      setAdding(false)
      setDate(today())
      setRating(null)
      setNote('')
    } catch {
      setError(S.tasting.failed)
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: number) {
    setError(null)
    try {
      await backend.deleteTasting(drinkId, id).catch((err: unknown) => {
        // Redan borttagen, kanske av förra försöket.
        if (!(err instanceof NotFoundError)) throw err
      })
      setList((prev) => (prev ?? []).filter((t) => t.id !== id))
      void reload()
    } catch {
      setError(S.tasting.failed)
    }
  }

  return (
    <div className="fl-tasting">
      <div className="fl-tasting__head">
        <span className="fl-label">{S.tasting.label}</span>
        {!adding && (
          <button type="button" className="fl-textbtn" onClick={() => setAdding(true)}>
            {S.tasting.add}
          </button>
        )}
      </div>

      {adding && (
        <form
          className="fl-tasting__form"
          onSubmit={(e) => {
            e.preventDefault()
            void save()
          }}
        >
          <label className="fl-field">
            <span className="fl-label">{S.tasting.date}</span>
            <input className="fl-input" type="date" required max={today()} value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <div className="fl-field">
            <span className="fl-label">{S.tasting.rating}</span>
            <div className="fl-tasting__stars">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} type="button" className="fl-chip" aria-pressed={n === rating} onClick={() => setRating(n === rating ? null : n)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <label className="fl-field fl-tasting__wide">
            <span className="fl-label">{S.tasting.note}</span>
            <textarea className="fl-input fl-edit__area" rows={2} maxLength={LONG_TEXT_MAX} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
          <div className="fl-sheet__actions">
            <button type="button" className="fl-btn fl-btn--secondary" onClick={() => { once.current = null; setAdding(false) }}>
              {S.detail.cancel}
            </button>
            <button type="submit" className="fl-btn fl-btn--primary" disabled={busy}>
              {busy ? S.add.saving : S.detail.save}
            </button>
          </div>
        </form>
      )}

      {error && <div className="fl-error">{error}</div>}
      {list !== null && list.length === 0 && !adding && <div className="fl-small fl-muted">{S.tasting.empty}</div>}
      {list?.map((t) => (
        <div key={t.id} className="fl-tasting__row">
          <div className="fl-tasting__meta">
            <span className="fl-tasting__date">{dateShort(t.drunk_on)}</span>
            {t.rating !== null && <span className="fl-tasting__rating">{'★'.repeat(t.rating)}</span>}
          </div>
          {t.note && <p className="fl-tasting__note">”{t.note}”</p>}
          <Confirm label={S.tasting.remove} className="fl-small" onConfirm={() => void remove(t.id)} />
        </div>
      ))}
    </div>
  )
}
