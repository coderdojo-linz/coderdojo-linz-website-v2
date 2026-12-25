import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import sitemap from '@astrojs/sitemap';
import { transformerMetaHighlight } from '@shikijs/transformers';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'astro/config';
import contentFiles from './integrations/content-files.ts';
import devSignIn from './integrations/dev-sign-in.ts';
import { blockPlugin, htmlPlugin } from './src/markdown/plugins.ts';

export default defineConfig({
  site: 'https://linz.coderdojo.net',
  output: 'static',
  trailingSlash: 'ignore',
  adapter: cloudflare({
    imageService: 'compile',
    // Pictures and Markdown need Node while building. What this means for imports: docs/architecture.md
    prerenderEnvironment: 'node',
    // The end-to-end tests have their own local database.
    persistState: process.env['E2E_STATE'] ? { path: process.env['E2E_STATE'] } : true,
  }),
  // The default drops the space at line breaks between text and a link.
  compressHTML: true,
  session: false, // otherwise the adapter adds a key-value store that we do not use
  devToolbar: { enabled: false },
  integrations: [
    // /termine comes from the Worker, so the build does not know it.
    sitemap({ customPages: ['https://linz.coderdojo.net/termine/'], filter: (page) => !page.endsWith('/kontakt/gesendet/') }),
    contentFiles(),
    devSignIn(),
  ],
  image: { layout: 'constrained', breakpoints: [480, 800, 1280, 1920] },
  markdown: {
    processor: satteri({ features: { directive: true }, mdastPlugins: [blockPlugin], hastPlugins: [htmlPlugin] }),
    shikiConfig: { theme: 'github-light-high-contrast', transformers: [transformerMetaHighlight()] },
  },
  // The mentor area allows no inline scripts and styles (see src/middleware.ts), so everything becomes a file.
  build: { inlineStylesheets: 'never' },
  vite: { plugins: [tailwindcss(), react()], build: { assetsInlineLimit: 0 } },
});
