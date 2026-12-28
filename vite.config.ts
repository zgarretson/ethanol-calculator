import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Relative URLs let the same build work at any GitHub Pages subpath.
  base: './',
  plugins: [
    react(),
    VitePWA({
      // Never reload mid-use: the app asks first (see UpdatePrompt.tsx).
      registerType: 'prompt',
      includeManifestIcons: false, // globPatterns already covers them
      workbox: { globPatterns: ['**/*.{html,js,css,svg,png,woff2}'] },
      manifest: {
        name: 'Ethanol Blend Calculator',
        short_name: 'Blend Calc',
        description: 'Work out how much E85 and pump gas to add for the ethanol blend you want.',
        // Relative to the manifest file, so these follow the subpath too. No id: it would resolve to the
        // site root and clash with other apps on the same github.io address.
        start_url: './',
        scope: './',
        display: 'standalone',
        theme_color: '#0a0a0a',
        background_color: '#0a0a0a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
})
