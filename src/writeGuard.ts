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
        if (--active === 0) {
          for (const wake of waiting) wake()
          waiting = []
        }
      }
    },
    async read(fetch) {
      for (;;) {
        const before = started
        const value = await fetch()
        if (active === 0 && started === before) return value
        if (active > 0) await new Promise<void>((resolve) => waiting.push(resolve))
      }
    },
  }
}
