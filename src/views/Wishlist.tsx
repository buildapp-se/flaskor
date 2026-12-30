import { useEffect, useRef, useState } from 'react'
import type { Drink, Kind, Stock } from '../../shared/types.ts'
import { articleNo, availabilityText, decimalText, isDecimal, kr, parseDecimal } from '../format.ts'
import { detailPath, navigate, PATHS } from '../hash.ts'
import { Rating } from '../components/Rating.tsx'
import { Locked } from '../components/Locked.tsx'
import { checkStock, hasStock, StorePicker, stockText, useSavedStore } from '../components/Stock.tsx'
import { IconArrow, IconExternal, IconMinus, IconPlus, IconSearch } from '../icons.tsx'
import { latest } from '../latest.ts'
import { findNews } from '../news.ts'
import { usePersisted } from '../persist.ts'
import { compare, DEFAULT_DIR, priceOf, type SortDir, type SortKey } from '../sort.ts'
import { currentSession } from '../session.ts'
import { useBulkActions, useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { Bottle } from './Add.tsx'
import { matches } from './Cellar.tsx'
import { CellarTable, type ColumnKey } from './CellarTable.tsx'

// Önskelistan (design §3, beslut 29). Ombyggd 2026-09-07 i samma stil som Källaren/Barskåpet:
// sök, sortering (billigast först som standard), kind- och kategorichips, lista/tabell-växel.
// Filter och sortering överlever sidbyte, precis som där (usePersisted).

const WISH_COLUMNS: ColumnKey[] = ['name', 'vintage', 'category', 'country', 'price', 'vivino', 'source']
const WISH_HIDDEN_AT_START: ColumnKey[] = ['vintage', 'country']
const WISH_SORTS = Object.keys(S.wishlist.sort) as ReadonlyArray<keyof typeof S.wishlist.sort>

const NEWS_MAX = 5

interface WishlistState {
  query: string
  kind: Kind | null
  category: string | null
  sort: SortKey
  dir: SortDir
  view: 'list' | 'table'
}

const INITIAL: WishlistState = { query: '', kind: null, category: null, sort: 'price', dir: 'asc', view: 'list' }

export function Wishlist() {
  const { drinks, patch, guest } = useStore()
  const [locked, setLocked] = useState(false)
  const { removeMany } = useBulkActions()
  const [state, set] = usePersisted<WishlistState>('flaskor.wishlist', INITIAL)
  const { query, kind, category, sort, dir, view } = state
  const [buying, setBuying] = useState<Drink | null>(null)
  // Lagerkollen (BACKLOG P3): en ögonblicksbild i minnet, inte i databasen. Saldot åldras på timmar och
  // ska inte se ut som ett faktum efter en omladdning.
  const [store, pickStore] = useSavedStore()
  const [pickingStore, setPickingStore] = useState(false)
  const [stock, setStock] = useState<Record<number, Stock>>({})
  const [checking, setChecking] = useState(false)
  const [missed, setMissed] = useState(0)
  const [startCheck] = useState(() => latest<'stock'>())

  if (drinks === null) return <div className="fl-muted">{S.loading}</div>
  const wished = drinks.filter((d) => !d.owned)
  // Kategorichips beror på vilket kind som är valt: sprit ger whiskey/rom/gin, öl ger IPA/lager, osv.
  const byKind = wished.filter((d) => kind === null || d.kind === kind)
  // Det valda chipset står kvar när sista raden i kategorin köpts, så filtret går att slå av där det slogs på.
  const categories = [...new Set([...byKind.map((d) => d.category), category].filter((c): c is string => c !== null))].sort((a, b) => a.localeCompare(b, 'sv'))

  const q = query.trim().toLowerCase()
  const keep = (d: Drink) => matches(d, q) && (kind === null || d.kind === kind) && (category === null || d.category === category)
  const visible = wished.filter(keep).sort(compare(sort, dir))

  /**
   * Lagret för hela listan i vald butik, fyra åt gången. Samma mönster som bulkimportens uppslag av
   * artikelnummer: klienten anropar den vanliga routen flera gånger, ingen ny Worker-route, ingen kö.
   * En rad som misslyckas hoppas över i stället för att sänka hela körningen, och räknas i missed.
   */
  async function checkAll(storeId: string) {
    const session = currentSession()
    // Byts butiken under körningen tar den nya körningen över: två butikers saldon får inte blandas.
    const isLatest = startCheck('stock')
    const rows = wished.filter(hasStock)
    setChecking(true)
    setStock({})
    setMissed(0)
    for (let i = 0; i < rows.length; i += 4) {
      // Paus mellan batcharna (2026-09-11): utan den gick alla anrop inom samma sekund och
      // Systembolaget stängde av stockbalance-scopet på frontendnyckeln, se HANDOFF.md.
      if (i > 0) await new Promise((r) => setTimeout(r, 400))
      if (session.aborted || !isLatest()) return
      const batch = await Promise.allSettled(rows.slice(i, i + 4).map(async (d) => [d.id, await checkStock(d.id, storeId)] as const))
      if (!isLatest()) return
      const done = batch.filter((r): r is PromiseFulfilledResult<readonly [number, Stock]> => r.status === 'fulfilled')
      setMissed((n) => n + batch.length - done.length)
      if (done.length > 0) setStock((prev) => ({ ...prev, ...Object.fromEntries(done.map((r) => r.value)) }))
    }
    setChecking(false)
  }

  // Senaste nyheten först, högst fem rader så listan inte trycks ned när Systembolaget ändrar många priser samtidigt.
  const news = wished.flatMap((d) => { const n = findNews(d); return n ? [{ d, n }] : [] }).sort((a, b) => b.d.changed_at!.localeCompare(a.d.changed_at!))

  const checkable = wished.filter(hasStock).length
  const inStore = Object.values(stock).filter((v) => v.in_assortment && v.stock > 0).length

  function pickSort(key: SortKey) {
    set({ sort: key, dir: DEFAULT_DIR[key] ?? 'asc' })
  }
  function headerSort(key: SortKey) {
    if (key === sort) set({ dir: dir === 'asc' ? 'desc' : 'asc' })
    else pickSort(key)
  }

  return (
    <div className="fl-wishlist">
      <div className="fl-head">
        <h1>{S.wishlist.title}</h1>
        <span className="fl-head__count">{S.wishlist.items(wished.length)}</span>
      </div>

      <div className="fl-toplinks">
        {checkable > 0 && (
          <a className="fl-card fl-toplink" href={PATHS.shop}>
            <strong>{S.shop.title}</strong>
            <span className="fl-small fl-muted">{S.shop.linkLead}</span>
          </a>
        )}
        <a className="fl-card fl-toplink" href={PATHS.toplist}>
          <strong>{S.toplist.link}</strong>
          <span className="fl-small fl-muted">{S.toplist.linkLead}</span>
        </a>
      </div>
      {news.length > 0 && (
        <ul className="fl-news" aria-label={S.wishlist.news.label}>
          {news.slice(0, NEWS_MAX).map(({ d, n }) => (
            <li key={d.id}>
              <strong>{n.kind === 'cheaper' ? S.wishlist.news.cheaper : S.wishlist.news.back}:</strong>{' '}
              <a href={detailPath(d.id)}>{d.vintage ? `${d.name} ${d.vintage}` : d.name}</a>
              {n.kind === 'cheaper' && S.wishlist.news.price(kr(n.now), kr(n.was))}
            </li>
          ))}
          {news.length > NEWS_MAX && <li className="fl-muted">{S.wishlist.news.more(news.length - NEWS_MAX)}</li>}
        </ul>
      )}

      <div className="fl-toolbar">
        <label className="fl-search">
          <IconSearch />
          <input value={query} onChange={(e) => set({ query: e.target.value })} placeholder={S.wishlist.search} aria-label={S.wishlist.search} />
        </label>
        <div className="fl-sortrow">
          <span className="fl-chips__label">{S.wishlist.sortLabel}</span>
          <select className="fl-chip fl-chip--select" value={sort} onChange={(e) => pickSort(e.target.value as SortKey)} aria-label={S.wishlist.sortLabel}>
            {WISH_SORTS.map((key) => (
              <option key={key} value={key}>
                {S.wishlist.sort[key]}
              </option>
            ))}
            {/* Tabellrubriken kan sortera på en kolumn listan saknar: visa den, annars står väljaren på fel nyckel och den går inte att välja tillbaka. */}
            {!WISH_SORTS.includes(sort as (typeof WISH_SORTS)[number]) && <option value={sort}>{S.column[sort]}</option>}
          </select>
          <button className="fl-chip fl-chip--icon" title={S.cellar.sortDir[dir]} aria-label={S.cellar.sortDir[dir]} onClick={() => set({ dir: dir === 'asc' ? 'desc' : 'asc' })}>
            <IconArrow dir={dir} />
          </button>
          <div className="fl-seg" role="group">
            {(['list', 'table'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={view === v} onClick={() => set({ view: v })}>
                {S.cellar.view[v]}
              </button>
            ))}
          </div>
        </div>
        <div className="fl-chips fl-chips--scroll">
          <span className="fl-chips__label">{S.wishlist.show}</span>
          <button className="fl-chip" aria-pressed={kind === null} onClick={() => set({ kind: null, category: null })}>
            {S.wishlist.all}
          </button>
          {(['wine', 'spirit', 'beer'] as const).map((k) => (
            <button key={k} className="fl-chip" aria-pressed={kind === k} onClick={() => set({ kind: kind === k ? null : k, category: null })}>
              {S.wishlist[k]}
            </button>
          ))}
          {categories.length > 0 && <span className="fl-chips__sep" />}
          {categories.map((c) => (
            <button key={c} className="fl-chip" aria-pressed={category === c} onClick={() => set({ category: category === c ? null : c })}>
              {S.categoryShort[c] ?? c}
            </button>
          ))}
        </div>
      </div>

      {checkable > 0 && guest && (
        <div className="fl-stockbar">
          {locked ? (
            <Locked reason="stock" onClose={() => setLocked(false)} />
          ) : (
            <button type="button" className="fl-btn fl-btn--secondary" onClick={() => setLocked(true)}>
              {S.stock.checkAll(checkable)}
            </button>
          )}
        </div>
      )}

      {checkable > 0 && !guest && (
        <div className="fl-stockbar">
          {pickingStore || !store ? (
            <>
              <span className="fl-label">{S.stock.pick}</span>
              <StorePicker
                autoFocus={pickingStore}
                onPick={(id) => {
                  pickStore(id)
                  setPickingStore(false)
                  void checkAll(id)
                }}
              />
            </>
          ) : (
            <>
              <div className="fl-stockbar__row">
                <span className="fl-stockbar__store">
                  {store.city} · {store.address}
                </span>
                <button type="button" className="fl-textbtn" onClick={() => setPickingStore(true)}>
                  {S.stock.change}
                </button>
              </div>
              <button type="button" className="fl-btn fl-btn--secondary" disabled={checking} onClick={() => void checkAll(store.id)}>
                {checking ? S.stock.loading : S.stock.checkAll(checkable)}
              </button>
              {Object.keys(stock).length > 0 && <div className="fl-small fl-muted">{S.stock.summary(inStore, Object.keys(stock).length)}</div>}
              {missed > 0 && !checking && (
                <div className="fl-error" role="status">
                  {S.stock.failedSome(missed, checkable)}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {view === 'table' &&
        wished.length > 0 &&
        (visible.length === 0 ? (
          <p className="fl-muted">{S.wishlist.noMatch}</p>
        ) : (
          <CellarTable rows={visible} query={q} sort={sort} dir={dir} onSort={headerSort} onRemove={removeMany} columns={WISH_COLUMNS} hiddenAtStart={WISH_HIDDEN_AT_START} persistKey="flaskor.wishlist.columns" itemLabel={S.wishlist.items} />
        ))}
      {view === 'table' && wished.length === 0 && <p className="fl-muted">{S.wishlist.empty}</p>}

      <div className="fl-wishlist__listwrap" hidden={view === 'table'}>
        {wished.length === 0 && <p className="fl-muted">{S.wishlist.empty}</p>}
        {wished.length > 0 && visible.length === 0 && <p className="fl-muted">{S.wishlist.noMatch}</p>}
        {visible.length > 0 && (
          <div className="fl-card fl-list">
            {visible.map((d) => (
              <WishRow key={d.id} drink={d} stock={stock[d.id] ?? null} onBuy={() => setBuying(d)} />
            ))}
          </div>
        )}
      </div>

      {buying && (
        <BoughtSheet
          drink={buying}
          onCancel={() => setBuying(null)}
          onConfirm={async (count, price) => {
            // Sprit börjar oöppnad; en öppnad flaska registreras i Barskåpet.
            const saved = await patch(buying.id, { owned: true, count, price_paid: price })
            if (saved) setBuying(null)
            return saved
          }}
        />
      )}
    </div>
  )
}

function WishRow({ drink, stock, onBuy }: { drink: Drink; stock: Stock | null; onBuy: () => void }) {
  const gone = drink.availability === 'discontinued' || drink.availability === 'sold_out'
  const price = priceOf(drink)
  const source = drink.source_kind === 'systembolaget' ? availabilityText(drink) : drink.source_kind === 'caviste' ? S.wishlist.availability.unknown : null
  // Numret är en länk till produktsidan: där minns Systembolaget din valda butik, så lagret för den syns direkt.
  const number = drink.source_id ? (drink.source_kind === 'systembolaget' ? `${S.wishlist.number} ${articleNo(drink.source_id)}` : drink.source_kind === 'caviste' ? `CAV ${drink.source_id}` : null) : null
  const name = drink.vintage ? `${drink.name} ${drink.vintage}` : drink.name
  const category = drink.category ? (S.categoryShort[drink.category] ?? drink.category) : null
  return (
    <div className={gone ? 'fl-wish fl-wish--gone' : 'fl-wish'}>
      <Bottle url={drink.image_url} drink={drink} size="sm" />
      <div className="fl-wish__main" onClick={(e) => !(e.target as HTMLElement).closest('a') && navigate(detailPath(drink.id))}>
        <div className="fl-wish__name">
          <a className="fl-namelink" href={detailPath(drink.id)}>
            {name}
          </a>
          {category && <span className="fl-wish__cat">{category}</span>}
        </div>
        <div className="fl-wish__line">
          {price !== null && <span className="fl-wish__price">{kr(price)}</span>}
          {price !== null && (source || number) && ' · '}
          {source}
          {source && number && ' · '}
          {number &&
            (drink.source_url ? (
              <a className="fl-wish__link" href={drink.source_url} target="_blank" rel="noreferrer">
                {number}
                <IconExternal />
              </a>
            ) : (
              number
            ))}
          <Rating drink={drink} count />
        </div>
        {stock && <div className={stock.in_assortment && stock.stock > 0 ? 'fl-wish__stock' : 'fl-wish__stock fl-wish__stock--out'}>{stockText(stock)}</div>}
      </div>
      <button className={gone ? 'fl-btn fl-btn--sm fl-btn--secondary' : 'fl-btn fl-btn--sm fl-btn--primary'} onClick={onBuy}>
        {S.wishlist.bought}
      </button>
    </div>
  )
}

function BoughtSheet({ drink, onCancel, onConfirm }: { drink: Drink; onCancel: () => void; onConfirm: (count: number, price: number | null) => Promise<boolean> }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [count, setCount] = useState(1)
  // Raden visar dagspriset, annars det inskrivna priset; arket förifyller samma, så en egen rads pris inte nollas vid Köpt.
  const [price, setPrice] = useState(decimalText(priceOf(drink)))
  const { error } = useStore()
  /** Arket står kvar tills servern svarat, och felet visas här: raden överst ligger bakom arket. */
  const [state, setState] = useState<'open' | 'saving' | 'failed'>('open')
  const spirit = drink.kind === 'spirit'
  const priceOk = isDecimal(price)

  useEffect(() => {
    ref.current?.showModal()
  }, [])

  return (
    <dialog ref={ref} className="fl-sheet" onClose={onCancel} onClick={(e) => e.target === ref.current && onCancel()}>
      <div className="fl-sheet__body">
        <div className="fl-stack-4">
          <div className="fl-label">{S.wishlist.sheet.title}</div>
          <div className="fl-sheet__name">{drink.vintage ? `${drink.name} ${drink.vintage}` : drink.name}</div>
          <div className="fl-small fl-muted">{spirit ? S.wishlist.sheet.toBar : S.wishlist.sheet.toCellar}</div>
        </div>
        <div className="fl-sheet__fields">
          {/* Inte en label: en label skickar sina klick till första knappen i den, så ett tryck på "Antal" tog bort en flaska. */}
          <div className="fl-field">
            <span className="fl-label">{S.wishlist.sheet.count}</span>
            <div className="fl-counter">
              <button type="button" onClick={() => setCount((c) => Math.max(1, c - 1))} aria-label={S.wishlist.sheet.fewer}>
                <IconMinus />
              </button>
              <span>{count}</span>
              <button type="button" onClick={() => setCount((c) => c + 1)} aria-label={S.wishlist.sheet.more}>
                <IconPlus />
              </button>
            </div>
          </div>
          <label className="fl-field">
            <span className="fl-label">{S.wishlist.sheet.price}</span>
            <div className="fl-money">
              <input inputMode="decimal" value={price} aria-invalid={!priceOk} aria-describedby={priceOk ? undefined : 'fl-bought-price'} onChange={(e) => setPrice(e.target.value)} />
              <span>{S.units.kr}</span>
            </div>
          </label>
        </div>
        {!priceOk && (
          <p id="fl-bought-price" className="fl-error">
            {S.badNumber}
          </p>
        )}
        {state === 'failed' && (
          <p className="fl-error" role="alert">
            {error ?? S.error.generic}
          </p>
        )}
        <div className="fl-sheet__actions">
          <button type="button" className="fl-btn fl-btn--secondary" onClick={onCancel}>
            {S.wishlist.sheet.cancel}
          </button>
          <button type="button" className="fl-btn fl-btn--primary" disabled={!priceOk || state === 'saving'} onClick={() => { setState('saving'); void onConfirm(count, parseDecimal(price)).then((saved) => !saved && setState('failed')) }}>
            {state === 'saving' ? S.add.saving : spirit ? S.wishlist.sheet.confirmBar : S.wishlist.sheet.confirmCellar}
          </button>
        </div>
      </div>
    </dialog>
  )
}
