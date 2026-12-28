// Works for the hub grid: works.json plus the products that already live in the
// content collection.

import { getCollection } from 'astro:content';
import type { Locale } from '@ttsui/i18n';
import worksRaw from '../data/works.json' with { type: 'json' };
import type { Work } from './sortWorks.ts';

export async function getWorks(locale: Locale): Promise<Work[]> {
  const products = await getCollection('products');
  return [
    ...(worksRaw as Work[]),
    ...products.map(({ id, data }) => ({
      slug: id,
      status: data.status,
      category: data.category,
      tags: data.tags,
      thumb: data.thumb,
      demoUrl: data.appUrl,
      repoUrl: data.repoUrl,
      lpUrl: `/${locale}/works/${id}/`,
      featured: data.featured,
      addedAt: data.addedAt,
      title: data[locale].name,
      desc: data[locale].cardDesc,
      openUrl: data.appUrl,
    })),
  ];
}
