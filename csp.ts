import { createHash } from 'node:crypto'
import type { Plugin } from 'vite'
import { FIREBASE } from './src/config.ts'

// Content-Security-Policy för den byggda sidan (2026-12-28). GitHub Pages kan inte sätta egna svarshuvuden, så den ligger som
// <meta> först i <head>. Zonens huvud för buildapp.se gäller samtidigt och står för frame-ancestors, som <meta> inte kan sätta.

/** Policyn för en färdigbyggd index.html. Inbäddade skript (bara import-mappen) släpps in på sin hash, aldrig med 'unsafe-inline'. */
export function csp(html: string, apiUrl: string): string {
  // Webbläsaren läser CRLF som LF innan den räknar hashen.
  const inline = [...html.replace(/\r\n/g, '\n').matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => `'sha256-${createHash('sha256').update(m[1]!).digest('base64')}'`)
  return Object.entries({
    'default-src': ["'none'"],
    // apis.google.com: Googles inloggningsfönster (firebase-auth.js laddar api.js därifrån när man trycker på knappen).
    // cloudflareinsights: besöksstatistiken som Cloudflare själv lägger in i sidan på buildapp.se. Den finns inte i bygget, bara live.
    'script-src': ["'self'", ...inline, 'https://www.gstatic.com/firebasejs/', 'https://apis.google.com', 'https://static.cloudflareinsights.com/beacon.min.js/'],
    'style-src': ["'self'"],
    // WebKit ritar varje <select> med style="text-overflow:inherit" och rapporterar det annars som ett brott. Hashen släpper in just den texten.
    'style-src-attr': ["'unsafe-hashes'", "'sha256-3oFxofzq3N//6J8H86e9ul4WT2OkJrtonB66gn/TLJw='"],
    'font-src': ["'self'"],
    // Vilken https-adress som helst: Bildlänk i Ändra är fri, och Systembolaget, Caviste och Vivino har egna bildservrar.
    'img-src': ["'self'", 'https:'],
    // apis.google.com och cleardot.gif: inloggningsfönstrets eget skript mäter ibland sin anslutning dit (slumpvis urval).
    'connect-src': [new URL(apiUrl).origin, 'https://buildapp.se/cdn-cgi/rum', 'https://apis.google.com', 'https://www.google.com/images/cleardot.gif', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com'],
    'frame-src': [`https://${FIREBASE.authDomain}`],
    'worker-src': ["'self'"],
    'manifest-src': ["'self'"],
    'object-src': ["'none'"],
    'base-uri': ["'none'"],
    'form-action': ["'none'"],
  })
    .map(([name, sources]) => `${name} ${sources.join(' ')}`)
    .join('; ')
}

/** Bara i bygget: utvecklingsservern lägger in egna skript. */
export function cspPlugin(): Plugin {
  let apiUrl = ''
  return {
    name: 'flaskor-csp',
    apply: 'build',
    configResolved(config) {
      apiUrl = String(config.env['VITE_API_URL'] ?? 'http://localhost:8787')
    },
    transformIndexHtml: {
      order: 'post',
      handler: (html) => [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: csp(html, apiUrl) }, injectTo: 'head-prepend' }],
    },
  }
}
