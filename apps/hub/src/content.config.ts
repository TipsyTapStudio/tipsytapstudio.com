// One file per product under src/content/products/. The file name is the slug
// used in /{locale}/works/<slug>/ and /tools/<slug>/.

import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { CATEGORY_ORDER } from './lib/sortWorks.ts';

const text = z.object({
  name: z.string(),
  cardDesc: z.string(),
  tagline: z.string(),
  metaTitle: z.string(),
  metaDescription: z.string(),
  intro: z.string(),
  features: z.array(z.string()),
  environment: z.array(z.string()),
  usage: z.array(z.string()),
});

const products = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/products' }),
  schema: z.object({
    status: z.enum(['live', 'beta', 'tinkering', 'sketch']),
    category: z.enum(CATEGORY_ORDER),
    tags: z.array(z.string()),
    featured: z.boolean(),
    addedAt: z.string(),
    thumb: z.string(),
    appUrl: z.string(),
    repoUrl: z.url().nullable(),
    screenshots: z.array(z.object({ src: z.string(), ja: z.string(), en: z.string() })).min(1),
    ogImage: z.string(),
    updates: z.array(
      z.object({ version: z.string(), date: z.string(), ja: z.string(), en: z.string() }),
    ),
    ja: text,
    en: text,
  }),
});

export const collections = { products };
