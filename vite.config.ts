/// <reference types="vitest/config" />
import { svelte } from '@sveltejs/vite-plugin-svelte'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { SHARE_ACCEPT, SHARE_ACTION, SHARE_FIELD } from './src/pwa/shareTarget.ts'

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))

// GitHub Pages serves the app from /<repo>/. CI passes the real repo name.
const base = process.env.BASE_PATH ?? '/personae/'
// Shown in the app footer, e.g. 0.1.0+42 (42 = CI run number).
const version = pkg.version + (process.env.BUILD_NUMBER ? `+${process.env.BUILD_NUMBER}` : '')

const paper = '#f4ecd8'
const oxblood = '#7a2e2e'

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'prompt',
      // Own service worker (src/sw.ts) for the share target; ADR 020.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Personae',
        short_name: 'Personae',
        description: 'Keep track of characters in the books you read.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: oxblood,
        background_color: paper,
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'maskable-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Android: a backup file shared to Personae; the service worker takes the POST.
        share_target: {
          action: `${base}${SHARE_ACTION}`,
          method: 'POST',
          enctype: 'multipart/form-data',
          params: { files: [{ name: SHARE_FIELD, accept: SHARE_ACCEPT }] },
        },
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // iOS reads splash screens when the app is added to the home screen, not offline.
        globIgnores: ['**/splash/**'],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
