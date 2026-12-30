import type { Drink } from '../shared/types.ts'
import { atHome } from './menu.ts'

// Servera: från "på bordet kl. 19:00" bakåt till klockslagen för kylen och karaffen. Rena funktioner, tider i epoch ms.
// Råden är Systembolagets (lästa 2026-12-30) där inget annat står. Att gränserna går vid 14, 11 och 8 grader är vår gruppering av dem.

const SB = 'https://www.systembolaget.se/vin/vinprovning/temperatur-vin/'
export const SOURCES = { systembolaget: SB, bu: 'https://www.bu.edu/articles/2017/how-to-chill-wine/' } as const

const MINUTE = 60_000
/** `${SB}temperatur-rodvin/`: 30 minuter i kylen för 16 till 18 grader. */
const RED_IN = 30
/** SOURCES.bu: "take it out an hour before serving", om vin i ett kylskåp på 34 °F. Gäller inte särskilt rött, och är vår svagaste regel. */
const RED_OUT = 60
/** `${SB}temperatur-vitt-vin/` och `${SB}temperatur-mousserande-vin/`: minst två timmar i kylen. */
const COLD_IN = 120
/** `${SB}temperatur-dessertvin-sota-viner/`: omkring 12 grader, ut ur kylen en halvtimme före. */
const COOL_OUT = 30
/** `${SB}temperatur-mousserande-vin/`: en kvart i frysen för under 8 grader. */
const FREEZER = 15

/** `${SB}`: allmänna värden för en flaska utan egen temperatur. Caviste skriver "Torrt vitt vin", så ordet får stå var som helst. */
const GUIDE: readonly (readonly [RegExp, number, number])[] = [
  [/rött vin/i, 16, 18],
  [/vitt vin|rosé|mousserande/i, 8, 10],
]

export type Place = 'room' | 'fridge'

export interface Need {
  low: number | null
  high: number | null
  /** Temperaturen är Systembolagets riktvärde, inte flaskans egen. */
  guide: boolean
  decantMinutes: number
}

/** "16-18", "16–18", "8 till 10 grader", "ca 10 °C". Allt annat, och orimliga tal, är oläsligt: null. */
export function parseTemp(text: string | null | undefined): { low: number; high: number } | null {
  const plain = (text ?? '').replace(/grader|°\s*C?|\bca\b\.?|\bcirka\b/gi, ' ').replace(/till|[–—]/gi, '-')
  const m = plain.match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:-\s*(\d+(?:[.,]\d+)?)\s*)?$/)
  if (!m) return null
  const a = Number(m[1]!.replace(',', '.'))
  const b = m[2] === undefined ? a : Number(m[2].replace(',', '.'))
  const [low, high] = [Math.min(a, b), Math.max(a, b)]
  return high > 0 && high <= 25 ? { low, high } : null
}

/** Vad flaskan behöver före serveringen, eller null när det inte finns något att planera. `started`: den sista flaskan kan vara avräknad med Drack en när den öppnades. */
export function servingNeed(d: Drink, started = false): Need | null {
  if (d.kind === 'spirit' || !(started ? d.owned : atHome(d))) return null
  const own = parseTemp(d.serve_temp)
  const general = own || d.kind !== 'wine' ? undefined : GUIDE.find(([re]) => re.test(d.category ?? ''))
  const decantMinutes = Math.max(0, Math.round((d.decant_hours ?? 0) * 60))
  if (!own && !general && decantMinutes === 0) return null
  return { low: own?.low ?? general?.[1] ?? null, high: own?.high ?? general?.[2] ?? null, guide: !own && general !== undefined, decantMinutes }
}

type Act = 'in' | 'out' | 'freezer' | 'decant'
export type StepKey = Act | 'decantIn' | 'decantOut' | 'serve' | 'serveOut'

export interface Step {
  key: StepKey
  at: number
  /** Vinet är i karaffen när steget börjar. */
  carafe: boolean
}

/** Handgreppen i minuter före servering, utan karaffen. Halvöppna gränser: 13,5 grader hör till raden för 11 till 14. */
function moves({ high, decantMinutes }: Need, from: Place): [Act, number][] {
  if (high === null) return []
  const room = from === 'room'
  if (high >= 14) return room ? [['in', RED_IN]] : [['out', RED_OUT]]
  if (high >= 11) return room ? [['in', COLD_IN + COOL_OUT], ['out', COOL_OUT]] : [['out', COOL_OUT]]
  if (high >= 8) return room ? [['in', COLD_IN]] : []
  // Karafferat vin ställs aldrig i frysen.
  const freezer: [Act, number][] = decantMinutes > 0 ? [] : [['freezer', FREEZER]]
  return room ? [['in', COLD_IN + FREEZER], ...freezer] : freezer
}

const acts = (need: Need, from: Place): [Act, number][] => [...moves(need, from), ...(need.decantMinutes > 0 ? ([['decant', need.decantMinutes]] as [Act, number][]) : [])]

/** Handgrepp som redan passerat när tiden ändras, med klockslaget de hade. */
export type Done = Partial<Record<Act, number>>

export interface Plan {
  /** På bordet, epoch ms. */
  at: number
  from: Place
  /** När planen gjordes: det som borde ha skett före dess görs då. */
  started: number
  done?: Done | undefined
}

/** Stegen i tidsordning, serveringen sist. Handgrepp som infaller samtidigt blir ett steg. */
export function planSteps(need: Need, { at, from, started, done = {} }: Plan): Step[] {
  const time = new Map<Act, number>()
  for (const [act, minutes] of acts(need, from)) {
    const t = at - minutes * MINUTE
    const was = done[act]
    // Ett svalt vin står kvar i kylen när tiden skjuts fram. Ett rött blir för kallt av det, så dess halvtimme räknas om.
    const stays = act === 'decant' || (act === 'in' && need.high !== null && need.high < 14)
    time.set(act, was !== undefined && (stays || t <= started) ? was : Math.min(at, Math.max(t, started)))
  }
  // Sent ute hamnar två förflyttningar på samma minut: då räknas bara den som kyler mest.
  if (time.has('in') && time.get('out') === time.get('in')) time.delete('out')
  if (time.has('freezer') && time.get('freezer') === time.get('in')) time.delete('in')

  const decant = time.get('decant')
  let decantKey: StepKey = 'decant'
  if (decant !== undefined && need.high !== null) {
    const goesIn = time.get('in')
    const out = time.get('out')
    // Ett rött ur kylen ska bara bli varmare, så det tas ut och karafferas på en gång. Ett svalt vin ställs tillbaka tills det är dags.
    if (out !== undefined && (out === decant || (from === 'fridge' && need.high >= 14 && decant < out))) {
      decantKey = 'decantOut'
      time.delete('out')
    } else if ((from === 'fridge' || (goesIn !== undefined && goesIn <= decant)) && (out === undefined || decant < out)) {
      decantKey = 'decantIn'
      if (goesIn === decant) time.delete('in')
    }
  }
  const steps: Step[] = [...time].sort((a, b) => a[1] - b[1]).map(([act, t]) => ({ key: act === 'decant' ? decantKey : act, at: t, carafe: decant !== undefined && t > decant }))
  return [...steps, { key: steps.length === 0 && from === 'fridge' ? 'serveOut' : 'serve', at, carafe: decant !== undefined }]
}

/** Skjuts serveringen fram så här långt är det en ny kväll: gårdagens karaffering räknas inte. */
const NEW_EVENING = 12 * 60 * MINUTE

/** Det som passerat i en plan, för att ändra tiden till `to` utan att be om samma sak igen. */
export function doneActs(steps: readonly Step[], now: number, to = now): Done {
  const done: Done = {}
  if (to - steps.at(-1)!.at >= NEW_EVENING) return done
  for (const { key, at } of steps) {
    if (at > now) continue
    if (key === 'in' || key === 'decantIn') done.in = at
    if (key === 'out' || key === 'decantOut') done.out = at
    if (key === 'freezer') done.freezer = at
    if (key.startsWith('decant')) done.decant = at
  }
  return done
}

const floorMinute = (t: number) => Math.floor(t / MINUTE) * MINUTE
const ceilTo = (t: number, minutes: number) => Math.ceil(t / (minutes * MINUTE)) * minutes * MINUTE
/** Hur sent första steget får börja innan planen kallas för sen. */
const GRACE = 5 * MINUTE

const lead = (need: Need, from: Place, done: Done = {}) => Math.max(0, ...acts(need, from).filter(([act]) => done[act] === undefined).map(([, m]) => m * MINUTE))

/** Tidigaste serveringen när planen inte hinns med, annars null. */
export function tooLate(need: Need, { at, from, done }: Pick<Plan, 'at' | 'from' | 'done'>, now: number): number | null {
  const l = lead(need, from, done)
  return at - l < floorMinute(now) - GRACE ? ceilTo(now + l, 5) : null
}

/** "HH:MM" i dag, eller i morgon när klockslaget passerat. Lokal tid, så sommartidsbytet blir rätt. */
export function nextAt(clock: string, now: number): number {
  const [h, m] = clock.split(':').map(Number) as [number, number]
  const d = new Date(now)
  d.setHours(h, m, 0, 0)
  if (d.getTime() < floorMinute(now)) {
    d.setDate(d.getDate() + 1)
    d.setHours(h, m, 0, 0)
  }
  return d.getTime()
}

/** 19:00 när allt hinns med till dess, annars första halvtimmen då det gör det. */
export function defaultAt(need: Need, from: Place, now: number, done?: Done): number {
  const seven = new Date(now).setHours(19, 0, 0, 0)
  const ready = floorMinute(now) + lead(need, from, done)
  return seven >= ready ? seven : ceilTo(ready, 30)
}

/** Så länge visas ett steg som "nu" innan nästa tar över. */
const NOW_FOR = 15 * MINUTE
/** En plan städas bort så här länge efter serveringen. */
export const KEEP_AFTER = 3 * 60 * MINUTE

/** Steget att visa: det som är nu, annars nästa. Efter serveringen står serveringen kvar. */
export function currentStep(steps: readonly Step[], now: number): number {
  const passed = steps.findLastIndex((s) => s.at <= now)
  return passed >= 0 && (passed === steps.length - 1 || now < steps[passed]!.at + NOW_FOR) ? passed : passed + 1
}

/** Minuter kvar, uppåt avrundat: 0 är nu, negativt först när steget inte längre är nu. */
export function minutesLeft(at: number, now: number): number {
  if (at > now) return Math.ceil((at - now) / MINUTE)
  return now < at + NOW_FOR ? 0 : -Math.floor((now - at) / MINUTE)
}

/** Hela dagar mellan två tider i lokal tid: 1 är i morgon. */
export function dayOffset(at: number, now: number): number {
  return Math.round((new Date(at).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / (24 * 60 * MINUTE))
}
