// Checks texts and pictures and explains problems in German, because authors read these messages.
//   node scripts/check-content.ts
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseDocument } from 'yaml';
import { inspectPicture } from './lib/metadata.ts';

const CONTENT = 'src/content';
const PICTURES = [CONTENT, 'public', 'src/assets'];
const MB = 1024 * 1024;
/** Cloudflare refuses the whole deployment if one file is larger than 25 MiB. */
const MAX_FILE = 24 * MB;
const BLOCKS = ['bild', 'hinweis', 'pdf', 'einbettung', 'knopf', 'bankverbindung'];
/** Pages and folders without a file in src/content or public. */
const ROUTES = ['/', '/termine/', '/info/', '/mentoren/', '/impressum/', '/datenschutz/'];

let errors = 0;
let warnings = 0;
const verbose = process.argv.includes('--alle');

function report(kind: 'error' | 'warning', file: string, line: number, message: string) {
  if (kind === 'error') errors++;
  else warnings++;
  if (process.env['GITHUB_ACTIONS']) console.log(`::${kind} file=${file},line=${line}::${message}`);
  else if (kind === 'error' || verbose) console.log(`${kind === 'error' ? 'Fehler' : 'Hinweis'}  ${file}:${line}\n        ${message}`);
}

const files = PICTURES.flatMap((dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => join(e.parentPath, e.name)),
);

function missing(path: string): string {
  const name = path.split('/').at(-1) ?? '';
  const near = existsSync(dirname(path)) && readdirSync(dirname(path)).find((n) => n.toLowerCase() === name.toLowerCase());
  return near ? `Meintest du "${near}"? Groß- und Kleinschreibung zählt.` : 'Liegt die Datei im selben Ordner wie dieser Text?';
}

const redirects = new Set<string>(
  readFileSync('public/_redirects', 'utf8')
    .split('\n')
    .map((l) => l.split(' ')[0] ?? ''),
);
const markdown = files.filter((f) => f.startsWith(CONTENT) && f.endsWith('.md'));
for (const file of markdown) {
  for (const [, alias] of readFileSync(file, 'utf8')
    .split('\n---')[0]
    ?.matchAll(/^\s+- (\/\S+)/gm) ?? [])
    if (alias) redirects.add(alias);
}

/** Does an address of our own website exist? */
function exists(address: string): boolean {
  const path = decodeURI(address).replace(/[?#].*$/, '');
  const folder = `${path.replace(/\/$/, '')}/`;
  if (ROUTES.includes(folder) || redirects.has(path) || redirects.has(folder)) return true;
  const inTutorials = path.replace(/^\/uebungsanleitungen(\/|$)/, 'src/content/uebungen/');
  const candidates = [
    join('public', path),
    join('src/content/seiten', path),
    join('src/content/seiten', `${path.replace(/\/$/, '')}.md`),
    ...(inTutorials === path ? [] : [inTutorials]),
  ];
  return candidates.some((c) => existsSync(c));
}

/** The address under which a text is published. */
const pageAddress = (file: string) =>
  file
    .replace(/^src\/content\/uebungen\//, '/uebungsanleitungen/')
    .replace(/^src\/content\/(seiten|mentoren)\//, '/')
    .replace(/(^|\/)index\.md$/, '$1')
    .replace(/\.md$/, '/');

function checkText(file: string) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  const end = lines[0] === '---' ? lines.indexOf('---', 1) : -1;
  if (end < 0) {
    report('error', file, 1, 'Am Anfang fehlt der Block mit den Angaben zwischen zwei Zeilen "---".');
    return;
  }
  const matter = parseDocument(lines.slice(1, end).join('\n'));
  for (const problem of matter.errors)
    report(
      'error',
      file,
      (problem.linePos?.[0].line ?? 0) + 1,
      `Die Angaben am Anfang sind kein gültiges YAML: ${problem.message.split('\n')[0]}`,
    );
  for (const [i, line] of lines.slice(0, end).entries()) {
    const picture = /^(img|image|heroImage): +["']?(\.[^"']+?)["']?$/.exec(line)?.[2];
    if (picture && !existsSync(join(dirname(file), picture)))
      report('error', file, i + 1, `Das Bild "${picture}" gibt es nicht. ${missing(join(dirname(file), picture))}`);
    const download = /^file: +["']?([^"']+?)["']?$/.exec(line)?.[1];
    if (download && !download.startsWith('http') && !existsSync(join(dirname(file), download)))
      report('error', file, i + 1, `Die Datei "${download}" gibt es nicht. ${missing(join(dirname(file), download))}`);
  }

  let fence = '';
  let open = 0;
  for (const [i, line] of lines.entries()) {
    if (i <= end) continue;
    const mark = /^\s*(?:[-*]|\d+\.)?\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && (!fence || (mark.startsWith(fence) && /^\s*[`~]+\s*$/.test(line)))) {
      fence = fence ? '' : mark;
      continue;
    }
    if (fence || (/^(\t| {4,})\S/.test(line) && open === 0 && /^\s*</.test(line))) continue;
    const plain = line.replace(/`[^`]*`|<!--.*?-->/g, '');

    const block = /^\s*(?:(?:[-*]|\d+\.)\s+)?(:{2,})\s*([\p{L}-]*)/u.exec(plain);
    if (block?.[1]) {
      const name = block[2] ?? '';
      if (name && !BLOCKS.includes(name))
        report('error', file, i + 1, `Den Baustein "${name}" gibt es nicht. Möglich sind: ${BLOCKS.join(', ')}.`);
      if (block[1].length > 2) open += name ? 1 : -1;
    }
    for (const [, target = ''] of plain.matchAll(/!\[[^\]]*\]\((?:<([^>]+)>|([^)\s]+))[^)]*\)/g).map((m) => [m[0], m[1] ?? m[2]])) {
      if (/^(https?:)/.test(target))
        report(
          'error',
          file,
          i + 1,
          `Das Bild "${target}" liegt auf einer anderen Website. Bitte speichere es im Ordner "img" neben diesem Text.`,
        );
      else if (target.startsWith('/') ? !exists(target) : !existsSync(join(dirname(file), decodeURI(target))))
        report('error', file, i + 1, `Das Bild "${target}" gibt es nicht. ${missing(join(dirname(file), decodeURI(target)))}`);
    }
    for (const [, target = ''] of plain
      .matchAll(/(?<!!)\[[^\]]*\]\((?:<([^>]+)>|([^)\s]+))[^)]*\)|(?:href|src)="([^"]+)"/g)
      .map((m) => [m[0], m[1] ?? m[2] ?? m[3]])) {
      if (!target || /^(https?:|mailto:|tel:|#)/.test(target)) continue;
      const known = exists(new URL(target, `http://x${pageAddress(file)}`).pathname);
      if (!known) report('error', file, i + 1, `Der Link "${target}" führt auf keine Seite und keine Datei dieser Website.`);
    }
  }
  if (open !== 0)
    report('error', file, lines.length, `Ein Baustein ist nicht geschlossen. Zu jeder Zeile wie ":::bild" gehört eine Zeile ":::".`);
}

for (const file of markdown) checkText(file);
for (const file of files) {
  const { size } = statSync(file);
  if (size > MAX_FILE) report('error', file, 1, `Die Datei ist ${Math.round(size / MB)} MB groß. Erlaubt sind höchstens 24 MB.`);
  if (!/\.(jpe?g|png)$/i.test(file)) continue;
  if (size > MB) report('warning', file, 1, `Das Bild ist ${(size / MB).toFixed(1)} MB groß. Bitte auf unter 1 MB verkleinern.`);
  if (inspectPicture(readFileSync(file)).gps)
    report('error', file, 1, 'Das Bild enthält den Ort der Aufnahme (GPS). Bitte speichere es ohne diese Angabe.');
}

console.log(
  `${markdown.length} Texte geprüft: ${errors} Fehler, ${warnings} Hinweise${warnings && !verbose ? ' (mit --alle anzeigen)' : ''}.`,
);
process.exitCode = errors ? 1 : 0;
