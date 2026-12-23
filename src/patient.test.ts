import { describe, expect, it, vi } from 'vitest'
import { FatalError, TransientError, UnauthorizedError } from '../shared/errors.ts'
import { patient } from './patient.ts'
import { currentSession, endSession, SessionEndedError } from './session.ts'

const throttled = () => new FatalError('{"error":"too many requests, wait a minute"}', 429)

describe('patient', () => {
  it('väntar ut minuttaket och säger till före och efter', async () => {
    const fn = vi.fn().mockRejectedValueOnce(throttled()).mockResolvedValue('klar')
    const onWait = vi.fn()
    const wait = vi.fn(async () => undefined)
    expect(await patient(currentSession(), fn, onWait, wait)).toBe('klar')
    expect(wait).toHaveBeenCalledExactlyOnceWith(65_000)
    expect(onWait.mock.calls).toEqual([[true], [false]])
  })
  it('ger upp efter tre väntningar', async () => {
    const fn = vi.fn().mockRejectedValue(throttled())
    await expect(patient(currentSession(), fn, undefined, async () => undefined)).rejects.toMatchObject({ status: 429 })
    expect(fn).toHaveBeenCalledTimes(4)
  })
  it.each([new FatalError('{"error":"daily write limit reached, try again tomorrow"}', 429), new FatalError('nej', 400), new TransientError('nät')])('väntar inte på %s', async (error) => {
    const wait = vi.fn(async () => undefined)
    await expect(patient(currentSession(), () => Promise.reject(error), undefined, wait)).rejects.toBe(error)
    expect(wait).not.toHaveBeenCalled()
  })
  it('gör inget nytt anrop när kontot byts under väntan', async () => {
    const fn = vi.fn().mockRejectedValue(throttled())
    const onWait = vi.fn()
    await expect(patient(currentSession(), fn, onWait, async () => endSession())).rejects.toBeInstanceOf(SessionEndedError)
    expect(fn).toHaveBeenCalledTimes(1)
    expect(onWait.mock.calls).toEqual([[true]])
  })
  it('gör inget anrop alls i en session som redan är slut', async () => {
    const session = currentSession()
    endSession()
    const fn = vi.fn()
    await expect(patient(session, fn)).rejects.toBeInstanceOf(SessionEndedError)
    expect(fn).not.toHaveBeenCalled()
  })
  it('kastar bort svar och fel som kommer efter kontobytet', async () => {
    const late = (settle: () => Promise<string>) => patient(currentSession(), async () => {
      endSession()
      return settle()
    })
    await expect(late(async () => 'gammalt svar')).rejects.toBeInstanceOf(SessionEndedError)
    // Ett 401 hade annars loggat ut det nya kontot (onLocked i store.tsx).
    await expect(late(() => Promise.reject(new UnauthorizedError()))).rejects.toBeInstanceOf(SessionEndedError)
  })
})
