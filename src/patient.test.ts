import { describe, expect, it, vi } from 'vitest'
import { FatalError, TransientError } from '../shared/errors.ts'
import { patient } from './patient.ts'

const throttled = () => new FatalError('{"error":"too many requests, wait a minute"}', 429)

describe('patient', () => {
  it('väntar ut minuttaket och säger till före och efter', async () => {
    const fn = vi.fn().mockRejectedValueOnce(throttled()).mockResolvedValue('klar')
    const onWait = vi.fn()
    const wait = vi.fn(async () => undefined)
    expect(await patient(fn, onWait, wait)).toBe('klar')
    expect(wait).toHaveBeenCalledExactlyOnceWith(65_000)
    expect(onWait.mock.calls).toEqual([[true], [false]])
  })
  it('ger upp efter tre väntningar', async () => {
    const fn = vi.fn().mockRejectedValue(throttled())
    await expect(patient(fn, undefined, async () => undefined)).rejects.toMatchObject({ status: 429 })
    expect(fn).toHaveBeenCalledTimes(4)
  })
  it.each([new FatalError('{"error":"daily write limit reached, try again tomorrow"}', 429), new FatalError('nej', 400), new TransientError('nät')])('väntar inte på %s', async (error) => {
    const wait = vi.fn(async () => undefined)
    await expect(patient(() => Promise.reject(error), undefined, wait)).rejects.toBe(error)
    expect(wait).not.toHaveBeenCalled()
  })
})
