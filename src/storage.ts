/**
 * Webbläsarens lagring, eller null när den är spärrad (Chrome med alla cookies blockerade): redan att läsa
 * `localStorage` kastar då, och hela sidan blev vit. Skrivningar kan fortfarande kasta när lagringen är full.
 */
export function storage(kind: 'localStorage' | 'sessionStorage' = 'localStorage'): Storage | null {
  try {
    return globalThis[kind] ?? null
  } catch {
    return null
  }
}
