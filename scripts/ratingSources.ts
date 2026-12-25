// Läser betygen ur sajternas HTML. Rena funktioner utan nät, testade i test/ratings.test.ts med påhittade viner.
import type { RatingRow } from '../shared/ratings.ts'

/** Ett betyg som sajten skriver det: numret kan vara kort (5688) eller helt (568801), namnet används bara för kontrollen. */
export interface RawRating extends RatingRow {
  name: string
  /** Listan gäller boxar, så det korta numret betyder boxen och inte flaskan. */
  box: boolean
}

function text(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/** Årgången sist i ett vinnamn: '2022', 'NV' eller '' när den inte står där. */
const yearOf = (name: string): string => name.match(/\b((?:19|20)\d{2}|NV)$/)?.[1] ?? ''

/**
 * Får sökvägen hämtas enligt robots.txt? Läser grupperna för `*`: längsta regeln som träffar gäller, Allow vid lika.
 * `*` och `$` tolkas som i RFC 9309.
 */
export function robotsAllow(robots: string, path: string): boolean {
  let applies = false
  let inAgents = false
  let best = { length: -1, allow: true }
  for (const line of robots.split(/\r?\n/)) {
    const [, key, value] = line.replace(/#.*$/, '').match(/^\s*([\w-]+)\s*:\s*(.*?)\s*$/) ?? []
    if (!key || value === undefined) continue
    const k = key.toLowerCase()
    if (k === 'user-agent') {
      if (!inAgents) applies = false
      inAgents = true
      if (value === '*') applies = true
      continue
    }
    inAgents = false
    if (!applies || value === '' || (k !== 'allow' && k !== 'disallow')) continue
    const pattern = value.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\$(?!$)/g, '\\$')
    if (!new RegExp(`^${pattern}`).test(path)) continue
    if (value.length > best.length || (value.length === best.length && k === 'allow')) best = { length: value.length, allow: k === 'allow' }
  }
  return best.allow
}

/** Provningarnas sökvägar ur en översiktssida hos Munskänkarna, i sidans ordning: nyast först. */
export function tastingPaths(html: string): string[] {
  return [...new Set([...html.matchAll(/href="(\/sv\/vinlocus\/[a-z0-9-]*20\d{2})"/g)].map((m) => m[1]!))]
}

/** Vinerna på en provningssida hos Munskänkarna. Viner utan poäng eller Systembolagsnummer hoppas över. */
export function parseTasting(html: string, origin: string): RawRating[] {
  const rated_on = text(html).match(/Provningsdatum (\d{4}-\d{2}-\d{2})/)?.[1] ?? null
  return html
    .split(/<li class="[^"]*\bgroupedlist\b[^"]*">/)
    .slice(1)
    .flatMap((item) => {
      const number = item.match(/systembolaget\.se\/(\d{3,8})"/)?.[1]
      const points = item.match(/class="wine-points[^"]*">\s*([\d.,]+)\s*</)?.[1]
      const link = item.match(/<h3>\s*<a href="([^"]+)">\s*<span>([\s\S]*?)<\/span>/)
      if (!number || !points || !link) return []
      const score = Number(points.replace(',', '.'))
      if (!(score > 0 && score <= 20)) return []
      const name = text(link[2]!)
      const note = item.match(/name="category">[\s\S]*?<span>([\s\S]*?)<\/span>/)?.[1]
      return [{ number, name, vintage: yearOf(name), score, note: note ? text(note) || null : null, url: new URL(link[1]!, origin).href, rated_on, box: false }]
    })
}

/** Vinerna på en av Vinbetygets topplistor. Sidan visar ingen poäng, och årgången bara när den råkar stå i namnet. */
export function parseToplist(html: string, origin: string, list: string, box: boolean): RawRating[] {
  return html
    .split(/<div [^>]*class="topplista\b/)
    .slice(1)
    .flatMap((item) => {
      const title = item.match(/<h2[^>]*>\s*<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/)
      const number = text(item).match(/\bNr:? (\d{3,8})\b/)?.[1]
      if (!title || !number) return []
      const name = text(title[2]!).replace(/\s*\|.*$/, '')
      return [{ number, name, vintage: yearOf(name), score: null, note: list, url: new URL(title[1]!, origin).href, rated_on: null, box }]
    })
}

/** Det skriptet behöver ur en rad i Systembolagsdumpen. */
export interface Article {
  number: string
  short: string
  name: string
  volume: number
}

const BOX_ML = 1500
const words = (s: string) =>
  new Set(
    s
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3 && !/^(19|20)\d{2}$/.test(w)),
  )

/**
 * Hittar varan ett nummer hos en vinsajt betyder, eller null när det inte är säkert. Sajterna blandar hela numret
 * (760201) och det korta (7602), som gäller flera förpackningar: då vinner boxen på en boxlista och annars 01, flaskan.
 * Namnen måste dela minst ett ord, eftersom Systembolaget återanvänder nummer: 75111 var ett italienskt mousserande
 * vin 2025 och en annan producents Barbaresco 2026.
 */
export function articleIndex(articles: Article[]): (raw: Pick<RawRating, 'number' | 'name' | 'box'>) => string | null {
  const full = new Map(articles.map((a) => [a.number, a]))
  const short = new Map<string, Article[]>()
  for (const a of articles) short.set(a.short, [...(short.get(a.short) ?? []), a])
  return (raw) => {
    const name = words(raw.name)
    const alike = (a: Article) => [...words(a.name)].some((w) => name.has(w))
    const packs = (short.get(raw.number) ?? []).filter((a) => a.volume >= BOX_ML === raw.box)
    const pack = packs.length === 1 ? packs[0] : packs.find((a) => a.number === `${raw.number}01`)
    const hits = [full.get(raw.number), pack].filter((a) => a !== undefined).filter(alike)
    return hits.length === 1 ? hits[0]!.number : null
  }
}
