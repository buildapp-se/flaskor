import { useLayoutEffect, useRef } from 'react'
import { PATHS } from './hash.ts'

const isDetail = (hash: string) => hash.startsWith('#/flaska/')

/** Första besöket saknar hash, länkarna till Källaren har den. */
const here = () => window.location.hash || PATHS.cellar

/** Var nästa vy ska stå: från en flaska tillbaka till där listan lämnades, annars överst. */
export function scrollFor(from: string, to: string, left: ReadonlyMap<string, number>): number {
  return isDetail(from) && !isDetail(to) ? (left.get(to) ?? 0) : 0
}

/**
 * Alla vyer delar sidans rullning, så en flaska långt ner i listan öppnades längst ner i detaljvyn, och tillbaka kom man
 * till fel ställe. Webbläsaren klarar det inte själv: den nya vyn är inte ritad när den försöker.
 */
export function useViewScroll(): void {
  const next = useRef<number | null>(null)
  useLayoutEffect(() => {
    // Annars rullar webbläsaren själv före hashchange vid framåt, och listans läge sparas som flaskans.
    window.history.scrollRestoration = 'manual'
    const left = new Map<string, number>()
    let shown = here()
    // Registreras före useRoute (som prenumererar efter målningen), alltså medan den gamla vyn och dess läge finns kvar.
    const onHash = () => {
      const to = here()
      left.set(shown, window.scrollY)
      next.current = scrollFor(shown, to, left)
      shown = to
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useLayoutEffect(() => {
    if (next.current === null) return
    window.scrollTo(0, next.current)
    next.current = null
  })
}
