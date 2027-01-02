import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { expect, it } from 'vitest';

const read = (file: string) => readFileSync(file, 'utf8');
const documents = ['AGENTS.md', 'README.md', ...globSync('docs/*.md')];

it('AGENTS.md lists every document and stays brief', () => {
  const agents = read('AGENTS.md');
  for (const file of globSync('docs/*.md')) expect(agents, `${file} is missing in AGENTS.md`).toContain(`(${file})`);
  expect(agents.split('\n').length, 'Move something to docs, see "Where knowledge belongs"').toBeLessThanOrEqual(100);
});

it('documents name only files and scripts that exist', () => {
  const { scripts } = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
  const problems = documents.flatMap((file) => {
    const text = read(file).replace(/^```[\s\S]*?^```/gm, (code) => (code.includes('npm') ? code : '')); // no examples for authors
    const links = [...text.matchAll(/\]\((?!https?:|#)([^)#]+)[^)]*\)/g)].map((m) => join(dirname(file), m[1] ?? ''));
    // Paths in `code`, without patterns such as test/*.ts
    const paths = [...text.matchAll(/`((?:src|docs|test|e2e|scripts|dev|integrations|public)\/[\w./[\]-]+)`/g)].map((m) => m[1] ?? '');
    const missing = [...links, ...paths].filter((path) => !existsSync(path));
    const commands = [...text.matchAll(/npm run ([\w:]+)/g)].map((m) => m[1] ?? '').filter((name) => !(name in scripts));
    return [...missing, ...commands.map((name) => `npm run ${name}`)].map((name) => `${file}: ${name}`);
  });
  expect(problems).toEqual([]);
});

it("SQLite's clock is not used, because it does not know Vienna", () => {
  const files = [...globSync('src/**/*.{ts,tsx,astro}'), ...globSync('migrations/*.sql')];
  const clock = /'now'|\bcurrent_(date|time|timestamp)\b/i;
  expect(files.filter((file) => clock.test(read(file)))).toEqual([]);
});

it('nothing depends on the time zone of the browser or the server', () => {
  // These answer in the time zone of the device. Everything here is Vienna wall time, see src/lib/time.ts.
  const local =
    /\.[gs]et(FullYear|Month|Date|Day|Hours|Minutes|Seconds)\(|\.toLocale(Date|Time)?String\(|\.to(Date|Time)String\(|getTimezoneOffset/;
  const withoutZone = /DateTimeFormat\((?![^)]*timeZone)/;
  const files = globSync('{src,scripts}/**/*.{ts,tsx,astro}').filter((file) => local.test(read(file)) || withoutZone.test(read(file)));
  expect(files).toEqual([]);
});

it('no page uses client:*, which the security policy of the mentor area blocks', () => {
  const files = globSync('src/**/*.astro').filter((file) => /\sclient:(load|idle|visible|media|only)\b/.test(read(file)));
  expect(files, 'Use <Insel>, see docs/mentor-area.md').toEqual([]);
});

it('pages and configuration agree whether the website has been launched', () => {
  const flag = (file: string) => /const BEFORE_LAUNCH: boolean = (true|false);/.exec(read(file))?.[1];
  expect(flag('cloudflare.config.ts')).toBeDefined();
  expect(flag('cloudflare.config.ts')).toBe(flag('src/lib/site.ts'));
});
