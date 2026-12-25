import type { FieldErrors } from '../lib/errors';

export class RequestError extends Error {
  readonly fields: FieldErrors;
  constructor(message: string, fields: FieldErrors = {}) {
    super(message);
    this.fields = fields;
  }
}

/** Sends JSON to our own endpoints. Every problem arrives as a RequestError with a German message. */
export async function send<T = unknown>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string, body: object = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  } catch {
    throw new RequestError('Keine Verbindung. Deine Eingaben sind noch da, versuche es gleich noch einmal.');
  }
  const result = (await response.json().catch(() => ({}))) as T & { error?: { message: string; fields?: FieldErrors } };
  if (!response.ok)
    throw new RequestError(result.error?.message ?? 'Das hat leider nicht geklappt. Bitte versuche es noch einmal.', result.error?.fields);
  return result;
}
