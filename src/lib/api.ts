import type { APIContext, APIRoute } from 'astro';
import type { z } from 'zod';
import { currentPerson } from './auth';
import { isOwnOrigin } from './config';
import { ApiError, logError } from './errors';
import type { Person } from './schema';
import { fieldErrors } from './validation';

interface Call<T> {
  input: T;
  person: Person;
  params: Record<string, string>;
}

export function errorResponse(error: unknown): Response {
  if (error instanceof ApiError) return error.toResponse();
  logError('API', error);
  return new ApiError('server_error', 'Das hat leider nicht geklappt. Bitte versuche es noch einmal.').toResponse();
}

/**
 * An endpoint of the mentor area. Every one of them goes through this function, so none can forget the checks:
 * own origin, JSON only, signed in and active, role, valid input.
 */
export function endpoint<S extends z.ZodType | undefined>(
  options: { role: 'mentor' | 'organizer'; schema?: S },
  handle: (call: Call<S extends z.ZodType ? z.output<S> : undefined>) => Promise<unknown>,
): APIRoute {
  return async ({ request, url, params }: APIContext) => {
    try {
      if (!isOwnOrigin(request, url)) throw new ApiError('forbidden', 'Diese Anfrage kommt nicht von unserer Website.');
      const person = await currentPerson(request.headers);
      if (!person) throw new ApiError('not_signed_in', 'Du bist nicht mehr angemeldet. Lade die Seite neu und melde dich an.');
      if (options.role === 'organizer' && person.role !== 'organizer')
        throw new ApiError('forbidden', 'Dafür brauchst du die Rolle „Organisation“.');
      let input: unknown;
      if (options.schema) {
        // A form on another website cannot send this content type.
        if (request.headers.get('content-type')?.split(';')[0]?.trim() !== 'application/json')
          throw new ApiError('invalid', 'Es wird JSON erwartet.');
        const body: unknown = await request.json().catch(() => undefined);
        const parsed = options.schema.safeParse(body);
        if (!parsed.success)
          throw new ApiError('invalid', 'Bitte sieh dir die markierten Felder noch einmal an.', fieldErrors(parsed.error));
        input = parsed.data;
      }
      const result = await handle({
        input: input as Call<S extends z.ZodType ? z.output<S> : undefined>['input'],
        person,
        params: params as Record<string, string>,
      });
      return Response.json(result ?? { ok: true });
    } catch (error) {
      return errorResponse(error);
    }
  };
}
