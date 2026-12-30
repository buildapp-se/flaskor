import { afterEach, describe, expect, it, vi } from 'vitest'
import { deleteFirebaseUser } from './auth.ts'
import { MENU_KEY } from './menu.ts'
import { currentSession, endSession, SessionEndedError } from './session.ts'
import { SHOP_KEY } from './shop.ts'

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

  it('det som hör till kontots rader rensas från enheten', async () => {
    const removeItem = vi.fn()
    vi.stubGlobal('localStorage', { removeItem })
    // Firebase går inte att ladda här: rensningen sker före.
    await deleteFirebaseUser(currentSession()).catch(() => undefined)
    for (const key of ['flaskor.drinks', MENU_KEY, SHOP_KEY]) expect(removeItem).toHaveBeenCalledWith(key)
  })
})
