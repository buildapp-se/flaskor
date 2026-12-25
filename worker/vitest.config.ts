import { readFile } from 'node:fs/promises'
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin'
import { defineConfig } from 'vitest/config'

// Testerna kör i riktig workerd mot en lokal D1 med samma migreringar som i molnet.
const migrations = await readD1Migrations('./worker/migrations')
// Inloggningen (beslut 2): en testnyckel som bara testerna litar på. Testet signerar ID-token med den privata delen,
// och Googles nyckeladress svarar med den publika. Ingen koppling till det riktiga Firebase-projektet.
const firebaseKey = JSON.parse(await readFile('./worker/test/fixtures/firebase-test-private.json', 'utf8'))

export default defineConfig({
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        d1Databases: ['DB'],
        bindings: { TEST_MIGRATIONS: migrations, SERVICE_TOKEN: 'test-kod', GEMINI_API_KEY: 'test-gemini', SB_API_KEY: 'test-sb', FIREBASE_TEST_KEY: firebaseKey },
        // Inget test får nå internet. Systembolaget svarar ur fixturerna, allt annat är ett fel.
        async outboundService(request) {
          const url = new URL(request.url)
          if (url.hostname === 'www.systembolaget.se') {
            const number = url.pathname.match(/-(\d+)\/?$/)?.[1]
            // 141201 (Norrlands Guld) finns bara i dumpfixturen: produktsidan "ligger nere", så spegeln får svara.
            if (number === '141201') return new Response('bad gateway', { status: 503 })
            // 555001 finns inte i dumpfixturen alls: sidan ligger nere och spegeln kan inte svara, så nattjobbet
            // får ett riktigt tillfälligt fel att stämpla om (BACKLOG 2026-10-17).
            if (number === '555001') return new Response('bad gateway', { status: 503 })
            try {
              const html = await readFile(`worker/test/fixtures/${number}.html`, 'utf8')
              return new Response(html, { headers: { 'content-type': 'text/html' } })
            } catch {
              return new Response('not found', { status: 404 })
            }
          }
          if (url.hostname === 'www.googleapis.com' && url.pathname.includes('securetoken')) {
            return new Response(await readFile('worker/test/fixtures/firebase-jwks.json', 'utf8'), { headers: { 'content-type': 'application/json' } })
          }
          // Caviste (beslut 6): produktsidan för CAV0143 ur fixtur, andra CAV-nummer finns inte.
          if (url.hostname === 'www.caviste.se' || url.hostname === 'caviste.se') {
            const nr = url.pathname.match(/\/cav0*(\d+)/i)?.[1]
            try {
              return new Response(await readFile(`worker/test/fixtures/caviste-cav0${nr}.html`, 'utf8'), { headers: { 'content-type': 'text/html' } })
            } catch {
              return new Response('not found', { status: 404 })
            }
          }
          // Vivino svarar alltid med Le Grappin-fixturen; rimlighetskontrollen avgör om betyget tas.
          if (url.hostname === 'www.vivino.com') {
            // Vinsidor: bara 2379181 finns som fixtur, andra id:n ger 404. Söksidan svarar alltid Le Grappin.
            const wine = url.pathname.match(/\/w\/(\d+)/)?.[1]
            if (wine) {
              // Vinet 503 ligger nere: ett tillfälligt fel, som nattjobbet ska köa om (OWASP 2026-10-16).
              if (wine === '503') return new Response('down', { status: 503 })
              try {
                return new Response(await readFile(`worker/test/fixtures/vivino-w-${wine}.html`, 'utf8'), { headers: { 'content-type': 'text/html' } })
              } catch {
                return new Response('not found', { status: 404 })
              }
            }
            return new Response(await readFile('worker/test/fixtures/vivino-le-grappin.html', 'utf8'), { headers: { 'content-type': 'text/html' } })
          }
          // Skanningen (BACKLOG 37): Open Food Facts ur fixtur per streckkod, Systembolagets sök svarar alltid Absolut,
          // Gemini läser alltid "Absolut Vodka". Båda API:erna kräver att testnyckeln följer med.
          if (url.hostname === 'world.openfoodfacts.org') {
            const ean = url.pathname.match(/\/product\/(\d+)\.json$/)?.[1]
            try {
              return new Response(await readFile(`worker/test/fixtures/off-${ean}.json`, 'utf8'), { headers: { 'content-type': 'application/json' } })
            } catch {
              return Response.json({ status: 0, status_verbose: 'product not found' }, { status: 404 })
            }
          }
          // Butikernas sortimentslistor (Topplistan i butiken), påhittade: 2401 är hel, 2402 ligger nere, 2403 bär en annan butik.
          if (url.hostname === 'raw.githubusercontent.com') {
            const store = url.pathname.match(/\/stores\/(\d{4})\.json$/)?.[1]
            if (store === '2402') return new Response('down', { status: 503 })
            if (store !== '2401' && store !== '2403') return new Response('not found', { status: 404 })
            return Response.json({ id: '2401', fetchedAt: '2026-12-11T20:04:35+00:00', products: ['1000101', '4242'] })
          }
          if (url.hostname === 'api-extern.systembolaget.se') {
            if (request.headers.get('ocp-apim-subscription-key') !== 'test-sb') return new Response('no key', { status: 401 })
            // Två ord i frågan tvingar fram felen spegeln ska täcka: "ratelimit" ger 429, "nyckelfel" ger 401.
            const q = url.searchParams.get('textQuery') ?? ''
            if (q.includes('ratelimit')) return new Response('too many', { status: 429 })
            if (q.includes('nyckelfel')) return new Response('key revoked', { status: 401 })
            // Lagersaldo (BACKLOG P3): produkt-id 21955733 är fixturens Vanliga Vodka och finns i butik 2401,
            // allt annat är slut. Butik 9999 för inte varan alls och svarar 404 som Systembolaget gör.
            const stock = url.pathname.match(/\/stockbalance\/store\/(\d+)\/(\d+)/)
            if (stock) {
              const [, store, product] = stock
              if (store === '9999') return new Response('not found', { status: 404 })
              const carried = product === '21955733' && store === '2401'
              return Response.json({ productId: product, storeId: store, shelf: carried ? '14-04-03' : null, stock: carried ? 48 : 0, isInStoreAssortment: carried })
            }
            return new Response(await readFile('worker/test/fixtures/sb-search-absolut.json', 'utf8'), { headers: { 'content-type': 'application/json' } })
          }
          if (url.hostname === 'generativelanguage.googleapis.com') {
            if (request.headers.get('x-goog-api-key') !== 'test-gemini') return new Response('no key', { status: 403 })
            const text = JSON.stringify({ kind: 'spirit', producer: 'Absolut', name: 'Absolut Vodka', category: 'Vodka', vintage: null, volume_ml: 700, alcohol: 40, ean: null })
            return Response.json({ candidates: [{ content: { parts: [{ text }] } }] })
          }
          return new Response(`Unexpected outbound request in tests: ${request.url}`, { status: 503 })
        },
      },
    }),
  ],
  test: {
    include: ['worker/test/**/*.test.ts'],
    setupFiles: ['./worker/test/apply-migrations.ts'],
  },
})
