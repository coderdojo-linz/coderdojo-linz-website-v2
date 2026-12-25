import type { CollectionEntry } from 'astro:content';
import { getEntry, render } from 'astro:content';

/** A page from src/content/seiten with its rendered text and heading. */
export async function loadPage(id: string) {
  const entry = await getEntry('seiten', id);
  if (!entry) throw new Error(`Die Seite src/content/seiten/${id} fehlt.`);
  return loadEntry(entry);
}

export async function loadEntry(entry: CollectionEntry<'seiten'>) {
  const { Content, headings, remarkPluginFrontmatter } = await render(entry);
  return { entry, Content, headings, heading: (remarkPluginFrontmatter as { ueberschrift?: string }).ueberschrift ?? entry.data.title };
}
