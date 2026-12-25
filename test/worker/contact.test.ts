import { expect, it, vi } from 'vitest';
import { env } from '../../src/lib/config';
import { count, errorOf, PUBLIC, request } from './helpers';

const MESSAGE = { email: 'eltern@example.org', nachricht: 'Hallo!', thema: 'Mentoren', website: '' };
const send = (fields: Partial<typeof MESSAGE> = {}, headers: Record<string, string> = { accept: 'application/json' }, ip = '192.0.2.7') =>
  request('POST', '/api/contact', {
    host: PUBLIC,
    body: new URLSearchParams({ ...MESSAGE, ...fields }),
    headers: { 'content-type': 'application/x-www-form-urlencoded', 'cf-connecting-ip': ip, ...headers },
  });
const mail = () => vi.spyOn(env.CONTACT_MAIL, 'send').mockResolvedValue({ messageId: '1' } as never);

it('sends the message to the club, with the visitor as reply address', async () => {
  const sent = mail();
  expect((await send()).status).toBe(200);
  expect(sent).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({ to: 'info@linz.coderdojo.net', replyTo: 'eltern@example.org', text: expect.stringContaining('Hallo!') }),
  );
});
it('works as a plain form without JavaScript', async () => {
  mail();
  const response = await send({}, {});
  expect([response.status, response.headers.get('location')]).toEqual([303, '/kontakt/gesendet/']);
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
  vi.spyOn(env.CONTACT_MAIL, 'send').mockRejectedValue(new Error('down'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  expect((await send()).status).toBe(500);
});
