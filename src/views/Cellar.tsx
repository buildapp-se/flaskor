import { useMemo, useState } from 'react'
import type { Drink, DrinkPatch } from '../../shared/types.ts'
import { DrinkRow } from '../components/DrinkRow.tsx'
import { Shelf } from '../components/Shelf.tsx'
import { dueGroups, isDue } from '../due.ts'
import { kr } from '../format.ts'
import { IconArrow, IconChevron, IconMinus, IconPlus, IconSearch } from '../icons.tsx'
import { usePersisted } from '../persist.ts'
import { matchesWords } from '../search.ts'
import { compare, DEFAULT_DIR, valueOf, type SortDir, type SortKey } from '../sort.ts'
import { useBulkActions, useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { CellarTable } from './CellarTable.tsx'

// Källaren (beslut 24, 28): ägda viner grupperade på kategori, sorterade på pris, sök och chips. Chipset "Dags att dricka N" gör listan till det som är redo.
// Filter och sortering överlever sidbyte: de ligger i localStorage (usePersisted).

/** Kategoriernas ordning i listan: rött först, som i designen; okända sist i bokstavsordning. Alla fyra visas alltid som chips. */
const CATEGORY_ORDER = ['Rött vin', 'Vitt vin', 'Rosévin', 'Mousserande vin']

function categoryRank(category: string): number {
  const i = CATEGORY_ORDER.indexOf(category)
  return i === -1 ? CATEGORY_ORDER.length : i
}

/** Sökningen träffar namn, ursprung, druva, årgång, och maten och kommentarerna, så "fläsk" hittar vinerna som passar. */
export function matches(d: Drink, q: string): boolean {
  return matchesWords([d.name, d.producer, d.grapes, d.region, d.country, d.vintage === null ? null : String(d.vintage), d.food, d.note, d.taste, d.style], q)
}

const LIST_SORTS = Object.keys(S.cellar.sort) as ReadonlyArray<keyof typeof S.cellar.sort>

interface CellarState {
  query: string
  category: string | null
  country: string | null
  dueOnly: boolean
  sort: SortKey
  dir: SortDir
  view: 'list' | 'shelf' | 'table'
  /** Tabellen: visa även viner med noll flaskor. Av från start, så en sökning på "skaldjur" bara ger det som finns hemma. */
  showZero: boolean
}

const INITIAL: CellarState = { query: '', category: null, country: null, dueOnly: false, sort: 'price', dir: 'desc', view: 'list', showZero: false }

export function Cellar() {
  const { drinks, patch } = useStore()
  const { removeMany, rewishMany } = useBulkActions()
  const [state, set] = usePersisted<CellarState>('flaskor.cellar', INITIAL)
  const { query, category, country, dueOnly, sort, dir, view, showZero } = state
  const [showDepleted, setShowDepleted] = useState(false)

  // Källaren: vin och öl, det som inte dricks ur en öppnad flaska (det är barskåpets grej).
  const wines = useMemo(() => (drinks ?? []).filter((d) => (d.kind === 'wine' || d.kind === 'beer') && d.owned), [drinks])
  const inStock = wines.filter((d) => d.count > 0)
  const present = [...new Set(inStock.map((d) => d.category ?? ''))]
  // Ett valt filter behåller sitt chip när sista flaskan druckits, annars ligger det kvar osynligt (det sparas) och tömmer listan.
  const categories = [...new Set([...CATEGORY_ORDER, ...present, ...(category !== null ? [category] : [])])].sort((a, b) => categoryRank(a) - categoryRank(b) || a.localeCompare(b, 'sv'))
  const countries = [...new Set([...inStock.map((d) => d.country), country].filter((c): c is string => c !== null))].sort((a, b) => a.localeCompare(b, 'sv'))
  const bottles = inStock.reduce((sum, d) => sum + d.count, 0)
  const value = inStock.reduce((sum, d) => sum + valueOf(d), 0)

  const q = query.trim().toLowerCase()
  const chosen = (d: Drink) => matches(d, q) && (category === null || (d.category ?? '') === category) && (country === null || d.country === country)
  const keep = (d: Drink) => chosen(d) && (!dueOnly || isDue(d))
  // Talet i "Dags att dricka" är raderna ett tryck visar, inte flaskor: sök och övriga chips räknas med, de kan ligga utanför skärmen på mobil.
  const due = inStock.filter((d) => chosen(d) && isDue(d)).length
  const visible = inStock.filter(keep).sort(compare(sort, dir))
  // Sök och filter gäller också Slut, som i Barskåpet: annars visar sökningen på ett namn alla tomma rader.
  // Också i "Dags att dricka": där hamnar flaskan när minus trycks av misstag.
  const depleted = wines.filter((d) => d.count === 0 && keep(d)).sort(compare('price', 'desc'))
  const groups = dueOnly
    ? dueGroups(visible).map((g) => ({ key: g.state as string, title: S.cellar.dueGroup[g.state], rows: g.rows }))
    : categories.map((c) => ({ key: c, title: S.categoryShort[c] ?? c, rows: visible.filter((d) => (d.category ?? '') === c) })).filter((g) => g.rows.length > 0)
  // Ordningen är given i "Dags att dricka", så sorteringen visas bara där den gör något: annars och i tabellen.
  const sortable = !dueOnly || view === 'table'
  // Tabellen är Excel-arket: alla ägda viner, även de med noll flaskor, i en platt lista.
  const tableRows = wines.filter(keep).filter((d) => showZero || d.count > 0).sort(compare(sort, dir))
  const zeroHidden = showZero ? 0 : wines.filter(keep).filter((d) => d.count === 0).length

  function pickSort(key: SortKey) {
    set({ sort: key, dir: DEFAULT_DIR[key] ?? 'asc' })
  }
  /** Kolumnrubrik: samma nyckel igen vänder riktningen, som i Excel. */
  function headerSort(key: SortKey) {
    if (key === sort) set({ dir: dir === 'asc' ? 'desc' : 'asc' })
    else pickSort(key)
  }

  if (drinks === null) return <div className="fl-muted">{S.loading}</div>

  return (
    <>
      <div className="fl-head">
        <h1>{S.cellar.title}</h1>
        <span className="fl-head__count">
          {S.bottles(bottles)} · {kr(value)}
        </span>
      </div>

      <div className="fl-toolbar">
        <label className="fl-search">
          <IconSearch />
          <input value={query} onChange={(e) => set({ query: e.target.value })} placeholder={S.cellar.search} aria-label={S.cellar.search} />
        </label>
        {/* Sortering (beslut 28) bredvid sökrutan: fält i en select, riktningen växlas med pilen. Lista/Tabell längst till höger. */}
        <div className="fl-sortrow">
          {sortable && (
            <>
              <span className="fl-chips__label fl-desktop-only">{S.cellar.sortLabel}</span>
              <select className="fl-chip fl-chip--select" value={sort} onChange={(e) => pickSort(e.target.value as SortKey)} aria-label={S.cellar.sortLabel}>
                {LIST_SORTS.map((key) => (
                  <option key={key} value={key}>
                    {S.cellar.sort[key]}
                  </option>
                ))}
                {/* Tabellrubriken kan sortera på en kolumn listan saknar: visa den, annars står väljaren på fel nyckel och den går inte att välja tillbaka. */}
                {!LIST_SORTS.includes(sort as (typeof LIST_SORTS)[number]) && <option value={sort}>{S.column[sort]}</option>}
              </select>
              <button className="fl-chip fl-chip--icon" title={S.cellar.sortDir[dir]} aria-label={S.cellar.sortDir[dir]} onClick={() => set({ dir: dir === 'asc' ? 'desc' : 'asc' })}>
                <IconArrow dir={dir} />
              </button>
            </>
          )}
          <div className="fl-seg" role="group">
            {(['list', 'shelf', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => set({ view: v })}>
                {S.cellar.view[v]}
              </button>
            ))}
          </div>
        </div>
        <div className="fl-chips fl-chips--scroll">
          <span className="fl-chips__label">{S.cellar.show}</span>
          {/* Påslaget går det alltid att slå av, också när sista flaskan druckits: valet sparas. */}
          <button className="fl-chip fl-chip--due" aria-pressed={dueOnly} disabled={due === 0 && !dueOnly} onClick={() => set({ dueOnly: !dueOnly })}>
            <i />
            {S.cellar.dueLabel} <strong className="fl-nums">{due}</strong>
          </button>
          <span className="fl-chips__sep" />
          <button className="fl-chip" aria-pressed={category === null} onClick={() => set({ category: null })}>
            {S.cellar.all}
          </button>
          {categories.map((c) => (
            <button key={c} className="fl-chip" aria-pressed={category === c} disabled={!present.includes(c) && category !== c} onClick={() => set({ category: category === c ? null : c })}>
              {S.categoryShort[c] ?? c}
            </button>
          ))}
          {countries.length > 0 && <span className="fl-chips__sep" />}
          {countries.map((c) => (
            <button key={c} className="fl-chip" aria-pressed={country === c} onClick={() => set({ country: country === c ? null : c })}>
              {c}
            </button>
          ))}
        </div>
      </div>

      {view === 'table' && wines.length > 0 && (tableRows.length === 0 ? <p className="fl-muted">{S.cellar.noMatch}</p> : <CellarTable rows={tableRows} query={q} sort={sort} dir={dir} onSort={headerSort} showZero={showZero} zeroHidden={zeroHidden} onShowZero={(v) => set({ showZero: v })} onRemove={removeMany} onRewish={rewishMany} onPatch={(d, p) => patch(d.id, p)} />)}
      {view === 'table' && wines.length === 0 && <p className="fl-muted">{S.cellar.empty}</p>}
      <div className="fl-groups" hidden={view === 'table'}>
        {wines.length === 0 && <p className="fl-muted">{S.cellar.empty}</p>}
        {wines.length > 0 && groups.length === 0 && depleted.length === 0 && <p className="fl-muted">{S.cellar.noMatch}</p>}
        {groups.map(({ key, title, rows }) => (
          <section key={key} className="fl-group">
            <div className="fl-group__head">
              <span className="fl-group__title">{title}</span>
              <span className="fl-group__count">
                <span className="fl-desktop-only">{S.cellar.wines(rows.length)} · </span>
                {S.bottles(rows.reduce((sum, d) => sum + d.count, 0))} · {kr(rows.reduce((sum, d) => sum + valueOf(d), 0))}
              </span>
            </div>
            {view === 'shelf' ? (
              <Shelf rows={rows} />
            ) : (
              <div className="fl-card fl-list">
                {rows.map((d) => (
                  <DrinkRow key={d.id} drink={d} query={q} label={dueOnly ? (S.categoryShort[d.category ?? ''] ?? d.category ?? '') : undefined} actions={<CountStepper drink={d} onPatch={(p) => patch(d.id, p)} />} />
                ))}
              </div>
            )}
          </section>
        ))}
        {depleted.length > 0 && (
          <section className="fl-group">
            <button className="fl-slut" aria-expanded={showDepleted} onClick={() => setShowDepleted((v) => !v)}>
              <IconChevron />
              <span className="fl-desktop-only">
                {S.cellar.depleted} · {S.cellar.winesZero(depleted.length)}
              </span>
              <span className="fl-mobile-only">
                {S.cellar.depleted} · {S.cellar.wines(depleted.length)}
              </span>
            </button>
            {showDepleted && (
              <div className="fl-card fl-list">
                {depleted.map((d) => (
                  <DrinkRow key={d.id} drink={d} query={q} muted actions={<Rewish drink={d} onPatch={(p) => patch(d.id, p)} />} />
                ))}
              </div>
            )}
          </section>
        )}
      </div>
    </>
  )
}

/** Drack en, Köpte fler (design §5 regel 3): minus minskar direkt, plus ökar. Ingen ruta. */
export function CountStepper({ drink, onPatch, touch = false }: { drink: Drink; onPatch: (p: DrinkPatch) => void; touch?: boolean }) {
  return (
    <div className={touch ? 'fl-stepper fl-stepper--touch' : 'fl-stepper'}>
      <button type="button" title={S.cellar.drankOne} aria-label={S.cellar.drankOne} disabled={drink.count === 0} onClick={() => onPatch({ count: drink.count - 1 })}>
        <IconMinus />
      </button>
      <button type="button" title={S.cellar.boughtMore} aria-label={S.cellar.boughtMore} onClick={() => onPatch({ count: drink.count + 1 })}>
        <IconPlus />
      </button>
    </div>
  )
}

/** Slut (beslut 30): raden stannar grå, ett tryck lägger den på önskelistan igen, eller plus om fler köpts. */
export function Rewish({ drink, onPatch }: { drink: Drink; onPatch: (p: DrinkPatch) => void }) {
  return (
    <div className="fl-rewish">
      <button type="button" className="fl-textbtn" onClick={() => onPatch({ owned: false, count: 0, open_level: null })}>
        {S.cellar.rewish}
      </button>
      <CountStepper drink={drink} onPatch={onPatch} />
    </div>
  )
}
