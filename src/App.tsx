import { useCallback, useEffect, useState } from 'react'
import { api, clearGate, findGate } from './api.ts'
import { isAuthConfigured, signOutUser, subscribeToAuth, type AuthUser } from './auth.ts'
import { dropBag } from './bag.ts'
import { dropAllDrafts } from './draft.ts'
import { kr } from './format.ts'
import { localCount, uploadLocal } from './local.ts'
import { MENU_KEY } from './menu.ts'
import { valueOf } from './sort.ts'
import { PATHS, useRoute } from './hash.ts'
import { IconAccount, IconAdd, IconBar, IconCellar, IconWishlist, Logo } from './icons.tsx'
import { useViewScroll } from './scroll.ts'
import { dropPlans } from './servingPlans.ts'
import { currentSession } from './session.ts'
import { SHOP_KEY } from './shop.ts'
import { storage } from './storage.ts'
import { StoreProvider, useStore } from './store.tsx'
import { S } from './strings.ts'
import { Account } from './views/Account.tsx'
import { Add } from './views/Add.tsx'
import { Bar } from './views/Bar.tsx'
import { Cellar } from './views/Cellar.tsx'
import { Detail } from './views/Detail.tsx'
import { Gate } from './views/Gate.tsx'
import { Import } from './views/Import.tsx'
import { Login, Verify } from './views/Login.tsx'
import { Menu } from './views/Menu.tsx'
import { Shop } from './views/Shop.tsx'
import { Toplist } from './views/Toplist.tsx'
import { Unpack } from './views/Unpack.tsx'
import { Wishlist } from './views/Wishlist.tsx'

const UID_KEY = 'flaskor.uid'
/** Gästläget valt på inloggningskortet (2026-09-15). Sparas så appen öppnar som gäst nästa gång också. */
const GUEST_KEY = 'flaskor.guest'
const BANNER_KEY = 'flaskor.guestBannerHidden'

function readFlag(key: string, kind: 'localStorage' | 'sessionStorage'): boolean {
  return storage(kind)?.getItem(key) === '1'
}

function writeFlag(key: string, kind: 'localStorage' | 'sessionStorage', on: boolean): void {
  try {
    if (on) storage(kind)?.setItem(key, '1')
    else storage(kind)?.removeItem(key)
  } catch {
    /* utan lagring gäller valet bara den här sidladdningen */
  }
}
const CACHE_KEY = 'flaskor.drinks'

export function App() {
  return isAuthConfigured() ? <SignedIn /> : <GateApp />
}

/** Utan Firebase-konfiguration (src/config.ts): grindkoden som före 2026-09-15. */
function GateApp() {
  const [unlocked, setUnlocked] = useState(() => findGate() !== null)
  if (!unlocked) return <Gate onUnlocked={() => setUnlocked(true)} />
  return (
    <StoreProvider
      onLocked={() => {
        clearGate()
        setUnlocked(false)
      }}
    >
      <Shell />
    </StoreProvider>
  )
}

function SignedIn() {
  // undefined tills Firebase svarat, sedan användaren eller null.
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined)
  // Vems uppstart som är klar. Inte en flagga: vid ett byte direkt från ett konto till ett annat gällde den gamla en rendering till.
  const [readyFor, setReadyFor] = useState<string | null>(null)
  const [guest, setGuestState] = useState(() => readFlag(GUEST_KEY, 'localStorage'))
  const setGuest = (on: boolean) => {
    writeFlag(GUEST_KEY, 'localStorage', on)
    setGuestState(on)
  }
  useEffect(() => subscribeToAuth((u) => setUser(u && { uid: u.uid, email: u.email, emailVerified: u.emailVerified })), [])

  const uid = user?.emailVerified ? user.uid : null
  useEffect(() => {
    setReadyFor(null)
    if (uid === null) return
    let stale = false
    const session = currentSession()
    void (async () => {
      // Ett annat konto än senast i den här webbläsaren: den cachade listan är inte dess.
      try {
        const last = localStorage.getItem(UID_KEY)
        if (last !== uid) localStorage.removeItem(CACHE_KEY)
        // Vinlistans dolda rader, serveringsplanerna och saldot i Handla i butiken är id:n i ett konto eller hos en gäst: uppladdade flaskor får nya.
        if (last !== uid || readFlag(GUEST_KEY, 'localStorage')) {
          localStorage.removeItem(MENU_KEY)
          localStorage.removeItem(SHOP_KEY)
          dropPlans()
        }
        // Utkasten också, men inte en gästs: de följer med in i kontot.
        if (last !== null && last !== uid) {
          localStorage.removeItem('flaskor.importDraft')
          dropAllDrafts()
          dropBag()
        }
        localStorage.setItem(UID_KEY, uid)
      } catch {
        /* cachen är en bekvämlighet */
      }
      // Grindkoden ger inte längre hushåll 1 (2026-09-16); en sparad kod från förr glöms bara.
      clearGate()
      // Från gästläget: de lokala flaskorna följer med när kontots hushåll är tomt. Har kontot redan flaskor
      // frågar Konto i stället, så inget blandas ihop utan att användaren valt det.
      writeFlag(GUEST_KEY, 'localStorage', false)
      if (localCount() > 0) {
        try {
          if ((await api.listDrinks()).length === 0 && !session.aborted) await uploadLocal()
        } catch (err) {
          console.error('lokala flaskor kunde inte laddas upp', err)
        }
      }
      if (!stale) setReadyFor(uid)
    })()
    return () => {
      stale = true
    }
  }, [uid])

  if (user === undefined) return <div className="fl-gate fl-muted">{S.login.loading}</div>
  if (user === null) {
    if (guest)
      return (
        <StoreProvider key="guest" guest onLocked={() => setGuest(false)} onSignIn={() => setGuest(false)}>
          <Shell />
        </StoreProvider>
      )
    return <Login onGuest={() => setGuest(true)} />
  }
  if (!user.emailVerified) return <Verify user={user} onVerified={setUser} />
  if (readyFor !== uid) return <div className="fl-gate fl-muted">{S.login.loading}</div>
  return (
    <StoreProvider key={user.uid} onLocked={() => void signOutUser()}>
      <Shell />
    </StoreProvider>
  )
}

const NAV = [
  { key: 'cellar', path: PATHS.cellar, label: S.nav.cellar, Icon: IconCellar },
  { key: 'wishlist', path: PATHS.wishlist, label: S.nav.wishlist, Icon: IconWishlist },
  { key: 'bar', path: PATHS.bar, label: S.nav.bar, Icon: IconBar },
  { key: 'add', path: PATHS.add, label: S.nav.add, Icon: IconAdd },
  { key: 'account', path: PATHS.account, label: S.nav.account, Icon: IconAccount },
] as const

function Shell() {
  const route = useRoute()
  useViewScroll()
  const { drinks, error, undo, undoing, runUndo, dismissUndo, guest, signIn, notice, dismissNotice } = useStore()
  // Påminnelsen överst kan döljas, men bara för den här sessionen: nästa besök syns den igen.
  const [bannerHidden, setBannerHidden] = useState(() => readFlag(BANNER_KEY, 'sessionStorage'))
  const [household, setHousehold] = useState<string | null>(null)
  const loadHousehold = useCallback(() => {
    if (guest) return setHousehold(S.guest.householdName)
    api.me().then((me) => setHousehold(me.household.name), () => setHousehold(null))
  }, [guest])
  useEffect(loadHousehold, [loadHousehold])
  // Detaljvyn hör till Källaren eller Barskåpet i navigeringen, importen och Packa upp till Lägg till, topplistan och Handla i butiken till Önskelistan.
  const active = route.view === 'detail' ? (drinks?.find((d) => d.id === route.id)?.kind === 'spirit' ? 'bar' : 'cellar') : route.view === 'import' || route.view === 'unpack' ? 'add' : route.view === 'toplist' || route.view === 'shop' ? 'wishlist' : route.view
  // Fliken och skärmläsarens sidbyte säger vilken vy som är öppen, inte bara "Flaskor" (2026-11-25).
  const viewTitle = route.view === 'menu' ? null : route.view === 'detail' ? drinks?.find((d) => d.id === route.id)?.name : route.view === 'import' ? S.import.title : route.view === 'unpack' ? S.unpack.title : route.view === 'toplist' ? S.toplist.title : route.view === 'shop' ? S.shop.title : S.nav[route.view]
  useEffect(() => {
    if (viewTitle === null) return // Vinlistan sätter sin egen rubrik
    document.title = viewTitle ? `${viewTitle} · ${S.appName}` : S.appName
  }, [viewTitle])
  const owned = drinks?.filter((d) => d.owned) ?? []
  const bottles = owned.reduce((sum, d) => sum + d.count, 0)
  const value = owned.reduce((sum, d) => sum + valueOf(d), 0)

  // Vinlistan visas för gäster: ingen navigering, inget hushållsvärde, inga påminnelser och ingen Ångra. Den väntar i nästa vy.
  const bare = route.view === 'menu'

  return (
    <div className={bare ? 'fl-app fl-app--bare' : 'fl-app'}>
      <nav className="fl-side" hidden={bare}>
        <a href={PATHS.cellar} className="fl-wordmark fl-wordmark--side">
          <Logo size={28} />
          <span>{S.appName}</span>
        </a>
        <div className="fl-side__links">
          {NAV.map(({ key, path, label, Icon }) => (
            <a key={key} href={path} className="fl-side__link" aria-current={active === key ? 'page' : undefined}>
              <Icon />
              {label}
            </a>
          ))}
        </div>
        <div className="fl-side__foot">
          {household}
          <br />
          {S.bottles(bottles)} · {kr(value)}
        </div>
      </nav>
      <main className="fl-main">
        {guest && !bannerHidden && !bare && (
          <div className="fl-guestbar" role="note">
            <span>
              <strong>{S.guest.banner}</strong>{' '}
              <button type="button" className="fl-guestbar__cta" onClick={signIn}>
                {S.guest.bannerCta}
              </button>{' '}
              {S.guest.bannerLead}
            </span>
            <button
              type="button"
              className="fl-guestbar__close"
              aria-label={S.guest.bannerClose}
              onClick={() => {
                writeFlag(BANNER_KEY, 'sessionStorage', true)
                setBannerHidden(true)
              }}
            >
              ×
            </button>
          </div>
        )}
        {error && <div className="fl-error fl-error--bar" role="alert">{error}</div>}
        {route.view === 'cellar' && <Cellar />}
        {route.view === 'wishlist' && <Wishlist />}
        {route.view === 'toplist' && <Toplist />}
        {route.view === 'shop' && <Shop />}
        {route.view === 'bar' && <Bar />}
        {route.view === 'add' && <Add key={route.q} q={route.q} />}
        {route.view === 'import' && <Import />}
        {route.view === 'unpack' && <Unpack />}
        {route.view === 'menu' && <Menu from={route.from} />}
        {route.view === 'account' && <Account onAccountChanged={loadHousehold} />}
        {/* key: en annan flaska är en ny vy, annars följer Ändra-formuläret och ett armerat Ta bort med till nästa rad. */}
        {route.view === 'detail' && <Detail key={route.id} id={route.id} />}
      </main>
      {notice && !undo && !bare && (
        <div className="fl-undo" role="status">
          <span>{notice}</span>
          <button type="button" onClick={signIn}>
            {S.guest.bannerCta}
          </button>
          <button type="button" className="fl-undo__close" aria-label={S.undo.close} onClick={dismissNotice}>
            ×
          </button>
        </div>
      )}
      {undo && !bare && (
        <div className="fl-undo" role="status">
          <span>{undo}</span>
          <button type="button" disabled={undoing} onClick={runUndo}>
            {S.undo.undo}
          </button>
          <button type="button" className="fl-undo__close" aria-label={S.undo.close} onClick={dismissUndo}>
            ×
          </button>
        </div>
      )}
      <nav className="fl-bottom" hidden={bare}>
        {NAV.map(({ key, path, label, Icon }) => (
          <a key={key} href={path} className="fl-bottom__link" aria-current={active === key ? 'page' : undefined}>
            <Icon />
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}
