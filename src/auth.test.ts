import { afterEach, describe, expect, it, vi } from 'vitest'
import { deleteFirebaseUser } from './auth.ts'
import { currentSession, endSession, SessionEndedError } from './session.ts'

describe('radera kontot', () => {
  afterEach(() => vi.unstubAllGlobals())

  // Kvotbatch 2026-12-23, omgång 3: Firebase raderar den som är inloggad när servern svarat, inte den som tryckte.
  it('byts kontot medan servern raderar hushållet rörs inte det nya kontot eller dess cache', async () => {
    const removeItem = vi.fn()
    vi.stubGlobal('localStorage', { removeItem })
    const session = currentSession()
    endSession()
    await expect(deleteFirebaseUser(session)).rejects.toBeInstanceOf(SessionEndedError)
    expect(removeItem).not.toHaveBeenCalled()
  })
})
