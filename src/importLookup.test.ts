import { expect, it } from 'vitest'
import { FatalError, NotFoundError, TransientError } from '../shared/errors.ts'
import type { Preview } from '../shared/types.ts'
import { lookUp } from './importLookup.ts'

const wine = (nr: string) => ({ name: nr }) as Preview

it('ett sent svar från en övergiven lista når inte nästa', async () => {
  const got: string[] = []
  let current = true
  let answer = (_: Preview) => {}
  const asked: string[] = []
  const run = lookUp([{ nr: '1' }], (nr) => (asked.push(nr), new Promise((r) => (answer = r))), () => current, (row) => got.push(row.nr))
  current = false
  answer(wine('1'))
  await run
  expect(asked).toEqual(['1'])
  expect(got).toEqual([])
})

it('skiljer ett nummer som inte finns från ett svar som uteblev', async () => {
  const errors: Record<string, Error> = { a: new NotFoundError(''), b: new FatalError('', 400), c: new TransientError(''), d: new FatalError('', 429) }
  const got: Record<string, string> = {}
  await lookUp('abcde'.split('').map((nr) => ({ nr })), async (nr) => {
    if (errors[nr]) throw errors[nr]
    return wine(nr)
  }, () => true, (row, found) => (got[row.nr] = found.status))
  expect(got).toEqual({ a: 'notfound', b: 'notfound', c: 'failed', d: 'failed', e: 'found' })
})
