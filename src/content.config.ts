import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const text = (field: string) => z.string({ error: `"${field}" muss ein Text sein.` });
const aliases = z.array(z.string().startsWith('/', { error: 'Jede alte Adresse in "aliases" beginnt mit /.' })).default([]);
/** The folder is the address. */
const generateId = ({ entry }: { entry: string }) => entry.replace(/(^|\/)index\.md$/, '').replace(/\.md$/, '') || 'start';

const uebungen = defineCollection({
  loader: glob({ base: './src/content/uebungen', pattern: '**/index.md', generateId }),
  schema: ({ image }) =>
    z.strictObject({
      title: text('title').min(1, { error: '"title" fehlt.' }),
      description: text('description').optional(),
      abstract: text('abstract').optional(),
      level: z.number().int().min(0).max(10).optional(),
      age: z.number().int().optional(),
      weight: z.number().default(999),
      img: image().optional(),
      imgcover: z.boolean().optional(),
      imgposition: z.string().optional(),
      categories: z.array(z.string()).default([]),
      file: z.string().optional(),
      aliases,
      sprites: z.number().optional(),
      scripts: z.number().optional(),
      data: z.number().optional(),
      players: z.union([z.number(), z.string()]).optional(),
      supplementaryMaterial: z.boolean().optional(),
      lang: z.enum(['de', 'en']).default('de'),
    }),
});

const mentoren = defineCollection({
  loader: glob({ base: './src/content/mentoren', pattern: '*.md', generateId }),
  schema: ({ image }) => z.strictObject({ title: text('title'), company: z.string().optional(), image: image() }),
});

const seiten = defineCollection({
  loader: glob({ base: './src/content/seiten', pattern: '**/*.md', generateId }),
  schema: ({ image }) =>
    z.strictObject({
      title: text('title'),
      description: z.string().optional(),
      weight: z.number().default(999),
      img: image().optional(),
      imgposition: z.string().optional(),
      heroImage: image().optional(),
      heroPosition: z.string().optional(),
      heroDescription: z.string().optional(),
      ogImage: z.string().optional(),
      aliases,
    }),
});

export const collections = { uebungen, mentoren, seiten };
