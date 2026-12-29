import type { MouseEvent, ReactNode } from 'react'
import type { Drink } from '../../shared/types.ts'
import { windowState } from '../../shared/window.ts'
import { kr, yearRange } from '../format.ts'
import { detailPath, navigate } from '../hash.ts'
import { priceOf } from '../sort.ts'
import { S } from '../strings.ts'
import { Bottle } from '../views/Add.tsx'
import { Highlight, hits } from './Highlight.tsx'
import { Pill } from './Pill.tsx'
import { Rating } from './Rating.tsx'
import { LastDrunk } from './Tastings.tsx'

/** Raden i Källaren (design §3): foto, namn och ursprung, piller, pris, antal, knappar. Mobilen visar pris och "N fl" till höger.
 * `label` ersätter pillret, när rubriken ovanför redan säger var i fönstret vinet är.
 * Träffar sökningen maten eller kommentaren visas det fältet som en extra rad med träffen markerad. */
export function DrinkRow({ drink, actions, query = '', muted = false, label }: { drink: Drink; actions?: ReactNode; query?: string; muted?: boolean; label?: string }) {
  // Drickfönstret är en vingrej: öl har inget, visa ingen pill för det.
  const wine = drink.kind === 'wine'
  const state = windowState(drink.drink_from, drink.drink_to)
  const pill = label === undefined ? wine && <Pill state={state} /> : label !== '' && <span className="fl-row__label">{label}</span>
  const range = yearRange(drink.drink_from, drink.drink_to)
  const meta = [[drink.region, drink.country].filter(Boolean).join(', '), drink.grapes].filter(Boolean).join(' · ')
  const name = drink.vintage ? `${drink.name} ${drink.vintage}` : drink.name
  const hit = [drink.food, drink.note, drink.taste].find((f) => hits(f, query)) ?? null
  const price = priceOf(drink)

  function open(event: MouseEvent) {
    if ((event.target as HTMLElement).closest('button, a')) return
    navigate(detailPath(drink.id))
  }

  return (
    // Bara Enter på själva raden: på en knapp i den gäller tangenten knappen, annars öppnade Drack en också detaljvyn.
    <div className={muted ? 'fl-row fl-row--muted' : 'fl-row'} onClick={open} role="link" tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && navigate(detailPath(drink.id))}>
      <Bottle url={drink.image_url} drink={drink} size="md" />
      <div className="fl-row__main">
        <div className="fl-row__name">{name}</div>
        {(meta || drink.vivino_rating !== null || drink.rating !== null) && (
          <div className="fl-row__meta fl-desktop-only">
            {meta}
            <Rating drink={drink} />
          </div>
        )}
        <div className="fl-row__pill fl-mobile-only">
          {pill}
          {range}
          <Rating drink={drink} />
        </div>
        {drink.last_drunk_on !== null && (
          <div className="fl-row__drunk">
            <LastDrunk drink={drink} />
          </div>
        )}
        {hit !== null && (
          <div className="fl-row__hit">
            <Highlight text={hit} query={query} />
          </div>
        )}
      </div>
      <div className="fl-row__pill fl-desktop-only">
        {pill}
        {range}
      </div>
      <div className="fl-row__price">{price !== null ? kr(price) : ''}</div>
      <div className="fl-row__count">
        <span className="fl-desktop-only">{S.bottles(drink.count)}</span>
        <span className="fl-mobile-only">{S.bottlesShort(drink.count)}</span>
      </div>
      <div className="fl-row__actions fl-desktop-only">{actions}</div>
    </div>
  )
}
