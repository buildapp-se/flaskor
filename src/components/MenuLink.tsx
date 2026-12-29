import { useStore } from '../store.tsx'
import { menuPath } from '../hash.ts'
import { atHome, MENU_INITIAL, MENU_KEY } from '../menu.ts'
import { usePersisted } from '../persist.ts'
import { S } from '../strings.ts'

/** Knappen i Källarens och Barskåpets huvud. Borta när inget finns hemma att visa. */
export function MenuLink({ from }: { from: 'cellar' | 'bar' }) {
  const { drinks } = useStore()
  const [, set] = usePersisted(MENU_KEY, MENU_INITIAL)
  if (!drinks?.some(atHome)) return null
  return (
    <a className="fl-btn fl-btn--sm fl-btn--secondary fl-head__menu" href={menuPath(from)} onClick={() => set({ scope: from === 'bar' ? 'bar' : 'all' })}>
      {S.menu.open}
    </a>
  )
}
