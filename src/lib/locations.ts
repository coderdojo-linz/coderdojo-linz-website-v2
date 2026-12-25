import { asc, eq, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { ApiError, isUniqueError } from './errors';
import type { LocationInput } from './validation';

const { locations } = schema;

export const listLocations = () =>
  db
    .select()
    .from(locations)
    .orderBy(sql`${locations.active} DESC`, asc(sql`${locations.name} COLLATE NOCASE`));

function explain(error: unknown): never {
  if (isUniqueError(error, 'locations.'))
    throw new ApiError('conflict', 'Einen Ort mit diesem Namen gibt es schon.', { name: 'Diesen Namen gibt es schon.' });
  throw error;
}

/** Readable ids such as "grand-garage". */
export const slug = (name: string) =>
  name
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60) || crypto.randomUUID();

export async function createLocation(input: LocationInput) {
  const id = slug(input.name);
  await db
    .insert(locations)
    .values({ id, ...input })
    .catch(explain);
  return { id };
}

/** Existing events keep their own times when the default times change. */
export async function updateLocation(id: string, input: LocationInput) {
  const changed = await db.update(locations).set(input).where(eq(locations.id, id)).returning({ id: locations.id }).catch(explain);
  if (changed.length === 0) throw new ApiError('not_found', 'Diesen Ort gibt es nicht mehr.');
}
