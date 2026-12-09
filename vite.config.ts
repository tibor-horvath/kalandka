import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { thirdPartyNotices } from './scripts/third-party-notices.mjs';

export default defineConfig(({ mode }) => {
  // Public origin for the Open Graph tags in index.html, e.g. SITE_URL=https://www.kalandka.hu.
  // Crawlers want absolute URLs; without it the tags fall back to root-relative paths.
  const siteUrl = (loadEnv(mode, '.', 'SITE_URL').SITE_URL ?? '').replace(/\/+$/, '');

  return {
    plugins: [
      react(),
      {
        name: 'site-url',
        transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', siteUrl)
      },
      // dist/third-party-notices.json and .txt: the licenses of the packages and fonts the app ships (the licenses page).
      thirdPartyNotices(),
      VitePWA({
        // A new version waits until the child is back on the home screen (src/lib/update.ts registers it).
        registerType: 'prompt',
        injectRegister: false,
        // PNG icons, favicon and <head> links are generated from public/icon.svg (see pwa-assets.config.ts).
        pwaAssets: { config: true },
        manifest: {
          id: '/',
          name: 'Kalandka',
          short_name: 'Kalandka',
          description: 'Számolós és logikai játékok 5–7 éveseknek.',
          lang: 'hu',
          // The installed app opens on the game; / is the landing page (src/App.tsx). The id stays '/', so existing installs keep their identity.
          start_url: '/jatek',
          display: 'fullscreen',
          // Phones and tablets work either way up (an upright tablet gets the portrait layout, see components/Stage.tsx).
          orientation: 'any',
          background_color: '#DDF0FA',
          theme_color: '#FFC93C',
          categories: ['education', 'games', 'kids']
        },
        // Precache the whole app on first visit, so later launches load nothing from the server
        // (offline or not) and an update downloads only the files whose content changed.
        workbox: {
          // Audio and images are listed ahead of use, so recordings or pictures added later work offline too.
          // Plain .woff fonts are left out: every browser that runs the app picks the .woff2.
          // .json and .txt are the third-party notices, so the licenses page works offline too.
          globPatterns: ['**/*.{js,css,html,svg,png,webp,ico,woff2,mp3,m4a,ogg,json,txt}'],
          // The link-preview image is only fetched by crawlers, never by the app.
          globIgnores: ['og.png', 'staticwebapp.config.json']
        }
      })
    ],
    build: {
      // Fonts always ship as files: Vite would inline the ~1 kB ő ű subsets (src/assets/fonts) as data: URLs,
      // which the CSP's font-src 'self' (public/staticwebapp.config.json) blocks, so ő and ű fell back to another font.
      assetsInlineLimit: (file: string) => (file.endsWith('.woff2') ? false : undefined)
    },
    test: {
      environment: 'node'
    }
  };
});
