import { getCollection, getEntry } from 'astro:content';
import type { APIRoute } from 'astro';
import { siteFile } from '../lib/llms';

export const GET: APIRoute = async () => {
  const root = await getEntry('uebungen', 'start');
  if (!root) throw new Error('Die Übersicht der Übungen fehlt.');
  return new Response(siteFile(root, await getCollection('seiten')));
};
