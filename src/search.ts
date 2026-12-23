export function words(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter((w) => w !== '')
}

/** Varje ord ska finnas i något av fälten, inte hela frasen i ett: raden visar "Barolo 2019" men sparar namn och årgång var för sig. */
export function matchesWords(fields: ReadonlyArray<string | null>, query: string): boolean {
  const texts = fields.filter((f) => f !== null).map((f) => f.toLowerCase())
  return words(query).every((w) => texts.some((t) => t.includes(w)))
}
