/**
 * Håller reda på det senast startade anropet per nyckel. Svar kan komma efter att ett nyare anrop startat, och ett gammalt
 * svar får då inte skriva över det nyare. Varje start ger en fråga tillbaka: är jag fortfarande den senaste?
 */
export function latest<K>(): (key: K) => () => boolean {
  const newest = new Map<K, symbol>()
  return (key) => {
    const mine = Symbol()
    newest.set(key, mine)
    return () => newest.get(key) === mine
  }
}
