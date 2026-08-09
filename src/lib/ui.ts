import { getEntry } from 'astro:content';

/** Locale-aware UI copy: returns `${page}-en` sections for EN, falling back to the KO entry. */
export async function getUI(page: string, locale?: string) {
  if (locale === 'en') {
    const en = await getEntry('ui', `${page}-en`);
    if (en) return en.data.sections;
  }
  return (await getEntry('ui', page))!.data.sections;
}

export function pageLocale(current?: string): 'ko' | 'en' {
  return current === 'en' ? 'en' : 'ko';
}
