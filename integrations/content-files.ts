import { createReadStream, existsSync, statSync } from 'node:fs';
import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { AstroIntegration } from 'astro';
import { parse } from 'yaml';

/** Folders whose files (pictures, downloads, demos) are published next to the page they belong to. */
const FOLDERS = [
  { url: '/uebungsanleitungen/', dir: 'src/content/uebungen/' },
  { url: '/', dir: 'src/content/seiten/' },
];
/** Hero and card pictures have their own addresses below /images. */
const PRIVATE = /[\\/]seiten[\\/]bilder([\\/]|$)/;

const TYPES: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript',
  css: 'text/css',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  gif: 'image/gif',
  pdf: 'application/pdf',
};

/** One redirect per former address, plus one without .html, because GitHub Pages served both. */
async function redirects(root: string): Promise<string[]> {
  const rules: string[] = [];
  for (const { url, dir } of FOLDERS) {
    const base = join(root, dir);
    const files = (await readdir(base, { recursive: true })).filter((f) => f.endsWith('.md')).sort();
    for (const file of files) {
      const matter = /^---\n([\s\S]*?)\n---/.exec(await readFile(join(base, file), 'utf8'))?.[1];
      const { aliases = [], file: download } = parse(matter ?? '') as { aliases?: string[]; file?: string };
      const page = file
        .replaceAll('\\', '/')
        .replace(/(^|\/)index\.md$/, '$1')
        .replace(/\.md$/, '/');
      // A card for a PDF or a link has no page of its own. Its old address leads to the target.
      if (download) rules.push(`${encodeURI(url + page)} ${download.startsWith('http') ? download : encodeURI(url + page + download)} 301`);
      // The former news feeds.
      if (url !== '/' && files.some((f) => f !== file && f.startsWith(page)))
        rules.push(`${encodeURI(url + page)}index.xml ${encodeURI(url + page)} 301`);
      for (const alias of aliases) {
        const target = encodeURI(url + page);
        rules.push(`${encodeURI(alias)} ${target} 301`);
        const short = alias.replace(/\.html$/, '');
        // /sponsoring.html became /sponsoring/. A rule for /sponsoring would point to itself.
        if (short !== alias && `${short}/` !== url + page) rules.push(`${encodeURI(short)} ${target} 301`);
      }
    }
  }
  // The biographies are now part of one page.
  for (const file of (await readdir(join(root, 'src/content/mentoren'))).filter((f) => f.endsWith('.md')).sort()) {
    const slug = file.replace(/\.md$/, '');
    rules.push(`/mentoren/${encodeURI(slug)}/ /mentoren/#${encodeURI(slug)} 301`);
  }
  return rules;
}

export default function contentFiles(): AstroIntegration {
  let root = '';
  return {
    name: 'content-files',
    hooks: {
      'astro:config:done': ({ config }) => {
        root = fileURLToPath(config.root);
      },
      'astro:server:setup': ({ server }) => {
        server.middlewares.use((request, response, next) => {
          const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
          if (path.includes('..') || path.endsWith('.md')) return next();
          for (const { url, dir } of FOLDERS) {
            const file = join(root, dir, path.slice(url.length));
            if (!path.startsWith(url) || PRIVATE.test(file) || !existsSync(file) || !statSync(file).isFile()) continue;
            response.setHeader('content-type', TYPES[file.split('.').at(-1)?.toLowerCase() ?? ''] ?? 'application/octet-stream');
            createReadStream(file).pipe(response);
            return;
          }
          next();
        });
      },
      'astro:build:done': async ({ dir, logger }) => {
        const out = fileURLToPath(dir);
        for (const folder of FOLDERS) {
          await cp(join(root, folder.dir), join(out, folder.url), {
            recursive: true,
            filter: (f) => !f.endsWith('.md') && !PRIVATE.test(f),
          });
        }
        const rules = await redirects(root);
        const file = join(out, '_redirects');
        const own = (await readFile(file, 'utf8')).split('\n').filter((line) => line.trim() && !line.startsWith('#'));
        // Rules with * must come last. Cloudflare counts everything after the first one as such a rule and allows only 100.
        const all = [...own, ...rules];
        await writeFile(file, `${[...all.filter((r) => !r.includes('*')), ...all.filter((r) => r.includes('*'))].join('\n')}\n`);
        logger.info(`${rules.length} Weiterleitungen aus den Inhalten`);
      },
    },
  };
}
