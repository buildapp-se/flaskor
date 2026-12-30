import { useId, useRef, useState } from 'react'
import type { Drink } from '../../shared/types.ts'
import { clock, temp } from '../format.ts'
import { detailPath } from '../hash.ts'
import { dayOffset, defaultAt, doneActs, minutesLeft, nextAt, planSteps, servingNeed, SOURCES, tooLate, type Need, type Place, type Step } from '../serving.ts'
import { activePlans, removePlan, savePlan, useNow, usePlans, type ActivePlan } from '../servingPlans.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'

const T = S.servingPlan

const stepText = (s: Step) => T.steps[s.key](s.carafe ? 'karaffen' : 'flaskan')

/** "i morgon", "2 jan" eller tomt för i dag och tidigare. */
function dayText(at: number, now: number): string {
  const days = dayOffset(at, now)
  return days <= 0 ? '' : days === 1 ? T.tomorrow : new Date(at).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }).replace('.', '')
}

/** Servera i detaljvyn: när flaskan ska stå på bordet, och klockslagen dit. */
export function Serving({ drink }: { drink: Drink }) {
  const now = useNow(servingNeed(drink, true) !== null)
  const active = activePlans(usePlans(), [drink], now)[0]
  const need = active?.need ?? servingNeed(drink)
  const [changing, setChanging] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  const id = useId()
  if (!need) return null
  // Knappen man tryckte på försvinner, så fokus flyttas till rubriken.
  const then = (fn: () => void) => () => {
    fn()
    setChanging(false)
    title.current?.focus()
  }
  return (
    <section className="fl-serving" aria-labelledby={id}>
      <h2 id={id} ref={title} tabIndex={-1} className="fl-title">
        {T.title}
      </h2>
      {active && !changing ? (
        <>
          <Steps need={need} steps={active.steps} now={now} current={active.current} />
          <div className="fl-serving__actions">
            <button type="button" className="fl-btn fl-btn--secondary fl-btn--sm" onClick={() => {
                setChanging(true)
                title.current?.focus()
              }}>
              {T.change}
            </button>
            <button type="button" className="fl-textbtn" onClick={then(() => removePlan(drink.id))}>
              {T.remove}
            </button>
          </div>
          <Small need={need} from={active.plan.from} />
        </>
      ) : (
        <Planner drink={drink} need={need} now={now} old={active} onSaved={then(() => {})} onMoved={() => title.current?.focus()} />
      )}
    </section>
  )
}

function Planner({ drink, need, now, old, onSaved, onMoved }: { drink: Drink; need: Need; now: number; old: ActivePlan | undefined; onSaved: () => void; onMoved: () => void }) {
  const [from, setFrom] = useState<Place>(old?.plan.from ?? 'room')
  const [picked, setPicked] = useState<number | null>(old && old.plan.at > now ? old.plan.at : null)
  // Förslaget räknas från när vyn öppnades, så klockslaget inte byts medan man tittar på det.
  const [opened] = useState(now)
  const suggested = defaultAt(need, from, opened, old && doneActs(old.steps, opened))
  const wanted = picked ?? suggested
  const at = wanted >= now - 60_000 ? wanted : nextAt(clock(wanted), now)
  const done = old ? doneActs(old.steps, now, at) : {}
  const plan = { at, from, started: now, done }
  const steps = planSteps(need, plan)
  const earliest = tooLate(need, plan, now)
  const day = dayText(at, now)
  const id = useId()
  return (
    <>
      <div className="fl-serving__form">
        <label className="fl-field">
          <span className="fl-label">{T.at}</span>
          <input className="fl-input" type="time" required value={clock(at)} aria-describedby={day ? id : undefined} onChange={(e) => e.target.value && setPicked(nextAt(e.target.value, now))} />
          {day && (
            <span id={id} className="fl-small">
              {T.servedOn(day)}
            </span>
          )}
        </label>
        {need.high !== null && (
          <div className="fl-field">
            <span className="fl-label" id={`${id}f`}>
              {T.from}
            </span>
            <div className="fl-seg" role="group" aria-labelledby={`${id}f`}>
              {(['room', 'fridge'] as const).map((p) => (
                <button key={p} type="button" aria-pressed={from === p} onClick={() => setFrom(p)}>
                  {T.place[p]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {earliest !== null && (
        <div className="fl-serving__late">
          <p>
            {T.late(clock(at), [dayText(earliest, now), clock(earliest)].filter(Boolean).join(' '))}
            {need.high !== null && need.high <= 10 && from === 'room' && ` ${T.ice}`}
          </p>
          <button type="button" className="fl-btn fl-btn--secondary fl-btn--sm" onClick={() => {
              setPicked(earliest)
              onMoved()
            }}>
            {T.moveTo(clock(earliest))}
          </button>
        </div>
      )}
      <Steps need={need} steps={steps} now={now} />
      <div className="fl-serving__actions">
        <button
          type="button"
          className="fl-btn fl-btn--primary"
          onClick={() => {
            savePlan({ id: drink.id, ...plan })
            onSaved()
          }}
        >
          {old ? T.saveTime : T.start}
        </button>
        {old && (
          <button type="button" className="fl-textbtn" onClick={onSaved}>
            {S.detail.cancel}
          </button>
        )}
      </div>
      <Small need={need} from={from} />
    </>
  )
}

/** Tidtabellen. Med `current` är planen igång: det steget framhävs och säger hur långt det är kvar, de före är passerade. */
function Steps({ need, steps, now, current }: { need: Need; steps: Step[]; now: number; current?: number }) {
  return (
    <ol className="fl-steps">
      {steps.map((s, i) => {
        const passed = current === undefined ? s.at < now : i < current
        const day = dayText(s.at, now)
        return (
          <li key={s.key} data-state={passed ? 'passed' : i === current ? 'current' : undefined} aria-current={i === current ? 'step' : undefined}>
            <span className="fl-steps__time">{current === undefined && s.at === now ? T.now : clock(s.at)}</span>
            <span className="fl-steps__text">
              {stepText(s)}
              {(s.key === 'serve' || s.key === 'serveOut') && need.high !== null && `, ${temp(tempRange(need))}`}
              {day && <span className="fl-steps__note"> {day}</span>}
              {i === current && <span className="fl-steps__note"> {T.left(minutesLeft(s.at, now))}</span>}
              {passed && <span className="fl-steps__note"> {T.passed}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

const tempRange = ({ low, high }: Need) => (low === high ? [high] : [low, high]).join('-').replaceAll('.', ',')

function Small({ need, from }: { need: Need; from: Place }) {
  return (
    <div className="fl-serving__small">
      <p>
        {need.guide && `${T.guide} `}
        {need.high !== null && (
          <>
            {T.advice[0]}
            <a href={SOURCES.systembolaget} target="_blank" rel="noreferrer">
              {T.advice[1]}
            </a>
            {T.advice[2]}
            {from === 'fridge' && need.high >= 14 && (
              <>
                {T.adviceOut[0]}
                <a href={SOURCES.bu} target="_blank" rel="noreferrer">
                  {T.adviceOut[1]}
                </a>
                {T.adviceOut[2]}
              </>
            )}
          </>
        )}
      </p>
      <p>{T.silent}</p>
    </div>
  )
}

/** På gång överst i Källaren: en rad per plan, tidigast nästa steg först. Utan planer ritas inget. */
export function ServingCard() {
  const { drinks } = useStore()
  const plans = usePlans()
  const now = useNow(plans.length > 0)
  const rows = activePlans(plans, drinks, now)
  const id = useId()
  if (rows.length === 0) return null
  return (
    <section className="fl-card fl-ongoing" aria-labelledby={id}>
      <h2 id={id} className="fl-title">
        {T.ongoing}
      </h2>
      <ul>
        {rows.map(({ drink, steps, current }) => {
          const step = steps[current]!
          return (
            <li key={drink.id}>
              <a href={detailPath(drink.id)}>
                <span className="fl-ongoing__when">
                  <span className="fl-ongoing__time">{clock(step.at)}</span>{' '}
                  <span className="fl-ongoing__left">{[dayText(step.at, now), T.left(minutesLeft(step.at, now))].filter(Boolean).join(', ')}</span>
                </span>{' '}
                <span className="fl-ongoing__what">
                  <span className="fl-ongoing__step">{stepText(step)}</span>{' '}
                  <span className="fl-ongoing__name">{drink.vintage ? `${drink.name} ${drink.vintage}` : drink.name}</span>
                </span>
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
