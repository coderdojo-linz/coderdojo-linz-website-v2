import { expect, test } from './fixtures';

test('no page can be pushed sideways, and every picture loads', async ({ browser, request, baseURL }, testInfo) => {
  test.skip(testInfo.project.name !== 'phone', 'the narrowest screen is enough');
  test.setTimeout(120_000);
  const sitemap = await (await request.get('/sitemap-0.xml')).text();
  const paths = [...sitemap.matchAll(/<loc>https:\/\/[^/]+(.*?)<\/loc>/g)].map((m) => m[1] ?? '');
  expect(paths.length).toBeGreaterThan(150);

  const problems: string[] = [];
  const context = await browser.newContext({ viewport: { width: 360, height: 640 }, baseURL: baseURL ?? '' });
  const worker = async () => {
    const page = await context.newPage();
    let current = '';
    page.on(
      'request',
      (r) => /^https?:/.test(r.url()) && !r.url().startsWith(baseURL ?? '') && problems.push(`${current}: loads ${r.url()}`),
    );
    page.on('pageerror', (e) => problems.push(`${current}: ${e.message}`));
    for (let path = paths.pop(); path !== undefined; path = paths.pop()) {
      current = path;
      const response = await page.goto(path);
      if (response?.status() !== 200) problems.push(`${path}: status ${response?.status()}`);
      const found = await page.evaluate(async () => {
        const broken = await Promise.all(
          [...document.images].map(async (image) => {
            image.loading = 'eager';
            await image.decode().catch(() => undefined);
            return image.naturalWidth === 0 ? image.currentSrc || image.src : undefined;
          }),
        );
        const { scrollWidth, clientWidth } = document.documentElement;
        const wide = [...document.querySelectorAll('main *')].find((e) => e.getBoundingClientRect().right > clientWidth + 1);
        return { broken: broken.filter(Boolean), sideways: scrollWidth - clientWidth, wide: wide?.outerHTML.slice(0, 120) };
      });
      if (found.sideways > 0) problems.push(`${path}: ${found.sideways}px too wide, ${found.wide}`);
      for (const src of found.broken) problems.push(`${path}: picture does not load: ${src}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  await context.close();
  expect(problems).toEqual([]);
});
