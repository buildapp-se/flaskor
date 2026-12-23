import { expect, it } from 'vitest'
import { writeGuard } from './writeGuard.ts'

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((r) => (resolve = r))
  return { promise, resolve }
}

it('en lista hämtad under en ändring kastas och hämtas om när ändringen är klar', async () => {
  const guard = writeGuard()
  const list = deferred<number>()
  const patch = deferred<void>()
  const answers = [list.promise, Promise.resolve(4)]
  let fetched = 0
  const read = guard.read(() => answers[fetched++]!)
  const write = guard.write(() => patch.promise)
  list.resolve(5)
  await Promise.resolve()
  expect(fetched).toBe(1)
  patch.resolve()
  await write
  expect(await read).toBe(4)
  expect(fetched).toBe(2)
})

it('också när ändringen hann bli klar före listan, och en misslyckad ändring låser inget', async () => {
  const guard = writeGuard()
  const list = deferred<number>()
  const answers = [list.promise, Promise.resolve(4)]
  const read = guard.read(() => answers.shift()!)
  await expect(guard.write(() => Promise.reject(new Error('nere')))).rejects.toThrow('nere')
  list.resolve(5)
  expect(await read).toBe(4)
})

it('en import, rad efter rad, ger en ny hämtning när den är klar och inte en per rad', async () => {
  const guard = writeGuard()
  let fetched = 0
  const read = guard.read(async () => ++fetched)
  for (let i = 0; i < 20; i++) await guard.write(() => new Promise<void>((r) => setTimeout(r, 1)))
  await read
  expect(fetched).toBe(2)
})

it('utan ändringar räcker en hämtning', async () => {
  let fetched = 0
  expect(await writeGuard().read(async () => ++fetched)).toBe(1)
})
