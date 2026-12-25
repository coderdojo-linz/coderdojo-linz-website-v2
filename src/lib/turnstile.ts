import { env } from './config';
import { ApiError } from './errors';

const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Asks Cloudflare whether the token of the contact form is real. Each token can be used once, for five minutes. */
export async function checkTurnstile(token: string | undefined) {
  if (token) {
    const response = await fetch(VERIFY_URL, {
      method: 'POST',
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token }),
      signal: AbortSignal.timeout(10_000),
    });
    const result = (await response.json()) as { success: boolean; 'error-codes'?: string[] };
    if (result.success) return;
    // A wrong key is our mistake, not the visitor's. Without this it would look like spam.
    const ours = result['error-codes']?.find((code) => /secret|internal|bad-request/.test(code));
    if (ours) throw new Error(`Turnstile: ${ours}`);
  }
  throw new ApiError(
    'forbidden',
    'Wir konnten nicht prüfen, ob du ein Mensch bist. Bitte versuche es noch einmal oder schreib uns eine E-Mail.',
  );
}
