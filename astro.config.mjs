// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://bmf-preview.vercel.app',
  output: 'static',
  adapter: vercel({
    webAnalytics: { enabled: false },
    imageService: true,
  }),
  i18n: {
    defaultLocale: 'ko',
    locales: ['ko', 'en', 'ja', 'zh'],
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false,
    },
    fallback: {
      en: 'ko',
      ja: 'ko',
      zh: 'ko',
    },
  },
  integrations: [
    sitemap({
      i18n: {
        defaultLocale: 'ko',
        locales: { ko: 'ko', en: 'en', ja: 'ja', zh: 'zh' },
      },
    }),
  ],
  build: {
    format: 'directory',
    assets: '_astro',
  },
  vite: {
    server: { watch: { ignored: ['**/public/uploads/**'] } },
  },
});
