import cloudflare from '@astrojs/cloudflare';
import { satteri } from '@astrojs/markdown-satteri';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import { transformerMetaHighlight } from '@shikijs/transformers';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import contentFiles from './integrations/content-files.ts';
import devSignIn from './integrations/dev-sign-in.ts';
import { blockPlugin, htmlPlugin } from './src/markdown/plugins.ts';

export default defineConfig({
  site: 'https://linz.coderdojo.net',
  output: 'static',
  trailingSlash: 'ignore',
  adapter: cloudflare({ imageService: 'compile', prerenderEnvironment: 'node' }),
  // The default drops the space at line breaks between text and a link.
  compressHTML: true,
  session: false,
  integrations: [
    react(),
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
  vite: { plugins: [tailwindcss()] },
});
