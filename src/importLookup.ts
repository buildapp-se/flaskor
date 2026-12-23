import { FatalError, NotFoundError } from '../shared/errors.ts'
import type { Preview } from '../shared/types.ts'

/** 'failed' är inget svar (nätet, Systembolaget nere, taket): numret kan stämma ändå, så det går att fråga igen. */
export type Found = { status: 'found'; preview: Preview } | { status: 'notfound' | 'failed'; preview: null }

/**
 * Slår upp numren, fyra i taget, och lämnar varje svar till `onRow`. Stannar så fort `current` säger nej: raderna
 * känns igen på sin plats i listan, så ett sent svar från en övergiven lista hamnade annars på fel vin i nästa.
 */
export async function lookUp<R extends { nr: string }>(rows: readonly R[], preview: (nr: string) => Promise<Preview>, current: () => boolean, onRow: (row: R, found: Found) => void): Promise<void> {
  const queue = [...rows]
  const worker = async () => {
    for (let row = queue.shift(); row && current(); row = queue.shift()) {
      let found: Found
      try {
        found = { status: 'found', preview: await preview(row.nr) }
      } catch (err) {
        const unknown = err instanceof NotFoundError || (err instanceof FatalError && err.status === 400)
        found = { status: unknown ? 'notfound' : 'failed', preview: null }
      }
      if (current()) onRow(row, found)
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
}
