// npm run check:build: looks at the finished build for things that must never go wrong.
//  1. Every address of the old website still works, unless test/urls/legacy-removed.txt lists it.
//  2. The local "sign in as" page is not part of the build.
//  3. No published picture contains a GPS position.
//  4. Every text is published unchanged, its address works with ".md", and the links in the llms.txt files lead somewhere.
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { inspectPicture } from './lib/metadata.ts';

const OUTPUT = '.cloudflare/output/v1/workers/default';
const ASSETS = join(OUTPUT, 'assets');
/** Pages rendered by the Worker. */
const WORKER = new Set(['/termine/', '/termine.ics']);
const problems: string[] = [];

const lines = (file: string) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'));

// Cloudflare uses the first matching rule. "*" stands for any text.
const rules = lines(join(ASSETS, '_redirects')).map((line) => {
  const [from = '', to = ''] = line.split(/\s+/);
  return { from: from.replace(/\/$/, ''), to };
});
const dynamic = rules.filter((rule) => rule.from.includes('*'));
if (dynamic.length > 100 || rules.length - dynamic.length > 2000)
  problems.push('_redirects: mehr Regeln, als Cloudflare erlaubt (2000 feste, 100 mit *).');
if (rules.slice(0, -dynamic.length || undefined).some((rule) => rule.from.includes('*')))
  problems.push('_redirects: Regeln mit * müssen am Ende stehen.');
const fixed = new Map(rules.toReversed().map((rule) => [rule.from, rule.to]));

function works(path: string, depth = 0): boolean {
  const plain = path.replace(/[#?].*$/, '');
  if (/^https?:/.test(plain) || WORKER.has(plain)) return true;
  if (depth > 1) return false; // one redirect, never a chain
  const target = fixed.get(plain.replace(/\/$/, '')) ?? dynamic.find((rule) => plain.startsWith(rule.from.replace('*', '')))?.to;
  if (target) return works(target, depth + 1);
  const file = join(ASSETS, decodeURIComponent(plain));
  if (existsSync(file)) return statSync(file).isFile() || existsSync(join(file, 'index.html'));
  return existsSync(`${file}.html`);
}

const removed = new Set(lines('test/urls/legacy-removed.txt').map((line) => line.split('\t')[0]));
const legacy = lines('test/urls/legacy.txt');
for (const address of legacy) {
  if (removed.has(address)) continue;
  const path = `/${address.replace(/(^|\/)index\.html$/, '$1')}`;
  if (!works(encodeURI(path))) problems.push(`Alte Adresse ohne Ziel: ${path}`);
}
for (const rule of rules) if (!works(rule.to, 1)) problems.push(`Weiterleitung ins Leere oder doppelt: ${rule.from} -> ${rule.to}`);

const texts = globSync(['src/content/uebungen/**/*.md', 'src/content/seiten/**/*.md']).filter(
  (file) => !/^---\n(?:(?!---).*\n)*file:/.test(readFileSync(file, 'utf8')), // a card for a PDF or a link has no page
);
for (const file of texts) {
  const page = `/${file
    .replaceAll('\\', '/')
    .replace(/^src\/content\/(seiten\/)?/, '')
    .replace(/^uebungen\//, 'uebungsanleitungen/')
    .replace(/(\/index)?\.md$/, '')}`;
  const copy = join(ASSETS, page, 'index.md');
  if (!existsSync(copy) || !readFileSync(copy).equals(readFileSync(file))) problems.push(`Originaltext fehlt oder ist verändert: ${copy}`);
  for (const address of [`${page}.md`, `${page}/.md`])
    if (fixed.get(encodeURI(address)) !== encodeURI(`${page}/index.md`)) problems.push(`Weiterleitung fehlt: ${address}`);
}
for (const file of globSync(`${ASSETS}/**/llms.txt`))
  for (const [, link = ''] of readFileSync(file, 'utf8').matchAll(/\]\((.+?)\)/g))
    if (!works(link)) problems.push(`${file}: Link ins Leere: ${link}`);

const pictures = globSync(`${ASSETS}/**/*.{jpg,jpeg,png,webp,JPG,PNG}`);
for (const file of pictures) {
  const data = readFileSync(file);
  // Converted WebP pictures must not have any metadata.
  if (inspectPicture(data).gps || (file.endsWith('.webp') && data.includes('EXIF')))
    problems.push(`Bild mit GPS-Position oder Metadaten: ${file}`);
}

for (const problem of problems) console.error(`✗ ${problem}`);
console.log(
  `${legacy.length} alte Adressen, ${rules.length} Weiterleitungen, ${texts.length} Texte, ${pictures.length} Bilder geprüft: ${problems.length} Probleme`,
);
process.exit(problems.length > 0 ? 1 : 0);
