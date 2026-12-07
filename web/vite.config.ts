import { copyFileSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf-8')) as {
  version: string;
};

/** GitHub Pages serves the site from https://<user>.github.io/War_Card/ */
const BASE = '/War_Card/';

/**
 * GitHub Pages only serves files that exist, so opening /War_Card/stats
 * directly would 404. Serving the app as the 404 page lets it handle every
 * address itself.
 */
function spaFallback(): Plugin {
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    closeBundle() {
      copyFileSync(resolve('dist/index.html'), resolve('dist/404.html'));
    },
  };
}

export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    // Tests don't need a service worker (and the plugin interferes with Vitest).
    !process.env.VITEST &&
      VitePWA({
        registerType: 'prompt',
        pwaAssets: { config: true },
        manifest: {
          name: 'War — the card game',
          short_name: 'War',
          description:
            'The classic card game War, with a Tactics mode against a card-counting computer. Works offline.',
          theme_color: '#05050a',
          background_color: '#05050a',
          display: 'standalone',
          start_url: BASE,
          scope: BASE,
          categories: ['games', 'entertainment'],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // Only used by link previews; no need to download it for offline play.
          globIgnores: ['og-image.png'],
          navigateFallback: `${BASE}index.html`,
        },
      }),
    spaFallback(),
  ],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'], // e2e/ is for Playwright
    setupFiles: ['./src/test/setup.ts'],
    // The PWA plugin is off in tests, so its virtual module is replaced by a stub.
    alias: { 'virtual:pwa-register/react': resolve('src/test/pwa-register-stub.ts') },
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/main.tsx', 'src/vite-env.d.ts'],
    },
  },
});
