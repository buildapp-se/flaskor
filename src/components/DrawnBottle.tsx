import { useId } from 'react'
import { bottleLook, labelLetter, type BottleShape, type BottleSubject } from '../bottleLook.ts'

const FLOOR = 141

/** Konturen, kapsylen eller folien, var vätskan står i en full flaska och var etiketten börjar. */
const SHAPES: Record<BottleShape, { body: string; cap: string; full: number; label: number }> = {
  wine: {
    body: 'M26.5 5H37.5V38C37.5 47 51 47 51 61V137Q51 141 47 141H17Q13 141 13 137V61C13 47 26.5 47 26.5 38Z',
    cap: 'M25.5 3.5H38.5V27H25.5Z',
    full: 36,
    label: 80,
  },
  sparkling: {
    body: 'M27 6H37V26C38 50 53 58 53 80V137Q53 141 49 141H15Q11 141 11 137V80C11 58 26 50 27 26Z',
    cap: 'M27 2H37Q40 2 40 6V10H38V26C38.5 36 41 43 44 48L32 54L20 48C23 43 25.5 36 26 26V10H24V6Q24 2 27 2Z',
    full: 26,
    label: 88,
  },
  beer: {
    body: 'M26 41H38V60C38 72 50 74 50 89V137Q50 141 46 141H18Q14 141 14 137V89C14 74 26 72 26 60Z',
    cap: 'M25 35H39L40.5 42H23.5Z',
    full: 60,
    label: 97,
  },
  spirit: {
    body: 'M26 26H38V38C38 45 53 43 53 54V137Q53 141 49 141H15Q11 141 11 137V54C11 43 26 45 26 38Z',
    cap: 'M24 13H40V29H24Z',
    full: 46,
    label: 77,
  },
}

/** En tecknad flaska i stället för foto: form och färg efter sorten, och för en öppnad sprit hur mycket som är kvar. Slut är tom. */
export function DrawnBottle({ drink, className }: { drink: BottleSubject; className: string }) {
  // Många flaskor delar sida: utan eget id klipps alla mot den första.
  const clip = useId()
  const look = bottleLook(drink)
  const { body, cap, full, label } = SHAPES[look.shape]
  const left = drink.open_level ?? (drink.owned && drink.count === 0 ? 0 : 4)
  const surface = FLOOR - ((FLOOR - full) * left) / 4
  return (
    <svg className={className} viewBox="0 0 64 142" aria-hidden="true" focusable="false">
      <clipPath id={clip}>
        <path d={body} />
      </clipPath>
      <path d={body} fill={look.glass} />
      {look.liquid !== null && <rect x="0" y={surface} width="64" height={FLOOR - surface} fill={look.liquid} clipPath={`url(#${clip})`} />}
      <path className="fl-bottle__line" d={body} fill="none" />
      <path className="fl-bottle__line" d={cap} fill={look.cap} />
      <rect className="fl-bottle__label" x="20" y={label} width="24" height="32" rx="1" />
      <text className="fl-bottle__letter" x="32" y={label + 23.5} textAnchor="middle" fontSize="23">
        {labelLetter(drink.name)}
      </text>
    </svg>
  )
}
