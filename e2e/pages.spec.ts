import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/** One page per type. */
const PUBLIC = {
  '/': 'Startseite',
  '/termine/': 'Termine',
  '/termine/online-coderdojo-tipps/': 'Text',
  '/info/': 'Infos',
  '/info/eltern/': 'Infoseite',
  '/mentoren/': 'Mentoren',
  '/sponsoring/': 'Sponsoring',
  '/linz-codes/': 'Linz Codes',
  '/impressum/': 'Impressum',
  '/datenschutz/': 'Datenschutz',
  '/uebungsanleitungen/': 'Übersicht',
  '/uebungsanleitungen/programmieren/scratch/': 'Übungsliste',
  '/uebungsanleitungen/programmieren/scratch/fang-mich/': 'Scratch-Übung',
  '/uebungsanleitungen/programmieren/web/': 'Übungsliste Web',
  '/gibt-es-nicht/': 'Fehlerseite',
};
const MENTOR = [
  '/mentoren-bereich',
  '/mentoren-bereich/termine/neu',
  '/mentoren-bereich/termine/demo-online',
  '/mentoren-bereich/team',
  '/mentoren-bereich/orte',
];

async function check(page: Page, foreignHosts: string[]) {
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sideways, 'page scrolls sideways').toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(
    violations.map(
      (v) =>
        `${v.id}: ${v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .join(' | ')}`,
    ),
  ).toEqual([]);
  expect(foreignHosts).toEqual([]);
}

for (const [path, name] of Object.entries(PUBLIC)) {
  test(`${name} ${path}`, async ({ page, foreignHosts }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    await check(page, foreignHosts);
    expect(errors).toEqual([]);
    expect(await page.context().cookies()).toEqual([]);
  });
}

for (const path of MENTOR) {
  test(`Mentorenbereich ${path}`, async ({ page, signIn, foreignHosts }) => {
    const problems: string[] = [];
    page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
    await signIn('demo-olga');
    const response = await page.goto(path, { waitUntil: 'networkidle' });
    expect(response?.headers()['cache-control']).toBe('private, no-store');
    expect(response?.headers()['content-security-policy']).toContain("script-src 'self'");
    for (const details of await page.locator('details').all()) await details.evaluate((d) => d.setAttribute('open', ''));
    await page.locator('main [aria-expanded=false]').evaluateAll((all) => {
      for (const e of all) (e as HTMLElement).click();
    });
    await check(page, foreignHosts);
    expect(problems, 'for example something the security policy blocks').toEqual([]);
  });
}

test('buttons and menu entries are big enough for a finger', async ({ page, signIn, isMobile }) => {
  test.skip(!isMobile);
  await signIn('demo-olga');
  for (const path of [
    '/',
    '/termine/',
    '/uebungsanleitungen/programmieren/scratch/',
    '/mentoren-bereich',
    '/mentoren-bereich/termine/demo-online',
  ]) {
    await page.goto(path, { waitUntil: 'networkidle' });
    const small = await page.evaluate(() =>
      [
        ...document.querySelectorAll<HTMLElement>(
          'button, summary, nav a, .knopf, input:not([type=checkbox], [type=hidden]), select, textarea',
        ),
      ]
        .filter((e) => e.checkVisibility() && !e.closest('[aria-hidden=true]') && e.getBoundingClientRect().height < 43.5)
        .map((e) => `${e.tagName} ${e.textContent?.trim().slice(0, 30)} ${e.getBoundingClientRect().height}`),
    );
    expect(small, path).toEqual([]);
    const zooming = await page.evaluate(
      () =>
        [...document.querySelectorAll('input, select, textarea')].filter((e) => Number.parseFloat(getComputedStyle(e).fontSize) < 16)
          .length,
    );
    expect(zooming, 'fields with small text make iPhones zoom in').toBe(0);
  }
});

test('photos fill the width without becoming a thin strip, and the buttons reach all of them', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 700 });
  for (const path of ['/sponsoring/', '/']) {
    await page.goto(path);
    const { width, height } = (await page.locator('main img').first().boundingBox()) ?? { width: 0, height: 1 };
    expect(width, path).toBeGreaterThan(1900);
    expect(width / height, `${path} cuts off heads`).toBeLessThan(3.4);
  }

  const strip = page.locator('[data-bilder]');
  const left = () => strip.evaluate((e) => Math.round(e.scrollLeft));
  const end = await strip.evaluate((e) => e.scrollWidth - e.clientWidth);
  await page.getByRole('button', { name: 'Voriges Bild' }).click();
  await expect.poll(left).toBeGreaterThanOrEqual(end - 2);
  await page.getByRole('button', { name: 'Nächstes Bild' }).click();
  await expect.poll(left).toBe(0);
});

test('the next event is on top of the first screen, with a calendar file', async ({ page, db }) => {
  db.exec("UPDATE events SET status = 'cancelled', cancel_reason = 'Zoom geht nicht.' WHERE id = 'demo-online'");
  await page.goto('/termine/');
  const next = page.getByRole('region', { name: 'Nächster Termin' });
  // Date, time and place, also on the smallest phone and below the note about the cancelled event.
  await expect(next.getByRole('link', { name: 'Peter-Behrens-Platz 6, 4020 Linz' })).toBeInViewport({ ratio: 1 });
  const link = next.getByRole('link', { name: 'In den Kalender eintragen' });
  const file = await page.request.get((await link.getAttribute('href')) ?? '');
  expect(file.headers()['content-type']).toBe('text/calendar; charset=utf-8');
  expect(await file.text()).toContain('LOCATION:Grand Garage');
  // Families who planned to come to the cancelled one must not overlook it.
  await page.locator('p', { hasText: 'Abgesagt:' }).getByRole('link').click();
  await expect(page.getByText('Dieser Termin ist abgesagt: Zoom geht nicht.')).toBeInViewport();
});

test('the home page highlights the next event and lists the following ones once', async ({ page, foreignHosts }) => {
  await page.goto('/');
  const next = page.getByRole('region', { name: 'Nächster Termin' });
  await expect(next).toContainText('Online-CoderDojo');
  // Workshops are on the page "Termine" only.
  await expect(next).not.toContainText('Scratch');
  const href = (await next.getByRole('link', { name: 'In den Kalender eintragen' }).getAttribute('href')) ?? '';
  expect((await page.request.get(href)).headers()['content-type']).toBe('text/calendar; charset=utf-8');
  const later = page.locator('main a[href^="/termine/#"]');
  await expect(later).toHaveCount(4);
  await expect(later.first()).toContainText('Grand Garage');
  await check(page, foreignHosts);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('dates, tutorials and the menu can be read', async ({ page }) => {
    await page.goto('/termine/');
    await expect(page.getByRole('heading', { name: 'Dein erstes Spiel mit Scratch' })).toBeVisible();
    await expect(page.getByText('16:00 – 18:00 Uhr').first()).toBeVisible();
    await page.goto('/uebungsanleitungen/programmieren/scratch/fang-mich/');
    await expect(page.locator('.text')).toContainText('Scratch');
    const menu = page.getByRole('button', { name: 'Menü' });
    if (await menu.isVisible()) await menu.click();
    await expect(page.getByRole('link', { name: 'Termine', exact: true }).first()).toBeVisible();
  });
  test('instead of the contact form there is a mail address', async ({ page }) => {
    await page.goto('/#contact');
    await expect(page.getByRole('button', { name: 'Nachricht senden' })).toBeHidden();
    await expect(page.locator('#contact').getByRole('link', { name: 'info@linz.coderdojo.net' })).toBeVisible();
  });
});

test('the contact form asks Cloudflare only when somebody uses it, and can send twice', async ({ page, foreignHosts }) => {
  await page.goto('/#contact', { waitUntil: 'networkidle' });
  expect(foreignHosts).toEqual([]);
  for (const text of ['Hallo!', 'Noch etwas']) {
    await page.getByLabel('E-Mail-Adresse').fill('eltern@example.org');
    await page.getByLabel('Nachricht', { exact: true }).fill(text);
    await page.getByRole('button', { name: 'Nachricht senden' }).click();
    await expect(page.locator('[data-ergebnis]')).toContainText('Danke für deine Nachricht');
    await expect(page.getByLabel('Nachricht', { exact: true })).toHaveValue('');
  }
  expect(new Set(foreignHosts.map((url) => new URL(url).host))).toEqual(new Set(['challenges.cloudflare.com']));
});
test('the contact form offers the mail address when the spam protection is blocked', async ({ page }) => {
  await page.route('https://challenges.cloudflare.com/**', (route) => route.abort());
  await page.goto('/#contact');
  await page.getByLabel('E-Mail-Adresse').fill('eltern@example.org');
  await page.getByLabel('Nachricht', { exact: true }).fill('Hallo!');
  await page.getByRole('button', { name: 'Nachricht senden' }).click();
  await expect(page.locator('[data-ergebnis]')).toContainText('Schreib uns bitte eine E-Mail');
  await expect(page.getByLabel('Nachricht', { exact: true })).toHaveValue('Hallo!');
});

test('old addresses, downloads and headers', async ({ request }) => {
  const redirect = await request.get('/termine.html', { maxRedirects: 0 });
  expect([redirect.status(), redirect.headers()['location']]).toEqual([301, '/termine/']);
  const picture = await request.get('/uebungsanleitungen/programmieren/scratch/fang-mich/endgame.png');
  expect(picture.headers()['access-control-allow-origin']).toBe('*');
  expect((await request.get('/api/me')).status()).toBe(404);
});

test('".md" after the address of an article leads to the original text', async ({ page, request }) => {
  for (const [address, source] of [
    ['/uebungsanleitungen/programmieren/scratch/fang-mich', 'uebungen/programmieren/scratch/fang-mich/index.md'],
    ['/info/eltern', 'seiten/info/eltern.md'],
  ]) {
    for (const ending of ['.md', '/.md']) {
      const response = await request.get(`${address}${ending}`);
      expect(new URL(response.url()).pathname).toBe(`${address}/index.md`);
      expect(response.headers()['content-type']).toBe('text/markdown; charset=utf-8');
      expect(await response.text()).toBe(readFileSync(`src/content/${source}`, 'utf8'));
    }
    await page.goto(`${address}/`);
    await expect(page.locator('link[type="text/markdown"]')).toHaveAttribute('href', `${address}/index.md`);
  }
});

test('llms.txt leads to the areas, and the calendar feed can be loaded', async ({ request }) => {
  const site = await request.get('/llms.txt');
  expect(site.headers()['content-type']).toBe('text/plain; charset=utf-8');
  expect(await site.text()).toContain('](/uebungsanleitungen/programmieren/scratch/llms.txt)');
  const area = await (await request.get('/uebungsanleitungen/programmieren/scratch/llms.txt')).text();
  expect(area).toContain('](/uebungsanleitungen/programmieren/scratch/fang-mich/index.md)');
  const feed = await request.get('/termine.ics');
  expect(feed.headers()['content-type']).toBe('text/calendar; charset=utf-8');
  expect(await feed.text()).toContain('LOCATION:Grand Garage');
});
