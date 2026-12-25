// Converts the old Hugo site into this project. Can run again until the cutover:
//   node scripts/migrate-content.ts ../coderdojo-linz.github.io
// It rewrites src/content and the copied files in public/, so do not edit converted pages by hand before
// the cutover. Corrections that must survive belong into FIXES below.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { parse, stringify } from 'yaml';
import { inspectPicture } from './lib/metadata.ts';

const OLD = process.argv[2];
if (!OLD || !existsSync(join(OLD, 'content/_index.md'))) {
  console.error('Aufruf: node scripts/migrate-content.ts <Ordner der alten Hugo-Seite>');
  process.exit(1);
}
const CONTENT = 'src/content';
const stats = new Map<string, number>();
const count = (key: string, n = 1) => stats.set(key, (stats.get(key) ?? 0) + n);
const warnings: string[] = [];

// ---------------------------------------------------------------------------------------------------------------------
// Decisions

/** Files of the old site that are not published any more. The reason ends up in test/urls/legacy-removed.txt. */
const REMOVED: [RegExp, string][] = [
  [/^uebungsanleitungen\/programmieren\/web\/erste-schritte-mit-three-js\//, 'three.js-Modelle, 253 MB, nirgends verlinkt'],
  [/^(js|css|scss|sass)\/|^(style|vendor)[^/]*\.css(\.map)?$/, 'Skripte und Formate der alten Seite'],
  [/^images\/.*_hu_[^/]*$/, 'von Hugo verkleinerte Bilder, das Original bleibt'],
  [/^(\.nojekyll|CNAME|azure-pipelines\.yml|readme\.md)$/, 'Dateien der alten Veröffentlichung, keine Inhalte'],
  [/(\.mdattiny|\.md\.old|\.DS_Store)$/, 'vergessene Arbeitskopien'],
];

const DEAD = null;
/** Pictures that the old site loaded from other hosts. Local copies avoid foreign requests; dead ones are dropped. */
const REMOTE_IMAGES: Record<string, { file: string; source: string; label: string } | null> = {
  'https://upload.wikimedia.org/wikipedia/commons/6/60/Tower_of_Hanoi_4.gif': {
    file: 'tower-of-hanoi.gif',
    source: 'https://commons.wikimedia.org/wiki/File:Tower_of_Hanoi_4.gif',
    label: 'Wikimedia Commons',
  },
  'https://upload.wikimedia.org/wikipedia/commons/1/13/Zeichen_224_20px.png': {
    file: 'zeichen-224-20px.png',
    source: 'https://commons.wikimedia.org/wiki/File:Zeichen_224_20px.png',
    label: 'Wikimedia Commons',
  },
  'https://upload.wikimedia.org/wikipedia/commons/e/e5/Zeichen_224.svg': {
    file: 'zeichen-224.svg',
    source: 'https://commons.wikimedia.org/wiki/File:Zeichen_224.svg',
    label: 'Wikimedia Commons',
  },
  'https://upload.wikimedia.org/wikipedia/commons/f/fe/TusiCouple.gif': {
    file: 'tusi-couple.gif',
    source: 'https://commons.wikimedia.org/wiki/File:TusiCouple.gif',
    label: 'Wikimedia Commons',
  },
  'https://upload.wikimedia.org/wikipedia/commons/a/ad/HueScale.svg': {
    file: 'hue-scale.svg',
    source: 'https://commons.wikimedia.org/wiki/File:HueScale.svg',
    label: 'Wikimedia Commons',
  },
  'https://imgs.xkcd.com/comics/reaction_maps.png': { file: 'reaction-maps.png', source: 'https://xkcd.com/', label: 'xkcd.com' },
  'http://www.scalingbits.com/sites/default/files/4hanoi.png': DEAD,
  'http://www.antme.net/wp-content/themes/antme/img/logo.png': DEAD,
  'https://code.org/images/tutorials/resubmission/codeorg.jpg': DEAD,
  'https://code.org/images/tutorials/resubmission/frozen.jpg': DEAD,
  'https://code.org/images/tutorials/resubmission/starwars.jpg': DEAD,
  'https://code.org/images/fit-478/mc/mc_landing_2015.png': DEAD,
};

/** Corrections in single files, applied before the conversion. Key: path below content/. */
const FIXES: Record<string, [string | RegExp, string][]> = {
  'uebungsanleitungen/programmieren/scratch/pakete-fangen/index.md': [['Boden fallen\nund kaputt', 'Boden fallen und kaputt']],
  'uebungsanleitungen/programmieren/scratch/zahlen-raten/index.md': [['aliasis:', 'aliases:']],
  'uebungsanleitungen/programmieren/web/svg-fraktalbaum/index.md': [['{:target=_blank}', '']],
  'uebungsanleitungen/programmieren/python/von-scratch-zu-python/index.md': [
    ['(source/Von Scratch zu Python.pyw)', '(<source/Von Scratch zu Python.pyw>)'],
    ['(source/Von Scratch zu Python.sb3)', '(<source/Von Scratch zu Python.sb3>)'],
  ],
  'info/eltern.md': [
    ['<a name="Laptop" />', ''],
    ['Termine</a></p></p>', 'Termine</a></p>'],
    [/(href="\/anmeldung\.html">)Zur Anmeldung/g, '$1Zu den Terminen'],
    ['imgposition: "50% 30%"', 'imgposition: "50% 0%"'],
  ],
  'info/kinder-und-jugendliche.md': [['Termine</a></p></p>', 'Termine</a></p>']],
  'info/schulen.md': [['imgposition: "50% 20%"', 'imgposition: "50% 50%"']],
  'sponsoring.md': [['heroImagePosition: "50% 75%"', 'heroImagePosition: "50% 45%"']],
  'linz-codes/_index.md': [
    ["heroImagePosition: '100% 100%'", "heroImagePosition: '50% 30%'"],
    ['<div id="linz-codes-header"></div>\n\n', ''],
    ['<div id="sponsored-by"></div>\n\n', ''],
    ['<div class="timetable"></div>\n\n', ''],
    [/<p>&nbsp;<\/p>\n/g, ''],
    ['{{< ref "/uebungsanleitungen/programmieren/scratch/fang-mich.md" >}}', '/uebungsanleitungen/programmieren/scratch/fang-mich/'],
    ['{{< ref "/uebungsanleitungen/programmieren/scratch/virus-buster.md" >}}', '/uebungsanleitungen/programmieren/scratch/virus-buster/'],
    ["microsoft.png 'Dynatrace'", "microsoft.png 'Microsoft'"],
    [/<div class="video-container">\n\s*(<iframe[^>]*><\/iframe>)\n<\/div>/, '$1'],
  ],
};

const ENGLISH = /^programmieren\/scratch\/en(\/|$)/;

/** Demos that can only be played with a keyboard. */
const NEEDS_KEYBOARD = /source\/index\.html|projects\/(554364689|891152093|554542820|554538082|723110107|850087984)|Bubble-Blaster/;

// ---------------------------------------------------------------------------------------------------------------------
// Paths

/** How Hugo turned a folder name into a part of the address. */
const segment = (name: string) =>
  name
    .toLowerCase()
    .replaceAll(' ', '-')
    .replace(/[^\p{L}\p{N}_+.-]/gu, '');

/** Folders down to the page are renamed like Hugo did; everything below the page keeps its name. */
function outputDir(root: string, dir: string): string {
  if (dir === '') return '';
  const parts = dir.split('/');
  let pageDepth = 0;
  parts.forEach((_, i) => {
    const folder = join(root, ...parts.slice(0, i + 1));
    if (existsSync(join(folder, 'index.md')) || existsSync(join(folder, '_index.md'))) pageDepth = i + 1;
  });
  return parts.map((p, i) => (i < pageDepth ? segment(p) : p)).join('/');
}

const isPicture = (file: string) => /\.(jpe?g|png)$/i.test(file);

function copyFile(from: string, to: string) {
  mkdirSync(dirname(to), { recursive: true });
  if (!isPicture(from)) return cpSync(from, to);
  const data = readFileSync(from);
  const { clean, gps } = inspectPicture(data);
  if (gps) count('Bilder mit Position bereinigt');
  if (clean !== data) count('Bilder ohne Metadaten');
  writeFileSync(to, clean);
}

function walk(root: string, dir = ''): string[] {
  return readdirSync(join(root, dir), { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : 1))
    .flatMap((e) => (e.isDirectory() ? walk(root, join(dir, e.name)) : [join(dir, e.name)]));
}

// ---------------------------------------------------------------------------------------------------------------------
// Markdown

const attribute = (value: string) => `"${value.replaceAll('"', '&quot;')}"`;

/** Text inside code blocks must not be touched by the HTML replacements. */
function outsideCode(text: string, change: (part: string) => string): string {
  const fence = /^([ \t]*(?:>[ \t]*)?)(`{3,})[^\n]*\n[\s\S]*?^[ \t]*(?:>[ \t]*)?\2[ \t]*$/gm;
  let result = '';
  let last = 0;
  for (const m of text.matchAll(fence)) {
    result += change(text.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return result + change(text.slice(last));
}

function embed(url: string, title: string, height?: string, width?: string): string {
  const parts = [`src=${attribute(url)}`, `titel=${attribute(/source\/index\.html/.test(url) ? 'Das fertige Spiel' : title)}`];
  if (width) parts.push(`breite=${Number.parseInt(width, 10)}`);
  if (height) parts.push(`hoehe=${Number.parseInt(height, 10)}`);
  if (NEEDS_KEYBOARD.test(url)) parts.push('tastatur="ja"');
  count('Einbettungen');
  return `::einbettung{${parts.join(' ')}}`;
}

function convertHtml(text: string): string {
  let heading = '';
  return text
    .split(/(?=^#{1,6} )/m)
    .map((part) => {
      heading = /^#{1,6} (.*)$/m.exec(part)?.[1]?.trim() ?? heading;
      const title = heading.replace(/[*_`<>]/g, '') || 'Demo';
      return part
        .replace(/<iframe\b([^>]*)>\s*<\/iframe>/g, (_, attrs: string) => {
          const get = (name: string) => new RegExp(`\\b${name}="([^"]*)"`).exec(attrs)?.[1];
          const url = (get('src') ?? '').replace('www.youtube.com', 'www.youtube-nocookie.com').replace(/\?si=.*$/, '');
          return `\n${embed(url, title, get('height'), get('width'))}\n`;
        })
        .replace(/<script async src="\/\/(jsfiddle\.net\/[^"]+?)\/embed\/([^"]*)"><\/script>/g, (_, fiddle: string, rest: string) =>
          embed(`https://${fiddle}/embedded/${rest}`, title, '400'),
        );
    })
    .join('')
    .replace(
      /(?:<br\s*\/?>\s*)?<p class="text-center"><a class="btn btn-primary" href="([^"]+)"[^>]*>(.*?)<\/a><\/p>[ \t]*/g,
      (_, href: string, label: string) => {
        count('Knöpfe');
        return `\n\n::knopf[${label.replaceAll('&nbsp;', ' ').replace(/\s*\.\.\.$/, '')}]{href=${attribute(href)}}\n`;
      },
    )
    .replace(/\n{4,}/g, '\n\n\n')
    .replace(/(\]\(|href=")\/termine\.html/g, '$1/termine/')
    .replace(/(\]\(|href=")\/anmeldung\.html/g, '$1/termine/')
    .replace(/(\]\(|href=")\/termine(?=[)"])/g, '$1/termine/');
}

const LANGUAGES: Record<string, string> = { cmd: 'bat', batch: 'bat', highlight: 'text' };
const language = (name: string) => LANGUAGES[name.toLowerCase()] ?? name.toLowerCase();

const imageBlock =
  /(?<pre>^[ \t]*(?:\d+\.|[-*])?[ \t]*)?\{\{<\s*imgblock\s+(?<args>(?:(?!>\}\}).)*?)\s*>\}\}(?<inner>(?:(?!\{\{<\s*imgblock)[\s\S])*?)\{\{<\s*\/imgblock\s*>\}\}/gm;

function convertImages(text: string, page: string, dir: string): string {
  const files = new Map(walk(dir).map((f) => [f.toLowerCase(), f]));
  const convertOne = (...m: unknown[]): string => {
    const { pre: rawPre, args, inner } = m.at(-1) as { pre?: string; args: string; inner: string };
    const pre = rawPre ?? '';
    const values = [...args.matchAll(/""[^"]*""|"[^"]*"|\S+/g)].map((v) => v[0].replace(/^"+|"+$/g, ''));
    let src = values[0] ?? '';
    const alt = (values[1] ?? '').replace(/[[\]]/g, '');
    const width = values[2];
    let body = inner.replace(/^\n+|\s+$/g, '');
    let image: string;
    if (src.startsWith('http')) {
      const local = REMOTE_IMAGES[src];
      if (local === undefined) warnings.push(`${page}: unbekanntes fremdes Bild ${src}`);
      image = local ? `![${alt}](img/${local.file})` : '';
      if (local && body.trim()) body += `\n\nBildquelle: [${local.label}](${local.source})`;
      else if (local) image += `\n\nBildquelle: [${local.label}](${local.source})`;
    } else {
      if (!existsSync(join(dir, src))) {
        const match = files.get(src.toLowerCase().replace(/^\.\//, ''));
        if (match) src = match;
        else warnings.push(`${page}: Bild fehlt ${src}`);
      }
      image = `![${alt}](${/[ ()]/.test(src) ? `<${src}>` : src})`;
    }
    if (!alt) count('Bilder ohne Alternativtext');
    if (!body.trim()) {
      count('einfache Bilder');
      return pre + image;
    }
    if (!image) return pre + body.trimStart();
    count(':::bild');
    const colons = ':'.repeat(
      3 + (/^\s*:{3,}/m.test(body) ? Math.max(...[...body.matchAll(/^\s*(:{3,})/gm)].map((c) => c[1]?.length ?? 0)) - 2 : 0),
    );
    const indent = ' '.repeat(pre.length);
    const lines = [image, '', ...body.trimStart().split('\n'), colons].map((l) => (l.trim() ? indent + l : ''));
    return `${pre}${colons}bild${width ? `{breite=${width}}` : ''}\n${lines.join('\n')}`;
  };
  let before: string;
  let result = text;
  do {
    before = result;
    result = before.replace(imageBlock, convertOne);
  } while (result !== before);
  return result.replace(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/g, (all, alt: string, url: string) => {
    const local = REMOTE_IMAGES[url];
    if (local === undefined) return all;
    return local ? `![${alt}](img/${local.file})\n\nBildquelle: [${local.label}](${local.source})` : '';
  });
}

function convertBody(text: string, page: string, dir: string): string {
  let t = text.replace(
    /^([ \t]*)\{\{<\s*highlight\s+(.*?)\s*>\}\}([\s\S]*?)\{\{<\s*\/\s*highlight\s*>\}\}/gm,
    (_, indent: string, args: string, code: string) => {
      count('highlight');
      const lines = /hl_lines="?([\d\-\s]+)/.exec(args)?.[1]?.trim().split(/\s+/).join(',');
      return `${indent}\`\`\`${language(args.split(/\s/)[0] ?? '')}${lines ? ` {${lines}}` : ''}\n${code.replace(/^\n+|\n+$/g, '')}\n${indent}\`\`\``;
    },
  );
  t = convertImages(t, page, dir);
  t = t
    .replace(/\{\{<\s*alertblock\s*>\}\}\s*([\s\S]*?)\s*\{\{<\s*\/alertblock\s*>\}\}/g, ':::hinweis\n$1\n:::')
    .replace(/\{\{<\s*button\s+href="([^"]+)"\s+text="([^"]+)"\s*>\}\}/g, '\n::knopf[$2]{href="$1"}\n')
    .replace(/\{\{<\s*pdf-reader\s+"([^"]+)"\s*>\}\}/g, '\n::pdf{src="$1"}\n')
    .replace(/\{\{<\s*bankdetails\s*>\}\}/g, '::bankverbindung')
    .replace(/^([ \t]*(?:>[ \t]*)?```)[ \t]*([A-Za-z#+]+)[ \t]*(?=\n)/gm, (_, ticks: string, lang: string) => ticks + language(lang));
  t = outsideCode(t, convertHtml);
  if (/\{\{</.test(outsideCode(t, (p) => p).replace(/```[\s\S]*?```/g, ''))) warnings.push(`${page}: Shortcode übrig`);
  for (const m of t.matchAll(/^\s*:{3,}(?![:\s]*$|:*bild(\{breite=\d+\})?\s*$|:*hinweis\s*$).*$/gm))
    warnings.push(`${page}: unklare Zeile "${m[0].trim()}"`);
  return t.replace(/[ \t]+$/gm, (spaces) => (spaces === '  ' ? spaces : '')).trim();
}

// ---------------------------------------------------------------------------------------------------------------------
// Front matter

type Matter = Record<string, unknown>;

function readPage(path: string, key: string): { matter: Matter; body: string } {
  let text = readFileSync(path, 'utf8')
    .replace(/^\uFEFF/, '')
    .replaceAll('\r\n', '\n');
  for (const [from, to] of FIXES[key] ?? []) {
    const next = text.replace(from, to);
    if (next === text) warnings.push(`${key}: Korrektur "${from}" passt nicht mehr`);
    text = next;
  }
  const m = /^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)/.exec(text);
  if (!m) throw new Error(`${key}: kein Front Matter`);
  return { matter: (parse(m[1] ?? '') ?? {}) as Matter, body: text.slice(m[0].length) };
}

function writePage(path: string, matter: Matter, body: string) {
  mkdirSync(dirname(path), { recursive: true });
  const clean = Object.fromEntries(Object.entries(matter).filter(([, v]) => v !== undefined && v !== null && v !== ''));
  writeFileSync(path, `---\n${stringify(clean, { lineWidth: 0 })}---\n${body ? `\n${body}\n` : ''}`);
  count('Seiten');
}

const aliases = (m: Matter) =>
  Array.isArray(m.aliases) && m.aliases.length ? m.aliases.map((a) => (String(a).startsWith('/') ? a : `/${a}`)) : undefined;

// ---------------------------------------------------------------------------------------------------------------------
// Tutorials

function migrateTutorials() {
  const root = join(OLD as string, 'content/uebungsanleitungen');
  const target = join(CONTENT, 'uebungen');
  rmSync(target, { recursive: true, force: true });
  const skip = (path: string) => REMOVED.some(([pattern]) => pattern.test(`uebungsanleitungen/${path}`));

  for (const file of walk(root).filter((f) => !f.endsWith('.md') && !skip(f))) {
    const from = dirname(file) === '.' ? '' : dirname(file);
    copyFile(join(root, file), join(target, outputDir(root, from), basename(file)));
  }

  for (const file of walk(root).filter((f) => f.endsWith('.md'))) {
    const oldDir = dirname(file) === '.' ? '' : dirname(file);
    const dir = outputDir(root, oldDir);
    const { matter: m, body } = readPage(join(root, file), `uebungsanleitungen/${file}`);
    const isScratch = m.type !== undefined;

    // Covers of all other pages were kept in static/img/<path of the parent>. They move next to the page.
    let img = m.img as string | undefined;
    if (img && !isScratch) {
      const parent = dirname(dir) === '.' ? '' : dirname(dir);
      const cover = [
        join(OLD as string, 'static/img/uebungsanleitungen', parent, img),
        join(OLD as string, 'static/uebungsanleitungen', dir, img),
        join(OLD as string, 'static/img/uebungsanleitungen', dirname(parent), img),
      ].find((path) => existsSync(path));
      if (cover) {
        const next = join(target, dir, img);
        if (existsSync(next) && !readFileSync(next).equals(inspectPicture(readFileSync(cover)).clean)) img = `titelbild-${img}`;
        copyFile(cover, join(target, dir, img));
        count('Titelbilder');
      } else {
        warnings.push(`${file}: Titelbild fehlt ${img}`);
        img = undefined;
      }
    }

    const besidePage = join(OLD as string, 'static/uebungsanleitungen', dir, img ?? '');
    if (img && isScratch && !existsSync(join(target, dir, img)) && existsSync(besidePage)) copyFile(besidePage, join(target, dir, img));

    writePage(
      join(target, dir, 'index.md'),
      {
        title: m.title,
        description: m.description,
        abstract: m.abstract,
        level: m.level,
        age: m.age,
        weight: m.weight,
        img: img && `./${img.replace(/^\.\//, '')}`,
        imgcover: m.imgcover,
        imgposition: m.imgposition,
        categories: m.categories,
        file: m.file,
        sprites: m.sprites,
        scripts: m.scripts,
        data: m.data,
        players: m.players,
        supplementaryMaterial: m.supplementaryMaterial,
        lang: ENGLISH.test(dir) && dir !== 'programmieren/scratch/en' ? 'en' : undefined,
        aliases: aliases(m),
      },
      convertBody(body, file, join(root, oldDir)),
    );
  }
}

async function fetchRemoteImages() {
  for (const file of walk(join(CONTENT, 'uebungen')).filter((f) => f.endsWith('.md'))) {
    const path = join(CONTENT, 'uebungen', file);
    const text = readFileSync(path, 'utf8');
    for (const [url, local] of Object.entries(REMOTE_IMAGES)) {
      if (!local || !text.includes(`(img/${local.file})`)) continue;
      const cache = join('scripts/fremde-bilder', local.file);
      if (!existsSync(cache)) {
        const response = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
        if (!response.ok) throw new Error(`${url}: ${response.status}`);
        mkdirSync(dirname(cache), { recursive: true });
        writeFileSync(cache, Buffer.from(await response.arrayBuffer()));
      }
      mkdirSync(join(dirname(path), 'img'), { recursive: true });
      cpSync(cache, join(dirname(path), 'img', local.file));
    }
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// Other pages

function migrateMentors() {
  const root = join(OLD as string, 'content/mentoren');
  const target = join(CONTENT, 'mentoren');
  rmSync(target, { recursive: true, force: true });
  for (const file of walk(root).filter((f) => f !== '_index.md')) {
    const { matter: m, body } = readPage(join(root, file), `mentoren/${file}`);
    const picture = String(m.image);
    copyFile(join(OLD as string, 'static/img/mentoren', picture), join(target, 'fotos', picture));
    writePage(join(target, file), { title: m.title, company: m.company, image: `./fotos/${picture}` }, convertBody(body, file, root));
  }
  for (const picture of ['daniel-sklenitzka.jpg'])
    copyFile(join(OLD as string, 'static/img/mentoren', picture), join(target, 'fotos', picture)); // board member without a profile
}

function migratePages() {
  const root = join(OLD as string, 'content');
  const target = join(CONTENT, 'seiten');
  rmSync(target, { recursive: true, force: true });
  const pages = [
    'info/eltern.md',
    'info/kinder-und-jugendliche.md',
    'info/mentoren.md',
    'info/schulen.md',
    'sponsoring.md',
    'uebungsbuch-ausprobieren.md',
    'termine/playgrounds.md',
    'termine/online-coderdojo-tipps/index.md',
    'linz-codes/_index.md',
  ];
  const image = (name: unknown) => {
    if (!name) return undefined;
    copyFile(join(root, 'images', String(name)), join(target, 'bilder', String(name)));
    return name;
  };
  for (const file of pages) {
    const { matter: m, body } = readPage(join(root, file), file);
    const id = file.replace('_index.md', 'index.md');
    const up = '../'.repeat(id.split('/').length - 1) || './';
    const path = (name: unknown) => (image(name) ? `${up}bilder/${name}` : undefined);
    const folder = dirname(join(root, file));
    if (basename(id) === 'index.md') {
      for (const asset of walk(folder).filter((f) => !f.endsWith('.md'))) copyFile(join(folder, asset), join(target, dirname(id), asset));
    }
    writePage(
      join(target, id),
      {
        title: m.title,
        description: m.description,
        weight: m.weight,
        img: path(m.img),
        imgposition: m.imgposition,
        heroImage: path(m.heroImage),
        heroPosition: m.heroImagePosition,
        heroDescription: m.heroDescription,
        ogImage: m.ogImage,
        aliases: aliases(m),
      },
      convertBody(body, file, folder),
    );
  }
  for (const name of ['mentoren.jpg', 'uni-linz.jpg', 'roboter.jpg', 'ars-electronica-festival.jpg']) image(name);
}

// ---------------------------------------------------------------------------------------------------------------------
// Files with a fixed address

function migrateStatic() {
  for (const dir of ['img', 'images', 'linz-codes', 'uebungsanleitungen']) rmSync(join('public', dir), { recursive: true, force: true });
  const root = join(OLD as string, 'static');
  for (const file of walk(root)) {
    if (REMOVED.some(([pattern]) => pattern.test(file))) continue;
    copyFile(join(root, file), join('public', file));
    count('Dateien mit fester Adresse');
  }
  const images = join(OLD as string, 'content/images');
  for (const file of walk(images).filter((f) => !f.endsWith('.md'))) copyFile(join(images, file), join('public/images', file));
}

/** Workers refuses files above 25 MiB. This is the only one; the smaller version keeps all 31 pages. */
function shrinkPdf() {
  const path = join(CONTENT, 'uebungen/loeten-und-elektronik/raspberry-pi/lab-Heft_Stationenlernen.pdf');
  if (!existsSync(path) || statSync(path).size < 24 * 1024 * 1024) return;
  const cache = 'scripts/fremde-bilder/lab-Heft_Stationenlernen.pdf';
  if (!existsSync(cache))
    execFileSync('gs', [
      '-q',
      '-dNOPAUSE',
      '-dBATCH',
      '-dSAFER',
      '-sDEVICE=pdfwrite',
      '-dPDFSETTINGS=/printer',
      `-sOutputFile=${cache}`,
      path,
    ]);
  cpSync(cache, path);
}

function writeLegacyUrls() {
  const list = execFileSync('git', ['-C', OLD as string, 'ls-tree', '-r', '-z', '--name-only', 'origin/master'], { maxBuffer: 1e8 })
    .toString()
    .split('\0')
    .filter(Boolean)
    .sort();
  mkdirSync('test/urls', { recursive: true });
  const removed = list.flatMap((path) => {
    const reason = REMOVED.find(([pattern]) => pattern.test(path))?.[1];
    return reason ? [`${path}\t${reason}`] : [];
  });
  writeFileSync('test/urls/legacy.txt', `${list.join('\n')}\n`);
  writeFileSync('test/urls/legacy-removed.txt', `${removed.join('\n')}\n`);
  count('alte Adressen', list.length);
  count('davon entfernt', removed.length);
}

/** Rainer's photos from 2025 and 2026 replace older pictures. scripts/add-photos.ts prepares them. */
function useNewPhotos() {
  const change = (page: string, photo: string, folder: string, replacements: [RegExp, string][]) => {
    cpSync(join('src/assets/fotos', photo), join(CONTENT, folder, photo));
    let text = readFileSync(join(CONTENT, page), 'utf8');
    for (const [from, to] of replacements) {
      if (!from.test(text)) warnings.push(`${page}: ${from} passt nicht mehr`);
      text = text.replace(from, to);
    }
    writeFileSync(join(CONTENT, page), text);
  };
  change('uebungen/loeten-und-elektronik/index.md', 'geloetetes-polizeiauto.jpg', 'uebungen/loeten-und-elektronik', [
    [/^img: .*$/m, 'img: ./geloetetes-polizeiauto.jpg\nimgposition: 50% 55%'],
  ]);
  change('seiten/info/mentoren.md', 'mentor-mit-kindern.jpg', 'seiten/bilder', [
    [/^imgposition: .*$/m, 'imgposition: 50% 10%'],
    [/^heroImage: .*$/m, 'heroImage: ../bilder/mentor-mit-kindern.jpg'],
    [/^heroPosition: .*$/m, 'heroPosition: 50% 50%'],
  ]);
  change('seiten/info/kinder-und-jugendliche.md', 'am-loettisch.jpg', 'seiten/bilder', [
    [/^heroImage: .*$/m, 'heroImage: ../bilder/am-loettisch.jpg'],
    [/^heroPosition: .*$/m, 'heroPosition: 50% 30%'],
    [/^heroDescription: .*$/m, 'heroDescription: Gemeinsam löten und basteln'],
  ]);
  change('seiten/info/kinder-und-jugendliche.md', 'zu-zweit-am-laptop.jpg', 'seiten/bilder', [
    [/^img: .*$/m, 'img: ../bilder/zu-zweit-am-laptop.jpg'],
    [/^imgposition: .*$/m, 'imgposition: 50% 30%'],
  ]);
}

migrateTutorials();
await fetchRemoteImages();
migrateMentors();
migratePages();
migrateStatic();
useNewPhotos();
shrinkPdf();
writeLegacyUrls();
console.table(Object.fromEntries(stats));
for (const w of warnings) console.warn('Achtung:', w);
console.log(`Fertig: ${relative(process.cwd(), CONTENT)}`);
