import { FIREBASE } from './config.ts'
import { UnauthorizedError } from '../shared/errors.ts'
import { dropBag } from './bag.ts'
import { MENU_KEY } from './menu.ts'
import { dropPlans } from './servingPlans.ts'
import { endSession } from './session.ts'
import { SHOP_KEY } from './shop.ts'
import { storage } from './storage.ts'

/**
 * Firebase Auth laddad från Googles CDN vid behov, som i Beefcake, Grammat och Sipdeck. Inget npm-beroende:
 * SDK:n är stor och byts sällan. Typerna nedan täcker exakt det vi anropar.
 */
export interface AuthUser {
  uid: string
  email: string | null
  emailVerified: boolean
}

interface FirebaseUser extends AuthUser {
  getIdToken(forceRefresh?: boolean): Promise<string>
  reload(): Promise<void>
}
interface FirebaseApp {
  readonly name: string
}
interface Auth {
  currentUser: FirebaseUser | null
}
interface AppModule {
  initializeApp(config: typeof FIREBASE): FirebaseApp
}
interface AuthModule {
  getAuth(app: FirebaseApp): Auth
  onAuthStateChanged(auth: Auth, next: (user: FirebaseUser | null) => void): () => void
  GoogleAuthProvider: new () => unknown
  signInWithPopup(auth: Auth, provider: unknown): Promise<unknown>
  signInWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<unknown>
  createUserWithEmailAndPassword(auth: Auth, email: string, password: string): Promise<unknown>
  sendEmailVerification(user: FirebaseUser): Promise<void>
  sendPasswordResetEmail(auth: Auth, email: string): Promise<void>
  signOut(auth: Auth): Promise<void>
  deleteUser(user: FirebaseUser): Promise<void>
}

const SDK = 'https://www.gstatic.com/firebasejs/12.19.0'
interface Firebase {
  auth: Auth
  mod: AuthModule
}
let loading: Promise<Firebase> | null = null
/** Den som väntar på inloggningen (subscribeToAuth): kopplas in när SDK:n laddats, också om det blev först vid ett senare försök. */
let attach: ((firebase: Firebase) => void) | null = null

export function isAuthConfigured(): boolean {
  return FIREBASE.apiKey.length > 0
}

function firebase(): Promise<Firebase> {
  if (!isAuthConfigured()) return Promise.reject(new Error('Inloggningen är inte konfigurerad.'))
  loading ??= (async () => {
    const [app, mod] = await Promise.all([
      import(/* @vite-ignore */ `${SDK}/firebase-app.js`) as Promise<AppModule>,
      import(/* @vite-ignore */ `${SDK}/firebase-auth.js`) as Promise<AuthModule>,
    ])
    const loaded = { auth: mod.getAuth(app.initializeApp(FIREBASE)), mod }
    attach?.(loaded)
    return loaded
  })().catch((err: unknown) => {
    // Utan nät vid starten: nästa försök laddar på nytt, annars gick det inte att logga in förrän sidan laddats om.
    loading = null
    throw err
  })
  return loading
}

export function subscribeToAuth(next: (user: AuthUser | null) => void): () => void {
  let unsubscribe: (() => void) | null = null
  let cancelled = false
  let uid: string | null = null
  attach = ({ auth, mod }) => {
    if (cancelled || unsubscribe) return
    unsubscribe = mod.onAuthStateChanged(auth, (user) => {
      // Direkt, inte när React hunnit rita om: en väntande import får inte hinna göra ett anrop som nästa konto.
      if ((user?.uid ?? null) !== uid) endSession()
      uid = user?.uid ?? null
      next(user)
    })
  }
  const connect = () => firebase().then((loaded) => attach?.(loaded))
  connect().catch((err: unknown) => {
    console.error('Firebase kunde inte laddas:', err)
    next(null)
  })
  const onOnline = () => void connect().catch(() => undefined)
  window.addEventListener('online', onOnline)
  return () => {
    cancelled = true
    window.removeEventListener('online', onOnline)
    unsubscribe?.()
  }
}

/** Firebase har dömt ut inloggningen: den går inte att förnya, till skillnad från ett nätfel. */
const DEAD_LOGIN = ['auth/user-token-expired', 'auth/user-disabled', 'auth/user-not-found', 'auth/invalid-user-token']

/** Kastar UnauthorizedError när ingen är inloggad. Andra fel betyder att den inloggades token inte gick att förnya just nu. */
export async function getIdToken(fresh = false): Promise<string> {
  const user = await firebase().then(({ auth }) => auth.currentUser, () => null)
  if (!user) throw new UnauthorizedError('not signed in')
  try {
    return await user.getIdToken(fresh)
  } catch (error) {
    if (DEAD_LOGIN.includes(String((error as { code?: unknown }).code))) throw new UnauthorizedError('login no longer valid')
    throw error
  }
}

export async function signInWithGoogle(): Promise<void> {
  const { auth, mod } = await firebase()
  await mod.signInWithPopup(auth, new mod.GoogleAuthProvider())
}

export async function signInWithEmail(email: string, password: string): Promise<void> {
  const { auth, mod } = await firebase()
  await mod.signInWithEmailAndPassword(auth, email, password)
}

/** Nytt konto med e-post: Firebase skickar bekräftelsemejlet, Workern släpper bara in bekräftade adresser. */
export async function registerWithEmail(email: string, password: string): Promise<void> {
  const { auth, mod } = await firebase()
  await mod.createUserWithEmailAndPassword(auth, email, password)
  if (auth.currentUser) await mod.sendEmailVerification(auth.currentUser)
}

export async function resendVerification(): Promise<void> {
  const { auth, mod } = await firebase()
  if (auth.currentUser) await mod.sendEmailVerification(auth.currentUser)
}

/** Läser om användaren, till exempel efter att bekräftelselänken klickats i en annan flik. Tvingar fram en ny token med flaggan satt. */
export async function refreshUser(): Promise<AuthUser | null> {
  const { auth } = await firebase()
  await auth.currentUser?.reload()
  await auth.currentUser?.getIdToken(true)
  return auth.currentUser
}

export async function sendPasswordReset(email: string): Promise<void> {
  const { auth, mod } = await firebase()
  await mod.sendPasswordResetEmail(auth, email)
}

/** Loggar ut och tar bort kontots cachade källare från enheten (OWASP 2026-10-16, A07): på en delad dator ska nästa person inte kunna läsa den. */
export async function signOutUser(): Promise<void> {
  const { auth, mod } = await firebase()
  await mod.signOut(auth)
  forgetCellar()
}

function forgetCellar(): void {
  endSession()
  for (const key of ['flaskor.drinks', 'flaskor.uid', 'flaskor.importDraft', 'flaskor.formDrafts', MENU_KEY, SHOP_KEY]) storage()?.removeItem(key)
  dropBag()
  dropPlans()
}

/**
 * Tar bort Firebase-kontot. Kastar auth/requires-recent-login om inloggningen är gammal; då loggas man in igen och försöker på nytt.
 * Den cachade källaren rensas först (OWASP 2026-11-24): hushållet är redan raderat på servern när den här körs.
 * `session` är den som gällde vid trycket: har kontot bytts under tiden är currentUser någon annan, som inte ska raderas.
 */
export async function deleteFirebaseUser(session: AbortSignal): Promise<void> {
  session.throwIfAborted()
  forgetCellar()
  const { auth, mod } = await firebase()
  if (auth.currentUser) await mod.deleteUser(auth.currentUser)
}

/** Firebase-felkoder till svenska. Okända koder visas som de är, det är bättre än att gissa. */
export function authErrorMessage(error: unknown): string {
  const code = typeof error === 'object' && error !== null && 'code' in error ? String((error as { code: unknown }).code) : ''
  switch (code) {
    case 'auth/invalid-email':
      return 'Ogiltig e-postadress.'
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Fel e-post eller lösenord.'
    case 'auth/email-already-in-use':
      return 'Adressen har redan ett konto. Logga in i stället.'
    case 'auth/weak-password':
      return 'Lösenordet måste vara minst 6 tecken.'
    case 'auth/too-many-requests':
      return 'För många försök. Vänta en stund.'
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return 'Inloggningen avbröts.'
    case 'auth/popup-blocked':
      return 'Webbläsaren blockerade inloggningsfönstret.'
    case 'auth/network-request-failed':
      return 'Ingen kontakt med inloggningen. Kontrollera nätet.'
    case 'auth/requires-recent-login':
      return 'Logga ut och in igen, och försök sedan på nytt.'
    default:
      return code ? `Inloggningen misslyckades (${code}).` : 'Inloggningen misslyckades.'
  }
}
