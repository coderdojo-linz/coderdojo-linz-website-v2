import { beforeEach, expect, it, vi } from 'vitest';
import { CONTACT_MAIL } from '../../src/lib/config';
import { count, errorOf, PUBLIC, request } from './helpers';

const MESSAGE = { email: 'eltern@example.org', nachricht: 'Hallo!', thema: 'Mentoren', website: '', 'cf-turnstile-response': 'token' };
const send = (fields: Partial<typeof MESSAGE> = {}, headers: Record<string, string> = {}, ip = '192.0.2.7') =>
  request('POST', '/api/contact', {
    host: PUBLIC,
    body: new URLSearchParams({ ...MESSAGE, ...fields }),
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'cf-connecting-ip': ip, ...headers },
  });
/** The answer of Cloudflare Turnstile. */
const turnstile = (answer: { success: boolean; 'error-codes'?: string[] }) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(answer));
const mail = () => vi.spyOn(CONTACT_MAIL as SendEmail, 'send').mockResolvedValue({ messageId: '1' } as never);

beforeEach(() => void turnstile({ success: true }));

it('sends the message to the club, with the visitor as reply address', async () => {
  const sent = mail();
  expect((await send()).status).toBe(200);
  expect(sent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ to: 'info@linz.coderdojo.net', replyTo: 'eltern@example.org', text: expect.stringContaining('Hallo!') }),
  );
});
it('asks Cloudflare about the token, and tells the form its public key only', async () => {
  mail();
  const asked = turnstile({ success: true });
  await send();
  const [url, init] = asked.mock.calls[0] ?? [];
  expect(url).toBe('https://challenges.cloudflare.com/turnstile/v0/siteverify');
  expect(Object.fromEntries(init?.body as URLSearchParams)).toEqual({ secret: 'secret-key', response: 'token' });
  expect(await (await request('GET', '/api/contact', { host: PUBLIC })).json()).toEqual({ siteKey: 'site-key' });
});
it('refuses messages without a valid token, and does not count them', async () => {
  const sent = mail();
  expect((await send({ 'cf-turnstile-response': '' })).status).toBe(403);
  turnstile({ success: false, 'error-codes': ['timeout-or-duplicate'] });
  expect((await errorOf(await send())).message).toContain('E-Mail');
  expect(sent).not.toHaveBeenCalled();
  expect(await count('rate_limit')).toBe(0);
});
it('reports a wrong secret key as our error', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  turnstile({ success: false, 'error-codes': ['invalid-input-secret'] });
  expect((await send()).status).toBe(500);
  expect(log).toHaveBeenCalledWith('API', 'Turnstile: invalid-input-secret');
});
it('explains wrong input', async () => {
  const sent = mail();
  expect((await errorOf(await send({ email: 'keine Adresse' }))).message).toContain('E-Mail-Adresse');
  expect((await send({ nachricht: ' ' })).status).toBe(400);
  expect(sent).not.toHaveBeenCalled();
});
it('swallows messages of robots', async () => {
  const sent = mail();
  expect((await send({ website: 'https://spam.example.org' })).status).toBe(200);
  expect(sent).not.toHaveBeenCalled();
});
it('allows five messages per hour and sender, and does not store the address', async () => {
  mail();
  for (let i = 0; i < 5; i++) expect((await send()).status).toBe(200);
  expect((await send()).status).toBe(429);
  expect((await send({}, undefined, '192.0.2.8')).status).toBe(200);
  expect(await count('rate_limit', "key LIKE '%192.0.2%'")).toBe(0);
});
it('refuses forms on other websites', async () => {
  expect((await send({}, { origin: 'https://evil.example.com' })).status).toBe(403);
});
it('says so when the message could not be sent', async () => {
  vi.spyOn(CONTACT_MAIL as SendEmail, 'send').mockRejectedValue(new Error('down'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  expect((await send()).status).toBe(500);
});
