import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'icons/*.png'],
      manifest: {
        name: 'Qoffa — menus & courses malines',
        short_name: 'Qoffa',
        description: 'Menus de la semaine selon ton budget et comparateur de prix Carrefour, MG et Aziza.',
        lang: 'fr-TN',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fbf6ee',
        theme_color: '#2f5d3a',
        categories: ['food', 'shopping', 'lifestyle'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webp,jpg}'],
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          // Price data: network first, fall back to last copy when offline.
          { urlPattern: ({ url }) => url.pathname.startsWith('/api/pricebook') || url.pathname.startsWith('/api/retailers'), handler: 'NetworkFirst', options: { cacheName: 'qoffa-prices', networkTimeoutSeconds: 6, expiration: { maxEntries: 10 } } },
          // Retailer product images
          { urlPattern: ({ request, url }) => request.destination === 'image' && url.origin !== self.location.origin, handler: 'CacheFirst', options: { cacheName: 'qoffa-product-images', expiration: { maxEntries: 400, maxAgeSeconds: 14 * 86400 }, cacheableResponse: { statuses: [0, 200] } } },
        ],
      },
    }),
  ],
  server: { proxy: { '/api': 'http://localhost:8787' } },
  preview: { proxy: { '/api': 'http://localhost:8787' } },
});
