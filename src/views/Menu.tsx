import { useEffect, useState } from 'react'
import { PATHS } from '../hash.ts'
import { atHome, isHidden, MENU_INITIAL, MENU_KEY, menuEntries, menuSections, toggleHidden } from '../menu.ts'
import { usePersisted } from '../persist.ts'
import { useStore } from '../store.tsx'
import { S } from '../strings.ts'

// Vinlistan: hemmets flaskor som en restaurangs vinlista, att visa för gäster eller skriva ut.
// Inga länkar till detaljvyn, med flit: en gäst som håller i telefonen ska inte nå priser eller råka ändra ett antal.

const SCOPES = ['all', 'cellar', 'bar'] as const

export function Menu({ from }: { from: 'cellar' | 'bar' }) {
  const { drinks } = useStore()
  const [state, set] = usePersisted(MENU_KEY, MENU_INITIAL)
  const { scope, dueOnly, hidden } = state
  const [editing, setEditing] = useState(false)
  const title = state.title.trim() || S.menu.title
  // Webbläsaren föreslår sidtiteln som filnamn när listan sparas som PDF.
  useEffect(() => {
    document.title = title
  }, [title])

  const back = (
    <a className="fl-btn fl-btn--sm fl-menu__back" href={PATHS[from]}>
      {S.menu.back}
    </a>
  )
  if (drinks === null || !drinks.some(atHome))
    return (
      <>
        <div className="fl-menu__bar">{back}</div>
        <div className="fl-menu">
          <h1>{title}</h1>
          <p className="fl-menu__empty">{drinks === null ? S.loading : S.menu.empty.all}</p>
        </div>
      </>
    )

  const entries = menuEntries(drinks, state)
  const shown = entries.filter((e) => !isHidden(e, hidden))
  const out = entries.length - shown.length
  const nothingDue = dueOnly && entries.length === 0 && menuEntries(drinks, { scope, dueOnly: false }).length > 0

  return (
    <>
      <div className="fl-menu__bar">
        {back}
        <div className="fl-menu__actions">
          {(entries.length > 0 || editing) && (
            <button type="button" className="fl-btn fl-btn--sm fl-btn--secondary" onClick={() => setEditing((v) => !v)}>
              {editing ? S.menu.done : S.menu.edit}
            </button>
          )}
          {shown.length > 0 && (
            <button type="button" className="fl-btn fl-btn--sm fl-btn--secondary" onClick={() => window.print()}>
              {S.menu.print}
            </button>
          )}
        </div>
        <div className="fl-seg" role="group" aria-label={S.menu.scopeLabel}>
          {SCOPES.map((s) => (
            <button key={s} type="button" aria-pressed={scope === s} onClick={() => set({ scope: s })}>
              {S.menu.scope[s]}
            </button>
          ))}
        </div>
        <button type="button" className="fl-chip" aria-pressed={dueOnly} onClick={() => set({ dueOnly: !dueOnly })}>
          {S.menu.dueOnly}
        </button>
        {out > 0 && <span className="fl-small fl-muted">{S.menu.hidden(out)}</span>}
        {editing && (
          <label className="fl-field fl-menu__title">
            <span className="fl-label">{S.menu.titleLabel}</span>
            <input className="fl-input" value={state.title} maxLength={40} placeholder={S.menu.title} onChange={(e) => set({ title: e.target.value })} />
          </label>
        )}
      </div>

      <div className="fl-menu">
        <h1>{title}</h1>
        {nothingDue ? (
          <div className="fl-menu__empty">
            <p>{S.menu.noneDue}</p>
            <button type="button" className="fl-btn fl-btn--sm fl-btn--secondary" onClick={() => set({ dueOnly: false })}>
              {S.menu.showAll}
            </button>
          </div>
        ) : entries.length === 0 ? (
          <p className="fl-menu__empty">{S.menu.empty[scope]}</p>
        ) : (
          shown.length === 0 && !editing && <p className="fl-menu__empty">{S.menu.allHidden}</p>
        )}
        {menuSections(editing ? entries : shown).map((section) => (
          <section key={section.category ?? 'bar:'} className="fl-menu__section">
            <h2>{section.category === null ? S.menu.bar : section.category || S.menu.noCategory}</h2>
            {section.countries.map(({ country, entries: rows }) => (
              <div key={country} className="fl-menu__group">
                {/* Saknat land får en rubrik bara efter andra länder, annars ser vinet ut att höra till landet ovanför. */}
                {(country || section.countries.length > 1) && <h3>{country || S.menu.noCountry}</h3>}
                <ul>
                  {rows.map((e) => {
                    const off = isHidden(e, hidden)
                    const full = [e.name, e.vintage, e.size].filter(Boolean).join(' ')
                    return (
                      <li key={e.ids[0]} data-out={off || undefined}>
                        <div className="fl-menu__entry">
                          <p className="fl-menu__name">
                            {e.name}
                            {e.vintage !== null && <span className="fl-menu__vintage"> {e.vintage}</span>}
                            {e.size && <span className="fl-menu__size"> {e.size}</span>}
                          </p>
                          {e.detail && <p className="fl-menu__detail">{e.detail}</p>}
                        </div>
                        {editing && (
                          <button type="button" className="fl-textbtn" aria-label={off ? S.menu.putBackOne(full) : S.menu.leaveOutOne(full)} onClick={() => set({ hidden: toggleHidden(e, hidden, drinks) })}>
                            {off ? S.menu.putBack : S.menu.leaveOut}
                          </button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </div>
    </>
  )
}
