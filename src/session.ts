import { FatalError } from '../shared/errors.ts'

// En lång import eller massåtgärd kan vänta minuter på serverns tak (src/patient.ts), och api.ts skickar alltid den
// inloggades token. Därför hör varje sådan åtgärd till sessionen den startade i: efter en utloggning eller ett kontobyte
// stannar den, i stället för att skriva resten i nästa konto.

/** Användaren loggade ut eller bytte konto. Inget fel att visa: vyn som startade åtgärden är borta. */
export class SessionEndedError extends FatalError {
  override name = 'SessionEndedError'
  constructor() {
    super('session ended')
  }
}

let controller = new AbortController()

/** Sessionen just nu. Hämtas en gång när åtgärden börjar, aldrig efter en väntan. */
export function currentSession(): AbortSignal {
  return controller.signal
}

/** Avslutar allt som startats hittills. Anropas när kontot byts eller loggas ut (auth.ts) och när StoreProvider försvinner. */
export function endSession(): void {
  controller.abort(new SessionEndedError())
  controller = new AbortController()
}

/** Kör `fn` bara om sessionen lever, och kastar SessionEndedError i stället för svaret eller felet om den tog slut under tiden. */
export async function during<T>(session: AbortSignal, fn: () => Promise<T>): Promise<T> {
  session.throwIfAborted()
  try {
    return await fn()
  } finally {
    session.throwIfAborted()
  }
}
