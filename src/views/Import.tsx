import { useState } from 'react'
import type { Drink, Kind, Preview } from '../../shared/types.ts'
import { api } from '../api.ts'
import { kr } from '../format.ts'
import { navigate, PATHS } from '../hash.ts'
import { lookUp, type Found } from '../importLookup.ts'
import { parseImport, toDrinkInput, type ImportedRow } from '../importParse.ts'
import { latest } from '../latest.ts'
import { patient } from '../patient.ts'
import { usePersisted } from '../persist.ts'
import { currentSession } from '../session.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { Bottle } from './Add.tsx'

// Bulkimport via egen AI (BACKLOG 40), Grammat-modellen: prompten kopieras till valfri AI tillsammans med texten från
// Systembolagets lista, svaret (JSON) klistras in här, varje artikelnummer slås upp hos Systembolaget, en granskningstabell
// visas före import, och en ångra-rad ligger kvar i tio minuter.

type Dest = 'wishlist' | 'cellar' | 'bar'
type Status = 'pending' | 'manual' | Found['status']

interface Row {
  key: number
  input: ImportedRow
  preview: Preview | null
  status: Status
  dest: Dest
  count: number
  include: boolean
}

const DESTS: ReadonlyArray<Dest> = ['wishlist', 'cellar', 'bar']

function destsFor(kind: Kind): Dest[] {
  return kind === 'spirit' ? ['wishlist', 'bar'] : ['wishlist', 'cellar']
}

/** Målet som går för typen: Källaren för sprit blir Barskåpet och tvärtom. Typen är Systembolagets när numret hittats, annars AI:ns. */
function fit(kind: Kind, dest: Dest): Dest {
  return destsFor(kind).includes(dest) ? dest : dest === 'cellar' ? 'bar' : 'cellar'
}

export function Import() {
  const { add, remove, setUndo, setWaiting } = useStore()
  // Det inklistrade svaret överlever en omladdning (Zeigarnik, UX-audit 2026-11-24) och töms när importen sparats.
  // Utloggningen tar bort nyckeln (`signOutUser`).
  const [draft, setDraft] = usePersisted('flaskor.importDraft', { text: '' })
  const text = draft.text
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [saving, setSaving] = useState<number | null>(null)
  const [startLookup] = useState(() => latest<'list'>())

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(S.import.prompt)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* fältet nedanför går att markera för hand */
    }
  }

  function load() {
    setError(null)
    let parsed: ImportedRow[]
    try {
      parsed = parseImport(text)
    } catch {
      setError(S.import.badJson)
      return
    }
    if (parsed.length === 0) {
      setError(S.import.empty)
      return
    }
    const next: Row[] = parsed.map((input, key) => ({ key, input: { ...input, once: input.once ?? crypto.randomUUID() }, preview: null, status: input.nr ? 'pending' : 'manual', dest: input.dest ?? 'wishlist', count: input.count, include: true }))
    setRows(next)
    look(next.filter((r) => r.input.nr))
  }

  /** Slår upp numren hos Systembolaget och fyller på raderna allteftersom. */
  function look(asked: Row[]) {
    const session = currentSession()
    const isLatest = startLookup('list')
    const keys = new Set(asked.map((r) => r.key))
    setRows((list) => list?.map((r) => (keys.has(r.key) ? { ...r, status: 'pending' } : r)) ?? null)
    void lookUp(
      asked.map((r) => ({ key: r.key, nr: r.input.nr! })),
      (nr) => patient(session, () => api.preview(nr), setWaiting),
      () => isLatest() && !session.aborted,
      ({ key }, found) => setRows((list) => list?.map((x) => (x.key === key ? { ...x, ...found, dest: fit(found.preview?.kind ?? x.input.kind, x.dest) } : x)) ?? null),
    )
  }

  function startOver() {
    startLookup('list')
    setRows(null)
  }

  function update(key: number, patch: Partial<Row>) {
    setRows((list) => list?.map((r) => (r.key === key ? { ...r, ...patch } : r)) ?? null)
  }

  function allTo(dest: Dest) {
    setRows((list) => list?.map((r) => ({ ...r, dest: fit(r.preview?.kind ?? r.input.kind, dest) })) ?? null)
  }

  async function importAll() {
    if (!rows) return
    const session = currentSession()
    const chosen = rows.filter((r) => r.include && r.status !== 'pending')
    const created: Drink[] = []
    // Utkastet bär radernas nycklar från första anropet och krymper för varje sparad rad: dör fliken halvvägs skapar
    // Läs in och Importera bara resten.
    const left = () => {
      const saved = new Set(chosen.slice(0, created.length).map((r) => r.key))
      return rows.filter((r) => !saved.has(r.key))
    }
    const keepDraft = () => setDraft({ text: JSON.stringify(left().map((r) => ({ ...r.input, count: r.count, dest: r.dest }))) })
    keepDraft()
    setError(null)
    setSaving(0)
    try {
      for (const [i, row] of chosen.entries()) {
        setSaving(i + 1)
        created.push(await patient(session, () => add(toDrinkInput(row.input, row.preview, row.dest !== 'wishlist', row.count), row.input.once), setWaiting))
        keepDraft()
      }
    } catch {
      // Utloggad eller nytt konto: inget utkast, ingen ångra-rad och ingen navigering i nästa session.
      if (session.aborted) return
      setError(S.error.generic)
    }
    setSaving(null)
    if (created.length === 0) return
    let ids = created.map((d) => d.id)
    setUndo(S.import.done(ids.length), async () => {
      const gone = new Set(await remove(ids))
      ids = ids.filter((id) => !gone.has(id))
      return ids.length === 0
    })
    if (created.length < chosen.length) {
      // Avbruten halvvägs: bara det osparade står kvar, i tabellen och i utkastet, så ett nytt försök inte ger dubbletter.
      setRows(left())
      setError(S.import.partial(created.length))
      return
    }
    setDraft({ text: '' })
    const dests = new Set(chosen.map((r) => r.dest))
    navigate(dests.has('cellar') ? PATHS.cellar : dests.has('bar') ? PATHS.bar : PATHS.wishlist)
  }

  const ready = rows?.filter((r) => r.include && r.status !== 'pending').length ?? 0
  const failed = rows?.filter((r) => r.status === 'failed') ?? []
  const pending = rows?.some((r) => r.status === 'pending') ?? false

  return (
    <div className="fl-import">
      <div className="fl-head">
        <h1>{S.import.title}</h1>
        {rows && <span className="fl-head__count">{S.import.review(rows.length)}</span>}
      </div>

      {!rows && (
        <div className="fl-import__paste">
          <p className="fl-small fl-muted">{S.import.lead}</p>
          <div className="fl-import__promptrow">
            <button className="fl-btn fl-btn--secondary" type="button" onClick={copyPrompt}>
              {copied ? S.import.copied : S.import.copyPrompt}
            </button>
          </div>
          <pre className="fl-import__prompt" tabIndex={0} aria-label={S.import.promptLabel}>
            {S.import.prompt}
          </pre>
          <label className="fl-field">
            <span className="fl-label">{S.import.pasteLabel}</span>
            <textarea className="fl-input fl-import__area" rows={8} value={text} onChange={(e) => setDraft({ text: e.target.value })} placeholder={S.import.pastePlaceholder} />
          </label>
          {error && <div className="fl-error">{error}</div>}
          <button className="fl-btn fl-btn--primary" type="button" disabled={text.trim() === ''} onClick={load}>
            {S.import.load}
          </button>
        </div>
      )}

      {rows && (
        <div className="fl-import__review">
          <div className="fl-chips fl-chips--scroll">
            <span className="fl-chips__label">{S.import.allTo}</span>
            {DESTS.map((d) => (
              <button key={d} className="fl-chip" onClick={() => allTo(d)}>
                {S.import.dest[d]}
              </button>
            ))}
            <span className="fl-chips__sep" />
            <button className="fl-chip" disabled={saving !== null} onClick={startOver}>
              {S.import.back}
            </button>
          </div>
          <div className="fl-card fl-tablewrap">
            <table className="fl-table fl-import__table">
              <thead>
                <tr>
                  <th>{S.import.include}</th>
                  <th />
                  <th>{S.column.name}</th>
                  <th className="fl-table__num">{S.column.price}</th>
                  <th>{S.import.to}</th>
                  <th className="fl-table__num">{S.import.count}</th>
                  <th>{S.column.source}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const p = r.preview
                  const name = p ? (p.vintage ?? r.input.vintage ? `${p.name} ${r.input.vintage ?? p.vintage}` : p.name) : r.input.vintage ? `${r.input.name} ${r.input.vintage}` : r.input.name
                  const price = r.input.price ?? p?.price_current ?? null
                  return (
                    <tr key={r.key} className={r.include ? undefined : 'fl-table__row--muted'}>
                      <td>
                        <input type="checkbox" checked={r.include} aria-label={S.import.includeOne(name)} onChange={(e) => update(r.key, { include: e.target.checked })} />
                      </td>
                      <td>
                        <Bottle url={p?.image_url ?? null} drink={p ?? r.input} size="sm" />
                      </td>
                      <td className="fl-import__name">
                        {name}
                        <div className="fl-small fl-muted">{(p ? [p.producer, p.category, p.country] : [r.input.producer, r.input.category]).filter(Boolean).join(' · ')}</div>
                      </td>
                      <td className="fl-table__num">{price !== null ? kr(price) : ''}</td>
                      <td>
                        <select className="fl-chip fl-chip--select fl-chip--xs" value={r.dest} aria-label={S.import.toOne(name)} onChange={(e) => update(r.key, { dest: e.target.value as Dest })}>
                          {destsFor(p?.kind ?? r.input.kind).map((d) => (
                            <option key={d} value={d}>
                              {S.import.dest[d]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="fl-table__num">
                        {/* Fältet äger sin text tills det lämnas: en tömd ruta som genast blev 1 gjorde en inskriven 6:a till 16. */}
                        <input className="fl-input fl-import__count" inputMode="numeric" defaultValue={r.count} aria-label={S.import.countOne(name)} disabled={r.dest === 'wishlist'} onChange={(e) => update(r.key, { count: Math.max(1, Math.floor(Number(e.target.value)) || 1) })} onBlur={(e) => (e.target.value = String(r.count))} />
                      </td>
                      <td className="fl-small fl-muted">{S.import.status[r.status]}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {error && <div className="fl-error">{error}</div>}
          {failed.length > 0 && !pending && (
            <div className="fl-row-between" role="status">
              <span className="fl-error">{S.import.noAnswer(failed.length)}</span>
              <button className="fl-textbtn" type="button" disabled={saving !== null} onClick={() => look(failed)}>
                {S.import.retry}
              </button>
            </div>
          )}
          <button className="fl-btn fl-btn--primary" type="button" disabled={saving !== null || pending || ready === 0} onClick={importAll}>
            {saving !== null ? S.import.importing(saving, ready) : S.import.import(ready)}
          </button>
        </div>
      )}
    </div>
  )
}
