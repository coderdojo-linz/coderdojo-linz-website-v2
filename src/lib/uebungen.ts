import type { CollectionEntry } from 'astro:content';
import { getCollection } from 'astro:content';

export type Uebung = CollectionEntry<'uebungen'>;

const all = await getCollection('uebungen');
const byId = new Map(all.map((entry) => [entry.id, entry]));
const ROOT = 'start';

const parentId = (id: string) => (id === ROOT ? undefined : id.includes('/') ? id.slice(0, id.lastIndexOf('/')) : ROOT);

const compare = (a: Uebung, b: Uebung) =>
  (a.data.level ?? -1) - (b.data.level ?? -1) || a.data.weight - b.data.weight || a.data.title.localeCompare(b.data.title, 'de');

const childMap = Map.groupBy(all.toSorted(compare), (entry) => parentId(entry.id));

export const children = (entry: Uebung): Uebung[] => childMap.get(entry.id) ?? [];
export const isList = (entry: Uebung) => children(entry).length > 0;
export const address = (id: string) => (id === ROOT ? '/uebungsanleitungen/' : `/uebungsanleitungen/${id}/`);

/** Where a card leads: to the page, to its only child, or to the PDF or link it stands for. */
export function cardTarget(entry: Uebung): { href: string; file?: string | undefined; external: boolean } {
  const { file } = entry.data;
  if (file?.startsWith('http')) return { href: file, external: true };
  if (file) return { href: encodeURI(address(entry.id) + file), file, external: true };
  const [only, ...others] = children(entry);
  return only && others.length === 0 ? cardTarget(only) : { href: address(entry.id), external: false };
}

export function breadcrumb(entry: Uebung) {
  const items: { href: string; label: string }[] = [];
  for (let id = parentId(entry.id); id; id = parentId(id)) {
    const parent = byId.get(id);
    if (parent) items.unshift({ href: address(id), label: parent.data.title });
  }
  return items;
}

/** The tutorials before and after this one in the order of the list. PDF and link cards are left out. */
export function neighbours(entry: Uebung) {
  const parent = byId.get(parentId(entry.id) ?? '');
  const pages = parent ? children(parent).filter((e) => !e.data.file && !isList(e)) : [];
  const i = pages.findIndex((e) => e.id === entry.id);
  return { parent, previous: pages[i - 1], next: pages[i + 1] };
}

/** Scratch, Python, Löten: what the two main topics contain. Each has its own llms.txt. */
export const topics = all.filter((entry) => entry.id.split('/').length === 2 && isList(entry));

/** Pages that get their own address. Cards for a PDF or a link do not. */
export const pages = all.filter((entry) => !entry.data.file);

const AGES = [5, 8, 11, 14];
/** Lists of topics show the age, lists of tutorials the level. */
export function badge(entry: Uebung, asAge: boolean): { text: string; level: number } | undefined {
  const { level, age } = entry.data;
  if (level === undefined || level > 3) return undefined;
  return { level, text: asAge ? `ab ${(level > 1 ? age : undefined) ?? AGES[level]}` : `Level ${level}` };
}

export const isScratch = (entry: Uebung) => entry.id.startsWith('programmieren/scratch/');
