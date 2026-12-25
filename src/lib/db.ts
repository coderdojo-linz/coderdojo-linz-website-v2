import { drizzle } from 'drizzle-orm/d1';
import { env } from './config';
import * as schema from './schema';

export const db = drizzle(env.DB, { schema });
export { schema };

export const newId = () => crypto.randomUUID();
export const nowIso = () => new Date().toISOString();
