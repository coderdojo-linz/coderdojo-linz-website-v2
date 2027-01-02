import { viennaClock } from '../src/lib/time.ts';
import { expect, test } from './fixtures';

test('nobody gets in without signing in', async ({ page }) => {
  await page.goto('/mentoren-bereich');
  await expect(page).toHaveURL(/\/anmelden$/);
  await expect(page.getByRole('heading', { name: 'Mentorenbereich' })).toBeVisible();
});

test('a mentor answers with one tap', async ({ page, signIn, db }) => {
  await signIn('demo-mia');
  await page.goto('/mentoren-bereich');
  // The next event was already answered. Its buttons are visible without scrolling.
  const rows = page.locator('main li.group');
  await expect(rows.first().getByRole('button', { name: 'Ich komme' })).toBeInViewport({ ratio: 1 });
  await expect(rows.first().getByRole('button', { name: 'Ich komme' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('link', { name: 'Bearbeiten' })).toHaveCount(0);
  const open = page.getByText(/^Bei \d+ Terminen fehlt noch deine Antwort\.$/);
  const before = Number((await open.textContent())?.match(/\d+/)?.[0]);

  const second = rows.nth(1);
  await second.getByRole('button', { name: 'Ich komme' }).click();
  await expect(second.getByRole('button', { name: '1 kommt' })).toBeVisible();
  await second.getByRole('button', { name: 'Vielleicht' }).click();
  await expect(second.getByRole('button', { name: 'Vielleicht' })).toHaveAttribute('aria-pressed', 'true');
  // Changing an answer does not count twice.
  await expect(open).toHaveText(`Bei ${before - 1} Terminen fehlt noch deine Antwort.`);
  await second.getByRole('button', { name: 'Noch niemand' }).click();
  await expect(second).toContainText('Vielleicht (1): Du');
  await second.getByRole('button', { name: 'Kommentar hinzufügen' }).click();
  await second.getByLabel('Kommentar für die Organisation').fill('Ich komme später');
  await second.getByRole('button', { name: 'Kommentar speichern' }).click();
  await expect(second.getByRole('button', { name: /Ich komme später/ })).toBeVisible();
  expect(db.prepare("SELECT status, comment FROM registrations WHERE person_id = 'demo-mia' AND event_id <> 'demo-online'").all()).toEqual([
    { status: 'maybe', comment: 'Ich komme später' },
  ]);
  await page.reload();
  await expect(second.getByRole('button', { name: 'Vielleicht' })).toHaveAttribute('aria-pressed', 'true');
});

test('every upcoming event has a calendar file, but only for people who are signed in', async ({ page, signIn, db }) => {
  await signIn('demo-mia');
  await page.goto('/mentoren-bereich');
  const links = page.getByRole('link', { name: /^Kalender/ });
  const { n } = db.prepare("SELECT count(*) AS n FROM events WHERE status = 'published'").get() as { n: number };
  await expect(links).toHaveCount(n);
  const path = (await links.first().getAttribute('href')) ?? '';
  const file = await page.request.get(path);
  expect(file.headers()['content-type']).toBe('text/calendar; charset=utf-8');
  expect(await file.text()).toContain('SUMMARY:CoderDojo Linz: Online-CoderDojo\r\n');
  expect((await page.request.get('/mentoren-bereich/kalender/demo-entwurf.ics')).status()).toBe(404);
  await page.context().clearCookies();
  const refused = await page.request.get(path, { maxRedirects: 0 });
  expect(refused.status()).toBe(302);
  expect(await refused.text()).not.toContain('VCALENDAR');
});

test('an organizer creates, publishes and cancels an event, and the public page follows', async ({ page, signIn }) => {
  await signIn('demo-olga');
  await page.goto('/mentoren-bereich');
  await page.getByRole('link', { name: '+ Termin' }).click();
  await page.getByLabel('Datum 1').fill('2099-01-09');
  // The browser may show another format, so the form repeats the date in German.
  await expect(page.getByText('Freitag, 9. Jänner 2099')).toBeVisible();
  await expect(page.getByLabel('Beginn')).toHaveValue('16:00');
  await expect(page.getByLabel('Ende', { exact: true })).toHaveValue('18:00');
  await page.getByRole('button', { name: 'Veröffentlichen' }).click();
  await expect(page.getByText('Wähle einen Ort')).toBeVisible();
  await page.getByLabel('Ort', { exact: true }).selectOption('Grand Garage');
  await page.getByLabel('Titel').fill('CoderDojo Test');
  await page.getByRole('button', { name: 'Als Entwurf speichern' }).click();
  await expect(page.getByRole('heading', { name: 'Freitag, 9. Jänner 2099' })).toBeVisible();
  const editor = page.url();

  await page.goto('/termine/');
  await expect(page.getByText('CoderDojo Test')).toHaveCount(0);
  await page.goto(editor);
  await page.getByRole('button', { name: 'Speichern und veröffentlichen' }).click();
  await expect(page.getByText('Veröffentlicht.')).toBeVisible();
  await page.goto('/termine/#09.01.2099');
  const card = page.locator('main li', { hasText: 'CoderDojo Test' });
  await expect(card).toContainText('16:00 – 18:00 Uhr');

  await page.goto(editor);
  await page.getByRole('button', { name: 'Termin absagen …' }).click();
  await page.getByLabel('Grund (öffentlich zu sehen)').fill('Alle sind krank.');
  await page.getByRole('button', { name: 'Termin absagen', exact: true }).click();
  await expect(page.getByLabel('Nachricht für den Chat')).toHaveValue(
    /Freitag, 9\. Jänner 2099 \(16:00 – 18:00, Grand Garage\).*Alle sind krank\./s,
  );
  await page.goto('/termine/');
  await expect(card).toContainText('Dieser Termin ist abgesagt: Alle sind krank.');

  await page.goto(editor);
  await page.getByRole('button', { name: 'Termin löschen …' }).click();
  await expect(page.getByText('Familien sehen auf der Website dann nicht mehr, dass der Termin abgesagt ist.')).toBeVisible();
  await page.getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(page).toHaveURL(/mentoren-bereich$/);
  await page.goto('/termine/');
  await expect(card).toHaveCount(0);
});

test('suggested times follow the place, but times typed by hand stay', async ({ page, signIn, db }) => {
  db.exec("UPDATE locations SET default_start = '15:00', default_end = '17:00' WHERE id = 'wissensturm'");
  await signIn('demo-olga');
  await page.goto('/mentoren-bereich/termine/neu');
  const times = async () => [await page.getByLabel('Beginn').inputValue(), await page.getByLabel('Ende', { exact: true }).inputValue()];
  const place = page.getByLabel('Ort', { exact: true });
  await place.selectOption('Wissensturm Linz');
  expect(await times()).toEqual(['15:00', '17:00']);
  await place.selectOption('Anderer Ort …');
  expect(await times()).toEqual(['16:00', '18:00']);
  // An online event gets its times from its workshops.
  await page.getByLabel('Findet online statt').check();
  expect(await times()).toEqual(['', '']);
  await page.getByLabel('Findet online statt').uncheck();
  expect(await times()).toEqual(['16:00', '18:00']);
  await page.getByLabel('Ende', { exact: true }).fill('19:30');
  await expect(page.getByText('19:30 Uhr')).toBeVisible();
  await place.selectOption('Wissensturm Linz');
  expect(await times()).toEqual(['16:00', '19:30']);
});

test('an event can be at a place that is not in the list', async ({ page, signIn }) => {
  await signIn('demo-olga');
  await page.goto('/mentoren-bereich/termine/neu');
  // The earliest date, so that the public pages show it as the next event.
  await page.getByLabel('Datum 1').fill(viennaClock().date);
  await page.getByLabel('Beginn').fill('');
  await page.getByLabel('Ende', { exact: true }).fill('');
  const place = page.getByLabel('Ort', { exact: true });
  await place.selectOption('Anderer Ort …');
  await page.getByRole('button', { name: 'Veröffentlichen' }).click();
  await expect(page.getByText('Schreib den Ort hierher')).toBeVisible();
  await page.getByLabel('Name und Adresse').fill('Café Muster, Weg 2, Linz');
  // Looking at the other places does not lose the text.
  await place.selectOption('Noch offen');
  await place.selectOption('Anderer Ort …');
  await page.getByRole('button', { name: 'Veröffentlichen' }).click();
  await expect(page.getByText('Workshops (0)')).toBeVisible();
  await expect(page.getByLabel('Name und Adresse')).toHaveValue('Café Muster, Weg 2, Linz');
  const editor = page.url();
  for (const path of ['/', '/termine/']) {
    await page.goto(path);
    await expect(page.locator('section', { hasText: 'Nächster Termin' }).last()).toContainText('Café Muster, Weg 2, Linz');
  }
  await page.goto(editor);
  await page.getByRole('button', { name: 'Termin absagen …' }).click();
  await page.getByLabel('Grund (öffentlich zu sehen)').fill('Zu.');
  await page.getByRole('button', { name: 'Termin absagen', exact: true }).click();
  await expect(page.getByLabel('Nachricht für den Chat')).toHaveValue(/\(Café Muster, Weg 2, Linz\)/);
});

test('a meeting of the mentors is visible only in the mentor area', async ({ page, signIn, db }) => {
  await signIn('demo-olga');
  await page.goto('/mentoren-bereich/termine/neu');
  // The earliest date, so that a mistake would put it on top of the public pages.
  await page.getByLabel('Datum 1').fill(viennaClock().date);
  // No place yet, which only meetings of the mentors may have.
  await page.getByLabel('Titel').fill('Treffen Test');
  await page.getByLabel('Nur für Mentorinnen und Mentoren').check();
  await expect(page.getByLabel('Öffentlicher Hinweis')).toHaveCount(0);
  await page.getByRole('button', { name: 'Veröffentlichen' }).click();
  await expect(page.getByText('Workshops (0)')).toBeVisible();
  await expect(page.getByLabel('Nur für Mentorinnen und Mentoren')).toBeChecked();
  const id = page.url().split('/').at(-1);

  await signIn('demo-mia');
  await page.goto('/mentoren-bereich');
  const row = page.locator('main li.group', { hasText: 'Treffen Test' });
  await expect(row).toContainText('Nur fürs Team');
  await expect(row).toContainText('Ort noch offen');
  expect((await page.request.get(`/mentoren-bereich/kalender/${id}.ics`)).status()).toBe(200);

  await page.goto('/termine/');
  await expect(page.getByText('Nächster Termin')).toBeVisible();
  await expect(page.getByText('Treffen Test')).toHaveCount(0);
  await page.goto('/');
  await expect(page.getByText('Nächster Termin')).toBeVisible();
  await expect(page.getByText('Treffen Test')).toHaveCount(0);
  expect((await page.request.get(`/termine/kalender/${id}.ics`, { maxRedirects: 0 })).status()).toBe(302);
  expect(db.prepare('SELECT mentors_only FROM events WHERE id = ?').get(id ?? '')).toEqual({ mentors_only: 1 });
});

test('an organizer adds a workshop and copies the event', async ({ page, signIn, db }) => {
  await signIn('demo-olga');
  await page.goto('/mentoren-bereich/termine/demo-online');
  await page.getByRole('button', { name: '+ Workshop hinzufügen' }).click();
  const form = page.locator('form', { has: page.getByRole('button', { name: 'Workshop hinzufügen', exact: true }) });
  await form.getByLabel('Titel').fill('Löten & Elektronik');
  await expect(form.getByLabel('Kürzel für Links')).toHaveValue('Loeten-Elektronik');
  await form.getByLabel('Person hinzufügen').selectOption('Max Mentor');
  await form.getByRole('button', { name: 'Workshop hinzufügen' }).click();
  await expect(page.locator('summary', { hasText: 'Löten & Elektronik' })).toContainText('Link fehlt');

  await page.getByText('Termin kopieren').first().click();
  await expect(page.getByText('Prüfe danach, ob sie für das neue Datum noch stimmen')).toBeVisible();
  await page.getByLabel('Datum 1').fill('2099-01-02');
  await page.getByRole('button', { name: '+ Weiteres Datum' }).click();
  await expect(page.getByLabel('Datum 2', { exact: true })).toHaveValue('2099-01-16');
  await page.getByRole('button', { name: 'Termin kopieren' }).click();
  await expect(page).toHaveURL(/mentoren-bereich$/);
  expect(db.prepare("SELECT count(*) AS n FROM workshops JOIN events ON events.id = event_id WHERE event_date > '2099'").get()).toEqual({
    n: 6,
  });
});

test('an organizer invites somebody, who sees the invitation page', async ({ page, signIn, browser }) => {
  await signIn('demo-olga');
  await page.goto('/mentoren-bereich/team');
  await page.getByText('Nora Neu').click();
  await page.getByRole('button', { name: 'Einladungslink erstellen' }).click();
  const link = await page.getByLabel('Einladungslink').inputValue();
  expect(link).toMatch(/\/einladung#[\w-]{43}$/);
  const guest = await browser.newPage();
  await guest.goto(new URL(new URL(link).pathname + new URL(link).hash, page.url()).href);
  await expect(guest.getByText('Wähle das Konto')).toBeVisible();
  // The secret is gone from the address bar.
  expect(guest.url()).toMatch(/\/einladung$/);
  await guest.close();
});

test('signing out ends the session', async ({ page, signIn, db }) => {
  await signIn('demo-mia');
  await page.goto('/mentoren-bereich');
  await page.getByRole('button', { name: 'Angemeldet als Mia Mentorin' }).click();
  await page.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page).toHaveURL(/\/anmelden$/);
  expect(db.prepare('SELECT count(*) AS n FROM session').get()).toEqual({ n: 0 });
});
