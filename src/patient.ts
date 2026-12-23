import { FatalError } from '../shared/errors.ts'
import { during } from './session.ts'

/** Så länge väntar klienten när servern svarar 429 (LOOKUP_LIMIT räknar 60 anrop per minut), och så många gånger per anrop. */
const THROTTLE_WAIT_MS = 65_000
const THROTTLE_RETRIES = 3

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

/**
 * Kör `fn` och väntar ut serverns minuttak: en hel lista eller en stor markering är fler anrop än taket. 429 kastas
 * före skrivningen i Workern, så samma anrop är säkert att göra om. Allt annat kastas vidare, dagstaket också: det
 * går inte att vänta ut. `onWait` får sant när en väntan börjar och falskt när den är över. `session` är den som gällde
 * när hela åtgärden började (currentSession): tar den slut under väntan görs inget nytt anrop.
 */
export async function patient<T>(session: AbortSignal, fn: () => Promise<T>, onWait: (waiting: boolean) => void = () => undefined, wait: (ms: number) => Promise<void> = sleep): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await during(session, fn)
    } catch (error) {
      if (!(error instanceof FatalError && error.status === 429) || /daily/.test(error.message) || attempt >= THROTTLE_RETRIES) throw error
      onWait(true)
      await wait(THROTTLE_WAIT_MS)
      session.throwIfAborted()
      onWait(false)
    }
  }
}
