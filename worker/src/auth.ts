import { createRemoteJWKSet, errors, jwtVerify, type JWTVerifyGetKey } from 'jose'
import { FatalError, TransientError, UnauthorizedError } from '../../shared/errors.ts'

/**
 * Vem som anropar (beslut 2, 2026-09-15). Två vägar in:
 * - grindkoden som Bearer: tjänsteåtkomst till hushåll 1, för nattskriptet i Actions och skripten i `scripts/`.
 * - en Firebase ID-token: en inloggad användare, vars hushåll slås upp i `member` (worker/src/household.ts).
 */
export type Identity = { kind: 'service' } | { kind: 'user'; uid: string; email: string }

export interface AuthEnv {
  SERVICE_TOKEN?: string
  FIREBASE_PROJECT_ID?: string
}

// Googles nycklar för Firebase ID-token. jose cachar dem och hämtar om vid okänd kid.
const FIREBASE_JWKS = createRemoteJWKSet(new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'))

/**
 * Felet ur jwtVerify som svar till klienten. Ett 401 loggar ut användaren och tömmer enheten, så det får bara betyda att
 * själva token är fel. Går Googles nycklar inte att hämta är det 503: samma token gäller strax igen.
 */
export function tokenError(error: unknown): Error {
  const keysMissing = !(error instanceof errors.JOSEError) || error.code === 'ERR_JOSE_GENERIC' || error instanceof errors.JWKSTimeout || error instanceof errors.JWKSInvalid
  return keysMissing ? new TransientError('token keys unavailable') : new UnauthorizedError('invalid token')
}

export async function authenticate(request: Request, env: AuthEnv, keys: JWTVerifyGetKey = FIREBASE_JWKS): Promise<Identity> {
  const header = request.headers.get('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (token === '') throw new UnauthorizedError()
  if (env.SERVICE_TOKEN && timingSafeEqual(token, env.SERVICE_TOKEN)) return { kind: 'service' }
  if (!env.FIREBASE_PROJECT_ID) throw new UnauthorizedError()

  let payload
  try {
    ;({ payload } = await jwtVerify(token, keys, {
      issuer: `https://securetoken.google.com/${env.FIREBASE_PROJECT_ID}`,
      audience: env.FIREBASE_PROJECT_ID,
      algorithms: ['RS256'],
    }))
  } catch (error) {
    throw tokenError(error)
  }
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : ''
  if (!payload.sub || email === '') throw new FatalError('account has no email', 403)
  // Obekräftade adresser släpps inte in: annars kan vem som helst registrera en adress hen inte äger.
  if (payload.email_verified !== true) throw new FatalError('email not verified', 403)
  return { kind: 'user', uid: payload.sub, email }
}

function timingSafeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const x = enc.encode(a)
  const y = enc.encode(b)
  if (x.byteLength !== y.byteLength) return false
  return crypto.subtle.timingSafeEqual(x, y)
}
