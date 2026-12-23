/** Så länge ska det vara lugnt innan listan hämtas: en import sparar rad efter rad, och pausen mellan två rader är inte slutet. */
const QUIET_MS = 300

export interface WriteGuard {
  write<T>(fn: () => Promise<T>): Promise<T>
  read<T>(fetch: () => Promise<T>): Promise<T>
}

/**
 * En lista som var på väg medan en rad ändrades bär radens gamla antal: visas den räknar nästa tryck från fel tal, och
 * en flaska försvinner ur räkningen. `read` väntar därför ut ändringarna och hämtar om när någon hann göras under tiden.
 */
export function writeGuard(): WriteGuard {
  let active = 0
  let started = 0
  let waiting: Array<() => void> = []
  return {
    async write(fn) {
      active++
      started++
      try {
        return await fn()
      } finally {
        if (--active === 0)
          setTimeout(() => {
            if (active > 0) return
            for (const wake of waiting) wake()
            waiting = []
          }, QUIET_MS)
      }
    },
    async read(fetch) {
      for (;;) {
        if (active > 0) await new Promise<void>((resolve) => waiting.push(resolve))
        const before = started
        const value = await fetch()
        if (active === 0 && started === before) return value
      }
    },
  }
}
