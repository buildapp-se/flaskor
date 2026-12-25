import { FatalError, NotFoundError, TransientError, UnauthorizedError } from '../shared/errors.ts'
import { getIdToken, isAuthConfigured } from './auth.ts'
import { currentSession } from './session.ts'
import { storage } from './storage.ts'
import type { Carried, TopStock, TopWine } from '../shared/ratings.ts'
import type { Account, Candidate, Drink, DrinkInput, DrinkPatch, ExportData, ImportItem, Preview, ScanResult, SipdeckCode, SipdeckLink, Stock, Tasting, TastingInput } from '../shared/types.ts'

const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:8787'
const GATE_KEY = 'flaskor.gate'

// Grindkoden (beslut 2) skrivs in en gång och sparas i localStorage. Servern avgör om den är rätt.
// Med inloggningen på (src/config.ts) skickas Firebase-token i stället, och en sparad grindkod används bara en gång:
// för att flytta kontot till hushåll 1 (App.tsx).
export function findGate(): string | null {
  return storage()?.getItem(GATE_KEY) ?? null
}
export function setGate(code: string): void {
  localStorage.setItem(GATE_KEY, code)
}
export function clearGate(): void {
  storage()?.removeItem(GATE_KEY)
}

async function bearer(fresh = false): Promise<string> {
  if (!isAuthConfigured()) return findGate() ?? ''
  try {
    return await getIdToken(fresh)
  } catch (error) {
    // Ingen inloggad (gästläget): inget huvud alls. Workern svarar på uppslag och ger 401 på allt annat.
    if (error instanceof UnauthorizedError) return ''
    // Inloggad, men token gick inte att förnya: som vilket nätfel som helst. Utan huvud blev svaret 401, som loggar ut och tömmer enheten.
    throw new TransientError(`token: ${String(error)}`)
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const session = currentSession()
  const token = await bearer()
  try {
    return await send<T>(token, method, path, body)
  } catch (error) {
    // Datorns klocka kan gå fel, så en utgången token ser giltig ut här. En ny provas innan någon loggas ut; 401 ges alltid före en skrivning.
    if (!(error instanceof UnauthorizedError) || token === '' || !isAuthConfigured()) throw error
    session.throwIfAborted()
    const fresh = await bearer(true)
    session.throwIfAborted()
    if (fresh === '') throw error
    return send<T>(fresh, method, path, body)
  }
}

/** En nyckel per sak som skapas: samma nyckel igen ger samma rad, inte en till (`once` i worker/src/db.ts). */
const withKey = (path: string, once?: string) => (once ? `${path}?once=${once}` : path)

async function send<T>(token: string, method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(API_URL + path, {
      method,
      headers: { ...(token === '' ? {} : { authorization: `Bearer ${token}` }), ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    throw new TransientError(`network: ${String(error)}`)
  }
  if (response.status === 204) return undefined as T
  if (response.ok) return response.json() as Promise<T>
  const message = await response.text().then((t) => t.slice(0, 200)).catch(() => '')
  if (response.status === 401) throw new UnauthorizedError()
  if (response.status === 404) throw new NotFoundError(message)
  if (response.status >= 500) throw new TransientError(message)
  throw new FatalError(message, response.status)
}

export const api = {
  ping: () => call<void>('GET', '/api/ping'),
  me: () => call<Account>('GET', '/api/me'),
  renameHousehold: (name: string) => call<void>('PATCH', '/api/household', { name }),
  /** Inbjudningskod eller den gamla grindkoden. Kastar FatalError 409 när det egna hushållet har rader. */
  joinHousehold: (code: string) => call<void>('POST', '/api/household/join', { code }),
  /** Tar bort medlemskapet, och hushållet med allt i när ingen annan är kvar. */
  deleteAccount: () => call<void>('DELETE', '/api/me'),
  /** En gästs lokala rader in i kontot, högst IMPORT_WEIGHT_MAX rader plus avsmakningar per anrop. */
  importDrinks: (drinks: ImportItem[], once?: string) => call<{ imported: number }>('POST', withKey('/api/drinks/import', once), { drinks }).then((r) => r.imported),
  exportData: () => call<ExportData>('GET', '/api/export'),
  listDrinks: () => call<{ drinks: Drink[] }>('GET', '/api/drinks').then((r) => r.drinks),
  createDrink: (input: DrinkInput, once?: string) => call<Drink>('POST', withKey('/api/drinks', once), input),
  /** `countFrom`: antalet som syntes när knappen trycktes. Servern lägger då på skillnaden i stället för att skriva över en annan enhets tryck. */
  patchDrink: (id: number, patch: DrinkPatch, countFrom?: number) => call<Drink>('PATCH', `/api/drinks/${id}`, countFrom === undefined ? patch : { ...patch, count_from: countFrom }),
  refreshDrink: (id: number) => call<Drink>('POST', `/api/drinks/${id}/refresh`),
  deleteDrink: (id: number) => call<void>('DELETE', `/api/drinks/${id}`),
  preview: (q: string) => call<Preview>('GET', `/api/systembolaget?q=${encodeURIComponent(q)}`),
  previewVivino: (url: string) => call<Preview>('GET', `/api/vivino?q=${encodeURIComponent(url)}`),
  /** Vinerna i en Caviste-låda ur produktlänken. En låda innehåller flera, så svaret är en lista. */
  previewCaviste: (url: string) => call<{ wines: Preview[] }>('GET', `/api/caviste?q=${encodeURIComponent(url)}`).then((r) => r.wines),
  /** Streckkod och/eller foto (data-URL). Svaret är kandidater att välja bland, se ScanResult. */
  scan: (body: { image?: string; ean?: string }) => call<ScanResult>('POST', '/api/scan', body),
  /** Fritextsök hos Systembolaget: samma kandidatlista som skanningen ger. */
  search: (q: string) => call<{ candidates: Candidate[] }>('GET', `/api/search?q=${encodeURIComponent(q)}`).then((r) => r.candidates),
  /** Drucken-loggen för en rad, senast druckna först (beslut 16). */
  listTastings: (id: number) => call<{ tastings: Tasting[] }>('GET', `/api/drinks/${id}/tastings`).then((r) => r.tastings),
  addTasting: (id: number, input: TastingInput, once?: string) => call<Tasting>('POST', withKey(`/api/drinks/${id}/tastings`, once), input),
  deleteTasting: (id: number, tastingId: number) => call<void>('DELETE', `/api/drinks/${id}/tastings/${tastingId}`),
  /** Sipdeck-kopplingen (ADR 0001): engångskod för ett Sipdeck-konto, hushållets kopplade konton, återkalla ett. */
  sipdeckCode: () => call<SipdeckCode>('POST', '/api/sipdeck/code'),
  sipdeckLinks: () => call<{ links: SipdeckLink[] }>('GET', '/api/sipdeck/links').then((r) => r.links),
  revokeSipdeckLink: (id: number) => call<void>('DELETE', `/api/sipdeck/links/${id}`),
  /** Lagersaldot för en rad i en butik. Kastar NotFoundError när varan inte förs alls. */
  stock: (id: number, store: string) => call<Stock>('GET', `/api/stock?drink=${id}&store=${store}`),
  /** Högt betygsatta viner ur vår databas, utan saldo. */
  toplist: () => call<{ wines: TopWine[] }>('GET', '/api/toplist').then((r) => r.wines),
  /** Vilka av topplistans viner butiken för. Kastar när butikens lista inte går att läsa. */
  carried: (store: string) => call<Carried>('GET', `/api/toplist/carried?store=${store}`),
  /** Saldot i en butik för högst STOCK_BATCH av topplistans viner. */
  toplistStock: (store: string, numbers: string[]) => call<{ stock: TopStock[] }>('GET', `/api/toplist/stock?store=${store}&numbers=${numbers.join(',')}`).then((r) => r.stock),
}
