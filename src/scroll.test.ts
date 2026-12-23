import { expect, it } from 'vitest'
import { scrollFor } from './scroll.ts'

it('en flaska öppnas överst, listan där den lämnades, andra vyer överst', () => {
  const left = new Map([['#/', 2700], ['#/flaska/3', 400]])
  expect(scrollFor('#/', '#/flaska/3', left)).toBe(0)
  expect(scrollFor('#/flaska/3', '#/', left)).toBe(2700)
  expect(scrollFor('#/flaska/3', '#/barskapet', left)).toBe(0)
  expect(scrollFor('#/konto', '#/', left)).toBe(0)
  expect(scrollFor('#/flaska/9', '#/flaska/3', left)).toBe(0)
})
