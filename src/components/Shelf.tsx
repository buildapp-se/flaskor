import type { Drink } from '../../shared/types.ts'
import { windowState } from '../../shared/window.ts'
import { detailPath } from '../hash.ts'
import { S } from '../strings.ts'
import { Bottle } from '../views/Add.tsx'
import { Pill } from './Pill.tsx'

/** Hyllan i Källaren och Barskåpet: flaskorna som foton sida vid sida. Bara en annan bild av listan, ingen källarplats (beslut 9). */
export function Shelf({ rows }: { rows: Drink[] }) {
  return (
    <ul className="fl-card fl-shelf">
      {rows.map((d) => {
        const name = d.vintage ? `${d.name} ${d.vintage}` : d.name
        return (
          <li key={d.id}>
            <a href={detailPath(d.id)} title={name}>
              <div className="fl-shelf__photo">
                <Bottle url={d.image_url} size="shelf" />
              </div>
              <span className="fl-shelf__name">{d.name}</span>
              {/* Egen rad: ett långt namn kapas, och årgången är det som skiljer två flaskor av samma vin. */}
              {d.vintage !== null && <span className="fl-shelf__sub">{d.vintage}</span>}
              {d.kind === 'wine' && <Pill state={windowState(d.drink_from, d.drink_to)} />}
              {d.open_level !== null && <span className="fl-shelf__sub">{S.bar.openedAt(S.bar.level[d.open_level])}</span>}
              {d.count > 1 && (
                <span className="fl-shelf__count" role="img" aria-label={S.bottles(d.count)}>
                  {d.count}
                </span>
              )}
            </a>
          </li>
        )
      })}
    </ul>
  )
}
