import { useCallback, useEffect, useRef, useState } from 'react'
import { FatalError } from '../../shared/errors.ts'
import { STOCK_BATCH, type Carried, type TopRating, type TopStock, type TopWine } from '../../shared/ratings.ts'
import { api } from '../api.ts'
import { Locked } from '../components/Locked.tsx'
import { StorePicker, useSavedStore } from '../components/Stock.tsx'
import { articleNo, checkedAt, dayMonth, decimalText, kr, volume } from '../format.ts'
import { detailPath, PATHS } from '../hash.ts'
import { IconExternal } from '../icons.tsx'
import { latest } from '../latest.ts'
import { patient } from '../patient.ts'
import { usePersisted } from '../persist.ts'
import { currentSession } from '../session.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { CHECK_MAX, inFilter, isOld, PRICES, sortWines, toCheck, type PriceKey, type TopFilter, type TopSort } from '../toplist.ts'
import { Bottle } from './Add.tsx'

// Topplistan i butiken (2026-12-25): stå i en butik, tryck en gång, se vilka högt betygsatta viner som finns på hyllan.
// Listan kommer ur vår egen databas, och butikens sortimentslista säger vilka viner som är värda att fråga om.
// Systembolaget frågas bara på knapptryck, i Önskelistans takt.

interface ToplistState extends TopFilter {
  sort: TopSort
  /** Senaste listan och kollen sparas, så vyn fungerar i en butik utan täckning. Tiden står alltid bredvid saldot. */
  wines: TopWine[] | null
  store: string | null
  at: string | null
  stock: Record<string, TopStock>
  /** Butikens sortimentslista, bara de betygsatta vinerna. */
  carried: (Carried & { store: string }) | null
}

const INITIAL: ToplistState = { category: null, price: 'all', sort: 'rating', wines: null, store: null, at: null, stock: {}, carried: null }

export function Toplist() {
  const { guest } = useStore()
  const [state, set] = usePersisted<ToplistState>('flaskor.toplist', INITIAL)
  const { category, price, sort, wines } = state
  const [store, pickStore] = useSavedStore()
  const [picking, setPicking] = useState(false)
  const [checking, setChecking] = useState(false)
  /** Minuttaket är nått och resten väntar ut det. */
  const [waiting, setWaiting] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** Butiken vars lista inte gick att hämta, eller null. */
  const [noList, setNoList] = useState<string | null>(null)
  const [startCheck] = useState(() => latest<'stock'>())
  const asking = useRef<{ store: string; list: Promise<string[] | null> } | null>(null)

  /** Butikens lista, hämtad en gång per butik och besök. Null när den inte går att få: då frågas det i den gamla ordningen. */
  const loadCarried = useCallback(
    (storeId: string): Promise<string[] | null> => {
      if (asking.current?.store === storeId) return asking.current.list
      const mine = {
        store: storeId,
        list: api.carried(storeId).then(
          (c) => {
            if (asking.current === mine) {
              set({ carried: { ...c, store: storeId } })
              setNoList(null)
            }
            return c.numbers
          },
          () => {
            // Nästa tryck får försöka igen.
            if (asking.current === mine) {
              asking.current = null
              setNoList(storeId)
            }
            return null
          },
        ),
      }
      asking.current = mine
      return mine.list
    },
    [set],
  )

  useEffect(() => {
    if (guest) return
    let gone = false
    api.toplist().then(
      (list) => !gone && set({ wines: list }),
      () => !gone && setLoadFailed(true),
    )
    return () => {
      gone = true
      startCheck('stock')
    }
  }, [guest, set, startCheck])

  const storeId = store?.id
  useEffect(() => {
    if (!guest && storeId !== undefined) void loadCarried(storeId)
  }, [guest, storeId, loadCarried])

  // Saldot hör till butiken det hämtades i: har butiken bytts i en annan vy gäller det inte här.
  const stock = store !== null && state.store === store.id ? state.stock : {}
  const chosen = (wines ?? []).filter((w) => inFilter(w, { category, price }))
  // En lista från ett tidigare besök duger när en ny inte går att hämta: datumet står bredvid.
  const carried = store !== null && state.carried?.store === store.id ? state.carried : null
  const { main, extra } = toCheck(chosen, stock, carried?.numbers ?? null)
  const asked = chosen.length - main.length - extra.length
  const here = sortWines(chosen.filter((w) => (stock[w.number]?.stock ?? 0) > 0), sort)
  // Vanligaste typen först: Rött och Vitt ska synas utan att rulla chipsen.
  const inCategory = (c: string) => (wines ?? []).filter((w) => w.category === c).length
  const categories = [...new Set([...(wines ?? []).map((w) => w.category), category].filter((c) => c !== null))].sort((a, b) => inCategory(b) - inCategory(a))

  async function check(storeId: string, known: Record<string, TopStock>, beyond = false) {
    const session = currentSession()
    const isLatest = startCheck('stock')
    let found = known
    setChecking(true)
    setWaiting(false)
    setError(null)
    const saved = state.carried?.store === storeId ? state.carried.numbers : null
    const queue = toCheck(chosen, known, (await loadCarried(storeId)) ?? saved)
    if (session.aborted || !isLatest()) return
    const rows = (beyond ? queue.extra : queue.main).slice(0, CHECK_MAX)
    try {
      for (let i = 0; i < rows.length; i += STOCK_BATCH) {
        if (i > 0) await new Promise((r) => setTimeout(r, 400))
        if (session.aborted || !isLatest()) return
        // Två tryck i rad är fler frågor än minuttaket: vänta ut det i stället för att be om ett tryck till.
        const numbers = rows.slice(i, i + STOCK_BATCH).map((w) => w.number)
        const answer = await patient(session, () => api.toplistStock(storeId, numbers), (on) => isLatest() && setWaiting(on))
        if (session.aborted || !isLatest()) return
        found = { ...found, ...Object.fromEntries(answer.map((s) => [s.number, s])) }
        // Först nu ersätts det gamla saldot: Kolla om utan täckning ska inte ta bort listan man redan har.
        set({ store: storeId, stock: found, at: new Date().toISOString() })
        // Ett uteblivet svar kan betyda att Systembolaget börjat neka: stanna här i stället för att fråga vidare.
        if (answer.some((s) => s.stock === null)) return setError(S.toplist.stopped)
      }
    } catch (err) {
      if (isLatest()) setError(err instanceof FatalError && err.status === 429 ? S.toplist.tooMany : Object.keys(found).length > 0 ? S.toplist.stopped : S.toplist.failed)
    } finally {
      if (isLatest()) setChecking(false)
    }
  }

  return (
    <div className="fl-wishlist">
      <div className="fl-crumbs">
        <a href={PATHS.wishlist}>{S.nav.wishlist}</a>
      </div>
      <div className="fl-head">
        <h1>{S.toplist.title}</h1>
      </div>
      <p className="fl-muted">{S.toplist.lead}</p>

      {guest ? (
        <Locked reason="toplist" />
      ) : wines === null ? (
        <p className={loadFailed ? 'fl-error' : 'fl-muted'} role="status">
          {loadFailed ? S.toplist.loadFailed : S.loading}
        </p>
      ) : wines.length === 0 ? (
        <p className="fl-muted">{S.toplist.empty}</p>
      ) : (
        <>
          <div className="fl-toolbar">
            <div className="fl-chips fl-chips--scroll">
              <button type="button" className="fl-chip" aria-pressed={category === null} onClick={() => set({ category: null })}>
                {S.wishlist.all}
              </button>
              {categories.map((c) => (
                <button key={c} type="button" className="fl-chip" aria-pressed={category === c} onClick={() => set({ category: category === c ? null : c })}>
                  {S.categoryShort[c] ?? c}
                </button>
              ))}
            </div>
            <div className="fl-sortrow">
              <select className="fl-chip fl-chip--select" aria-label={S.toplist.priceLabel} value={price} onChange={(e) => set({ price: e.target.value as PriceKey })}>
                {(Object.keys(PRICES) as PriceKey[]).map((k) => (
                  <option key={k} value={k}>
                    {S.toplist.prices[k]}
                  </option>
                ))}
              </select>
              <select className="fl-chip fl-chip--select" aria-label={S.wishlist.sortLabel} value={sort} onChange={(e) => set({ sort: e.target.value as TopSort })}>
                {(['rating', 'price'] as const).map((k) => (
                  <option key={k} value={k}>
                    {S.toplist.sort[k]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="fl-stockbar">
            {picking || !store ? (
              <>
                <span className="fl-label">{S.stock.pick}</span>
                <StorePicker
                  autoFocus={picking}
                  onPick={(id) => {
                    pickStore(id)
                    setPicking(false)
                    void check(id, {})
                  }}
                />
              </>
            ) : (
              <>
                <div className="fl-stockbar__row">
                  <span className="fl-stockbar__store">
                    {store.city} · {store.address}
                  </span>
                  <button type="button" className="fl-textbtn" onClick={() => setPicking(true)}>
                    {S.stock.change}
                  </button>
                </div>
                {(main.length > 0 || checking) && (
                  <button type="button" className={asked === 0 ? 'fl-btn fl-btn--primary' : 'fl-btn fl-btn--secondary'} disabled={checking} onClick={() => void check(store.id, stock)}>
                    {checking ? S.stock.loading : asked === 0 ? S.toplist.check : S.toplist.checkMore(Math.min(main.length, CHECK_MAX))}
                  </button>
                )}
                <div className="fl-small fl-muted" role="status">
                  {chosen.length === 0 ? S.toplist.noMatch : asked > 0 ? S.toplist.summary(here.length, asked, main.length) : carried ? S.toplist.expected(main.length) : S.toplist.matching(main.length)}
                </div>
                {carried && isOld(carried.at) && <div className="fl-small fl-muted">{S.toplist.oldList(dayMonth(carried.at))}</div>}
                {!carried && noList === store.id && <div className="fl-small fl-muted">{S.toplist.noList}</div>}
                {main.length === 0 && extra.length > 0 && !checking && (
                  <button type="button" className="fl-textbtn fl-top__more" onClick={() => void check(store.id, stock, true)}>
                    {S.toplist.beyond(Math.min(extra.length, CHECK_MAX))}
                  </button>
                )}
                {waiting && checking && <div className="fl-small" role="status">{S.toplist.waiting}</div>}
                {error && !checking && (
                  <div className="fl-error" role="alert">
                    {error}
                  </div>
                )}
                {asked > 0 && state.at !== null && !checking && (
                  <div className="fl-stockbar__row fl-small fl-muted">
                    <span>{S.toplist.checked(checkedAt(state.at))}</span>
                    <button type="button" className="fl-textbtn" onClick={() => void check(store.id, {})}>
                      {S.toplist.again}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>

          {here.length > 0 && (
            <>
              <div className="fl-card fl-list">
                {here.map((w) => (
                  <TopRow key={w.number} wine={w} stock={stock[w.number]!} />
                ))}
              </div>
              <p className="fl-small fl-muted">{S.toplist.hint}</p>
            </>
          )}
        </>
      )}
    </div>
  )
}

function TopRow({ wine, stock }: { wine: TopWine; stock: TopStock }) {
  const { drinks, add } = useStore()
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')
  // Samma nyckel vid ett nytt försök, så ett svar som kom bort inte ger två rader.
  const once = useRef('')
  const mine = drinks?.find((d) => d.source_kind === 'systembolaget' && d.source_id === wine.number)

  async function wish() {
    if (once.current === '') once.current = crypto.randomUUID()
    setState('saving')
    try {
      await add({ ...(await api.preview(wine.number)), count: 0 }, once.current)
      setState('idle')
    } catch {
      setState('failed')
    }
  }

  return (
    <div className="fl-wish fl-top">
      <Bottle url={wine.image_url} drink={{ ...wine, kind: 'wine' }} size="sm" />
      <div className="fl-wish__main">
        <div className="fl-wish__name">
          {wine.vintage ? `${wine.name} ${wine.vintage}` : wine.name}
          {wine.category && <span className="fl-wish__cat">{S.categoryShort[wine.category] ?? wine.category}</span>}
        </div>
        <div className="fl-top__stock">{S.stock.count(stock.stock ?? 0, stock.shelf)}</div>
        <div className="fl-wish__line">
          {wine.price !== null && <span className="fl-wish__price">{kr(wine.price)}</span>}
          {wine.price !== null && ' · '}
          {wine.volume_ml !== null && `${volume(wine.volume_ml)} · `}
          <a className="fl-wish__link" href={`https://www.systembolaget.se/produkt/vin/x-${wine.number}/`} target="_blank" rel="noreferrer">
            {S.wishlist.number} {articleNo(wine.number)}
            <IconExternal />
          </a>
        </div>
        {wine.ratings.map((r) => (
          <RatingLine key={r.source} rating={r} sold={wine.vintage} />
        ))}
        <div className="fl-top__action">
          {mine ? (
            <a href={detailPath(mine.id)}>{!mine.owned ? S.toplist.wished : mine.count > 0 || mine.open_level !== null ? S.toplist.owned : S.toplist.finished}</a>
          ) : (
            <button type="button" className="fl-btn fl-btn--sm fl-btn--secondary" disabled={state === 'saving'} onClick={() => void wish()}>
              {state === 'saving' ? S.add.saving : S.add.toWishlist}
            </button>
          )}
          {state === 'failed' && !mine && (
            <span className="fl-error" role="alert">
              {S.toplist.addFailed}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/** Betyget på källans egen skala, länkat dit, och om det gäller årgången som säljs. */
function RatingLine({ rating: r, sold }: { rating: TopRating; sold: number | null }) {
  const vintage = r.match === 'other' ? S.toplist.otherVintage(r.vintage, sold) : r.match === 'same' ? (r.vintage === 'NV' ? S.toplist.noVintage : S.toplist.sameVintage(r.vintage)) : r.vintage === '' ? S.toplist.unstatedVintage : S.toplist.unknownVintage
  return (
    <div className="fl-top__rating">
      <a href={r.url} target="_blank" rel="noreferrer">
        {r.score !== null ? S.toplist.score(decimalText(r.score)) : S.toplist.listed}
        {` · ${S.toplist.source[r.source]}`}
        <IconExternal />
      </a>
      <span className="fl-muted">{[r.note, r.rated_on ? S.toplist.ratedOn(r.rated_on.slice(0, 4)) : null].filter(Boolean).join(' · ')}</span>
      <span className={r.match === 'other' ? 'fl-top__old' : 'fl-muted'}>{vintage}</span>
    </div>
  )
}
