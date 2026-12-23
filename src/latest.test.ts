import { expect, it } from 'vitest'
import { latest } from './latest.ts'

it('bara det senast startade anropet per nyckel är aktuellt', () => {
  const start = latest<number>()
  const first = start(1)
  const other = start(2)
  expect(first()).toBe(true)
  const second = start(1)
  expect(first()).toBe(false)
  expect(second()).toBe(true)
  expect(other()).toBe(true)
})
