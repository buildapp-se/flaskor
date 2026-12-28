import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { csp } from '../csp.ts'

const html = readFileSync('index.html', 'utf8')
const policy = csp(html, 'https://flaskor-api.buildapp.se')
const sources = (name: string) => policy.split('; ').find((d) => d.startsWith(`${name} `))?.split(' ').slice(1) ?? []

describe('CSP i den byggda sidan', () => {
  it('släpper in import-mappen på sin hash, också med CRLF, och aldrig fri inbäddad kod', () => {
    const map = html.replace(/\r\n/g, '\n').match(/<script type="importmap">([\s\S]*?)<\/script>/)![1]!
    expect(sources('script-src')).toContain(`'sha256-${createHash('sha256').update(map).digest('base64')}'`)
    expect(csp(html.replace(/\r?\n/g, '\r\n'), 'https://flaskor-api.buildapp.se')).toBe(policy)
    expect(sources('script-src').join(' ')).not.toMatch(/unsafe-/)
    expect(policy).not.toMatch(/unsafe-inline|unsafe-eval|data:|\*/)
  })

  it('släpper in SDK:n som src/auth.ts laddar och API:t och besöksstatistiken, inget annat', () => {
    const sdk = readFileSync('src/auth.ts', 'utf8').match(/const SDK = '([^']+)'/)![1]!
    expect(sources('script-src').some((s) => sdk.startsWith(s))).toBe(true)
    expect(sources('script-src')).toContain('https://static.cloudflareinsights.com/beacon.min.js/')
    expect(sources('connect-src')).toEqual(['https://flaskor-api.buildapp.se', 'https://buildapp.se/cdn-cgi/rum', 'https://apis.google.com', 'https://www.google.com/images/cleardot.gif', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'])
    expect(sources('default-src')).toEqual(["'none'"])
  })
})
