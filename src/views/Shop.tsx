import { useEffect, useState, type ReactNode } from 'react'
import { FatalError } from '../../shared/errors.ts'
import type { Drink } from '../../shared/types.ts'
import { changeBag, useBag } from '../bag.ts'
import { Locked } from '../components/Locked.tsx'
import { checkStock, hasStock, StorePicker, stockText, useSavedStore } from '../components/Stock.tsx'
import { checkedAt, kr } from '../format.ts'
import { PATHS } from '../hash.ts'
import { IconCheck, IconMinus, IconPlus } from '../icons.tsx'
import { latest } from '../latest.ts'
import { patient } from '../patient.ts'
import { usePersisted } from '../persist.ts'
import { currentSession } from '../session.ts'
import { askOrder, knownStock, oldestAt, shelfOf, SHOP_INITIAL, SHOP_KEY, shopGroups, type ShopStock } from '../shop.ts'
import { priceOf } from '../sort.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'
import { bottles, findRow, put, step, total, wishRow, type BagRow } from '../unpack.ts'
import { Bottle } from './Add.tsx'

// Handla i butiken (2026-12-30): önskelistan i hyllordning, och ett tryck per flaska lägger den i Kassen (Packa upp).
// Reglerna ligger i src/shop.ts. Lagret frågas bara på knapptryck, i Önskelistans takt.

const BATCH = 4

export function Shop() {
  const { drinks, guest, undo, notice } = useStore()
  const { rows: bag, saving } = useBag()
  const [state, set] = usePersisted(SHOP_KEY, SHOP_INITIAL)
  const [store, pickStore] = useSavedStore()
  const [picking, setPicking] = useState(false)
  /** Väljaren har varit öppen: Byt butik får tillbaka fokus när den ritas igen. */
  const [picked, setPicked] = useState(false)
  const [locked, setLocked] = useState(false)
  /** `first`: det finns inget äldre saldo i butiken att visa under tiden. */
  const [checking, setChecking] = useState<'first' | 'again' | null>(null)
  /** Minuttaket är nått och resten väntar ut det. */
  const [waiting, setWaiting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [startCheck] = useState(() => latest<'stock'>())

  // Lämnas vyn stannar kollen.
  useEffect(() => () => void startCheck('stock'), [startCheck])

  if (drinks === null) return <div className="fl-muted">{S.loading}</div>
  const wished = drinks.filter((d) => !d.owned)
  const rows = wished.filter(hasStock)
  const stock = guest ? {} : knownStock(state, store?.id ?? null, rows)
  const { here, unchecked, absent } = shopGroups(rows, stock)
  const at = oldestAt(stock)
  // Först när hela kollen är klar: listan ska inte flytta sig uppåt mitt i ett tryck.
  const compact = at !== null && checking !== 'first'
  const sum = total(bag)
  const inBag = (d: Drink) => findRow(bag, wishRow(d))

  function closePicker() {
    setPicking(false)
    setPicked(true)
  }

  async function check(storeId: string) {
    const session = currentSession()
    // Byts butiken under körningen tar den nya körningen över: två butikers saldon får inte blandas.
    const isLatest = startCheck('stock')
    const live = () => !session.aborted && isLatest()
    const queue = askOrder(rows)
    let found = knownStock(state, storeId, rows)
    let answered = 0
    let missed = 0
    setChecking(Object.keys(found).length === 0 ? 'first' : 'again')
    setWaiting(false)
    setError(null)
    for (let i = 0; i < queue.length; i += BATCH) {
      // Pausen är Önskelistans: utan den stängde Systembolaget av nyckeln 2026-09-11.
      if (i > 0) await new Promise((r) => setTimeout(r, 400))
      if (!live()) return
      const batch = await Promise.allSettled(
        queue.slice(i, i + BATCH).map(async (d): Promise<[number, ShopStock]> => {
          const value = await patient(session, () => checkStock(d.id, storeId), (on) => isLatest() && setWaiting(on))
          return [d.id, { ...value, at: new Date().toISOString() }]
        }),
      )
      if (!live()) return
      const done = batch.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
      missed += batch.length - done.length
      if (done.length === 0) {
        // Ingen svarade: fråga inte vidare. Det som redan är hämtat ligger kvar.
        const { reason } = batch[0] as PromiseRejectedResult
        setError(reason instanceof FatalError && reason.status === 429 ? S.toplist.tooMany : answered === 0 ? S.stock.failed : S.shop.stopped)
        return setChecking(null)
      }
      answered += done.length
      found = { ...found, ...Object.fromEntries(done) }
      set({ store: storeId, stock: found })
    }
    if (missed > 0) setError(S.stock.failedSome(missed, queue.length))
    setChecking(null)
  }

  const list = (drinks: Drink[]) => (
    <ul className="fl-card fl-shop__rows">
      {drinks.map((d) => (
        <ShopRow key={d.id} drink={d} stock={stock[d.id]} inBag={inBag(d)} disabled={saving !== null} />
      ))}
    </ul>
  )

  return (
    <div className={undo !== null || notice !== null ? 'fl-wishlist fl-shop fl-unpack--raised' : 'fl-wishlist fl-shop'}>
      <div className="fl-crumbs">
        <a href={PATHS.wishlist}>{S.nav.wishlist}</a>
      </div>
      <div className="fl-head">
        <h1>{S.shop.title}</h1>
      </div>

      {rows.length === 0 ? (
        <p>
          {S.shop.empty} <a href={PATHS.wishlist}>{S.shop.toWishlist}</a>
        </p>
      ) : (
        <>
          {!compact && <p className="fl-muted">{S.shop.lead}</p>}
          {guest ? (
            locked ? (
              <Locked reason="stock" onClose={() => setLocked(false)} />
            ) : (
              <button type="button" className="fl-btn fl-btn--primary" onClick={() => setLocked(true)}>
                {S.toplist.check}
              </button>
            )
          ) : (
            <div className="fl-stockbar">
              {picking || !store ? (
                <>
                  <span className="fl-label">{S.stock.pick}</span>
                  <StorePicker
                    autoFocus={picking}
                    onPick={(id) => {
                      pickStore(id)
                      closePicker()
                      void check(id)
                    }}
                  />
                  {store && (
                    <button type="button" className="fl-textbtn" onClick={closePicker}>
                      {S.shop.cancel}
                    </button>
                  )}
                </>
              ) : (
                <>
                  <div className="fl-stockbar__row">
                    <span className="fl-stockbar__store">
                      {store.city} · {store.address}
                    </span>
                    <button type="button" className="fl-textbtn" autoFocus={picked} onClick={() => setPicking(true)}>
                      {S.stock.change}
                    </button>
                  </div>
                  <div className={compact ? 'fl-stockbar__row fl-shop__check' : 'fl-shop__check'}>
                    {compact && <span className="fl-small fl-muted">{S.toplist.checked(checkedAt(at))}</span>}
                    {/* Inte disabled: då tappar tangentbordet sin plats varje gång lagret kollas. */}
                    <button type="button" className={compact ? 'fl-textbtn' : 'fl-btn fl-btn--primary'} aria-disabled={checking !== null} onClick={() => checking === null && void check(store.id)}>
                      {checking ? S.stock.loading : compact ? S.toplist.again : S.toplist.check}
                    </button>
                  </div>
                  {waiting && checking && (
                    <div className="fl-small" role="status">
                      {S.toplist.waiting}
                    </div>
                  )}
                  {error && !checking && (
                    <div className="fl-error" role="alert">
                      {error}
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {here.length > 0 && (
            <section className="fl-stack-8">
              <GroupHead title={S.shop.here} n={here.length} />
              {list(here)}
            </section>
          )}
          {at !== null && here.length === 0 && unchecked.length === 0 && !checking && <p>{S.shop.noneHere}</p>}
          {unchecked.length > 0 && (
            <section className="fl-stack-8">
              <GroupHead title={at === null ? S.shop.toBuy : S.shop.unchecked} n={unchecked.length} />
              {list(unchecked)}
            </section>
          )}
          {absent.length > 0 && (
            <Absent n={absent.length} picked={absent.some(inBag)}>
              {list(absent)}
            </Absent>
          )}
          {at !== null && <p className="fl-small fl-muted">{S.toplist.hint}</p>}
        </>
      )}
      {wished.length > rows.length && <p className="fl-small fl-muted">{S.shop.noNumber(wished.length - rows.length)}</p>}

      {bag.length > 0 && (
        <div className="fl-bag__bar fl-shop__bar">
          <span className="fl-amount">
            {S.bottles(bottles(bag))}
            {sum !== null && ` · ${kr(sum)}`}
          </span>
          <a className="fl-btn fl-btn--primary" href={PATHS.unpack}>
            {S.unpack.title}
          </a>
        </div>
      )}
    </div>
  )
}

function GroupHead({ title, n }: { title: string; n: number }) {
  return (
    <h2 className="fl-title fl-shop__head">
      {title} <span className="fl-head__count">{n}</span>
    </h2>
  )
}

/** Hopfälld, men öppnas när något där är avbockat: annars försvinner flaskan ur sikte fast den räknas längst ned. */
function Absent({ n, picked, children }: { n: number; picked: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(picked)
  useEffect(() => {
    if (picked) setOpen(true)
  }, [picked])
  return (
    <details className="fl-shop__absent" open={open} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>{S.shop.absent(n)}</summary>
      {children}
    </details>
  )
}

/** Hela raden är knappen. Stegaren är ett syskon, aldrig inuti den. */
function ShopRow({ drink, stock, inBag, disabled }: { drink: Drink; stock: ShopStock | undefined; inBag: BagRow | null; disabled: boolean }) {
  const name = drink.vintage ? `${drink.name} ${drink.vintage}` : drink.name
  const price = priceOf(drink)
  const here = stock !== undefined && stock.in_assortment && stock.stock > 0
  const shelf = here ? shelfOf(stock) : null
  const status = stock && (here ? S.stock.count(stock.stock, null) : stockText(stock))
  return (
    <li className="fl-shop__row">
      <button
        type="button"
        className="fl-shop__pick"
        aria-pressed={inBag !== null}
        disabled={disabled}
        onClick={() => changeBag((all) => (inBag ? all.filter((r) => r.key !== inBag.key) : put(all, wishRow(drink))))}
      >
        <span className="fl-shop__mark">{inBag && <IconCheck />}</span>
        <Bottle url={drink.image_url} drink={drink} size="sm" />
        <span className="fl-shop__text">
          {here && (
            <span className="fl-shop__shelf">
              {shelf === null ? (
                S.shop.noShelf
              ) : (
                <>
                  {S.shop.shelf} <strong>{shelf}</strong>
                </>
              )}
            </span>
          )}
          <span className="fl-shop__name">{name}</span>
          <span className="fl-small fl-muted fl-nums">{[price !== null && kr(price), status].filter(Boolean).join(' · ')}</span>
        </span>
      </button>
      {inBag && (
        <div className="fl-stepper fl-stepper--touch fl-bag__count fl-shop__count">
          <button
            type="button"
            disabled={disabled}
            aria-label={inBag.count === 1 ? S.unpack.removeOne(name) : S.unpack.fewer(name)}
            onClick={(e) => {
              // Minus på den sista tar bort stegaren: tangentbordet fortsätter från raden.
              if (inBag.count === 1) e.currentTarget.closest('li')?.querySelector('button')?.focus()
              changeBag((all) => step(all, inBag.key, -1))
            }}
          >
            <IconMinus />
          </button>
          <span className="fl-nums">{inBag.count}</span>
          <button type="button" disabled={disabled} aria-label={S.unpack.oneMore(name)} onClick={() => changeBag((all) => step(all, inBag.key, 1))}>
            <IconPlus />
          </button>
        </div>
      )}
    </li>
  )
}
