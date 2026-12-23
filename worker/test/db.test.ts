import { env } from 'cloudflare:test'
import { expect, it } from 'vitest'
import type { DrinkPatch } from '../../shared/types.ts'
import { getDrink, insertDrink, updateDrinks } from '../src/db.ts'

it('en trasig rad i nattens skrivning tar inte de andra med sig, och en borttagen räknas inte', async () => {
  const add = (name: string) => insertDrink(env.DB, 1, { kind: 'beer', name })
  const [first, broken, last] = [await add('Först'), await add('Trasig'), await add('Sist')]
  const before = await updateDrinks(env.DB, [{ row: first, patch: { price_current: 10 } }, { row: { ...last, id: 999_999 }, patch: { price_current: 10 } }])
  expect(before).toEqual({ written: 1, failed: 0 })

  const result = await updateDrinks(env.DB, [
    { row: first, patch: { price_current: 20 } },
    { row: broken, patch: { name: null } as unknown as DrinkPatch },
    { row: last, patch: { price_current: 30 } },
  ])
  expect(result).toEqual({ written: 2, failed: 1 })
  expect((await getDrink(env.DB, 1, first.id)).price_current).toBe(20)
  expect((await getDrink(env.DB, 1, broken.id)).name).toBe('Trasig')
  expect((await getDrink(env.DB, 1, last.id)).price_current).toBe(30)
})
