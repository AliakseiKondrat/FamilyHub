import { defineConfig, type Plugin } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { EXTRA_ICONS, ICON_IDS } from './src/lib/iconlist'

/** One manifest for each icon: the same app, another icon. Android compares them on launch and offers the new icon. */
const lookManifests = (): Plugin => ({
  name: 'look-manifests',
  apply: 'build',
  enforce: 'post',
  writeBundle: {
    sequential: true,
    order: 'post',
    handler(o) {
      const m = readFileSync(`${o.dir}/manifest.webmanifest`, 'utf8')
      for (const look of ICON_IDS) writeFileSync(`${o.dir}/manifest-${look}.webmanifest`, m.replaceAll('icons/glass-', `icons/${look}-`))
    },
  },
})

// Relative base so the same build works on GitHub Pages (/FamilyHub/) and on a custom domain.
export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Our own service worker (src/sw.ts) so it can receive push notifications.
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      // The big icons are only read while installing; of those to choose from, the small copies are enough on the device.
      injectManifest: { globPatterns: ['**/*.{js,css,html,png,svg,jpg}'], globIgnores: ['icons/*-512.png', ...EXTRA_ICONS.map((x) => `icons/${x}-1*.png`), 'icons/icon-*.png', 'icons/apple-touch-icon.png'] },
      includeAssets: ['icons/*-t.jpg'],
      manifest: {
        name: 'Family Hub',
        short_name: 'Family Hub',
        description: 'Наш общий дом: продукты, задачи, календарь, бюджет и всё остальное',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'any',
        background_color: '#4338ca',
        theme_color: '#4338ca',
        icons: [
          { src: 'icons/glass-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/glass-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/glass-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        // Android: long-press the icon for these, and "Share → Family Hub" from any app (iOS ignores both).
        shortcuts: [
          { name: 'Продукты', short_name: 'Продукты', url: './?open=groceries', icons: [{ src: 'icons/glass-192.png', sizes: '192x192' }] },
          { name: 'Задачи', short_name: 'Задачи', url: './?open=tasks', icons: [{ src: 'icons/glass-192.png', sizes: '192x192' }] },
          { name: 'Бюджет', short_name: 'Бюджет', url: './?open=budget', icons: [{ src: 'icons/glass-192.png', sizes: '192x192' }] },
          { name: 'Сделать позже', short_name: 'Позже', url: './?open=inbox', icons: [{ src: 'icons/glass-192.png', sizes: '192x192' }] },
        ],
        share_target: { action: './', method: 'GET', params: { title: 'title', text: 'text', url: 'url' } },
      },
    }),
    lookManifests(),
  ],
})
