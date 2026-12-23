import type { ReactNode } from 'react'
import { words } from '../search.ts'

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Texten med varje träff på sökorden i <mark>, så det syns varför raden kom med. Tom sökning ger texten orörd. */
export function Highlight({ text, query }: { text: string; query: string }): ReactNode {
  if (words(query).length === 0) return text
  // Hela frasen först, så "la butte" markeras i ett stycke där den står så.
  const parts = text.split(new RegExp(`(${[query.trim(), ...words(query)].map(escape).join('|')})`, 'giu'))
  return parts.map((part, i) => (i % 2 === 1 ? <mark key={i}>{part}</mark> : part))
}

/** Sant när något av sökorden träffar just det här fältet, för att visa fältet i raden. */
export function hits(field: string | null, query: string): field is string {
  return field !== null && words(query).some((w) => field.toLowerCase().includes(w))
}
