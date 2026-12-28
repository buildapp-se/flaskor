import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { cspPlugin } from './csp.ts'

export default defineConfig({
  base: '/flaskor/',
  plugins: [
    react(),
    cspPlugin(),
    // PWA (beslut 11, 27): skalet cachas av service workern, senaste listan ligger i localStorage (store.tsx).
    // Skrivningar kräver nät. autoUpdate: ingen "ladda om"-banner, inget pågående arbete att förlora.
    VitePWA({
      registerType: 'autoUpdate',
      // registerSW.js med defer: annars blockerar den renderingen i <head> (2026-11-25).
      injectRegister: 'script-defer',
      includeAssets: ['favicon.svg', 'icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Flaskor',
        short_name: 'Flaskor',
        description: 'Hushållets viner, önskelista och barskåp',
        lang: 'sv',
        theme_color: '#EFE8DB',
        background_color: '#EFE8DB',
        display: 'standalone',
        scope: '/flaskor/',
        start_url: '/flaskor/',
        // Långtryck på appikonen: raka vägen till vyn man vill ha i butiken.
        shortcuts: [{ name: 'Topplistan i butiken', short_name: 'Topplistan', url: '/flaskor/#/topplistan', icons: [{ src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' }] }],
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Nytt bygge tar över vid nästa öppning. Utan dessa väntade den nya workern tills varje flik och den installerade
        // appen stängts helt (registerSW.js skickar inget SKIP_WAITING), så en app i bakgrunden stod kvar på gamla bygget
        // (scenariojakten 2026-11-25). Sidan laddas inte om under användaren: bytet syns vid nästa navigering.
        skipWaiting: true,
        clientsClaim: true,
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // OG-bilden (74 kB) läses bara av länkförhandsvisningar, aldrig av appen: inte i varje installations förcache.
        // Typsnittens latin-ext (å, ä, ö ligger i latin) behövs bara för t.ex. polska och tjeckiska namn: hämtas när de syns.
        globIgnores: ['og-image.png', '**/*latin-ext*'],
        runtimeCaching: [
          // Firebase-SDK:n (src/auth.ts) ligger på en versionsmärkt adress: utan den i cachen startar appen inte utan nät.
          { urlPattern: /^https:\/\/www\.gstatic\.com\/firebasejs\//, handler: 'CacheFirst', options: { cacheName: 'firebase-sdk', expiration: { maxEntries: 6, maxAgeSeconds: 60 * 60 * 24 * 365 } } },
          { urlPattern: /^https:\/\/product-cdn\.systembolaget\.se\//, handler: 'CacheFirst', options: { cacheName: 'bottle-images', expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 90 } } },
          { urlPattern: /^https:\/\/www\.caviste\.se\/wp-content\//, handler: 'CacheFirst', options: { cacheName: 'caviste-images', expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 90 } } },
        ],
      },
    }),
  ],
  build: { target: 'es2022' },
})
