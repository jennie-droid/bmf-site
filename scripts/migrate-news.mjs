#!/usr/bin/env node
/**
 * Migrate news articles from bemyfriends.com to CMS content collections.
 *
 * Flow:
 *   1. Fetch RSS feed → list of 190 English article URLs
 *   2. For each: fetch EN + KO versions, parse __NEXT_DATA__
 *   3. Download thumbnail image to /public/uploads/news/
 *   4. Convert HTML body to Markdown
 *   5. Write .md files to src/content/news/ (KO) and src/content/news-en/ (EN)
 *
 * Usage:
 *   node scripts/migrate-news.mjs                 # full run
 *   node scripts/migrate-news.mjs --limit 5       # first 5 articles only
 *   node scripts/migrate-news.mjs --dry-run       # no file writes, just report
 */

import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';
import pLimit from 'p-limit';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');

const CDN_BASES = ['https://bmf-web-cdn.astage.in', 'https://bmf-web-cdn.static.astage.in'];
const RSS_URL = 'https://bemyfriends.com/rss.xml';
const ARTICLE_BASE = 'https://bemyfriends.com/article';

const args = new Set(process.argv.slice(2));
const LIMIT = (() => {
  const idx = process.argv.indexOf('--limit');
  return idx > -1 ? Number(process.argv[idx + 1]) : Infinity;
})();
const DRY_RUN = args.has('--dry-run');

// Category mapping — maps N-codes to our news schema categories
const CATEGORY_MAP = {
  N1: 'product',
  N2: 'partnership',
  N3: 'global',
  N4: 'investment',
  N5: 'ma',
  N6: 'press',
  N7: 'etc',
  N8: 'product',
};

// Fallback keyword → category (if N-code unclear)
const KEYWORD_CATEGORY = [
  [/ma|acquisition|merger|dreamus/i, 'ma'],
  [/invest|series|round|funding/i, 'investment'],
  [/press|conference|interview/i, 'press'],
  [/partnership|mou|collab|signs/i, 'partnership'],
  [/global|japan|us|tokyo|los angeles|launch.*global/i, 'global'],
  [/b\.stage|bbd|bstage|ai|platform/i, 'product'],
];

// --- Utilities ---------------------------------------------------------------

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
td.addRule('strip-styles', {
  filter: (node) => node.nodeName === 'SPAN' || node.nodeName === 'DIV',
  replacement: (content) => content,
});

async function fetchText(url, opts = {}) {
  const { lang = 'en', ...rest } = opts;
  const res = await fetch(url, {
    headers: {
      'user-agent': 'Mozilla/5.0 bmf-migration/1.0',
      'accept': 'text/html,*/*',
      'accept-language': lang === 'ko' ? 'ko-KR,ko;q=0.9' : 'en-US,en;q=0.9',
    },
    ...rest,
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

async function fetchBinary(url) {
  const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 bmf-migration/1.0' } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return new Uint8Array(await res.arrayBuffer());
}

function extractNextData(html) {
  const m = html.match(/__NEXT_DATA__"[^>]*>(\{.*?\})<\/script>/s);
  if (!m) throw new Error('NEXT_DATA not found');
  return JSON.parse(m[1]);
}

function parseRss(xml) {
  const items = [];
  const re = /<item>\s*<title>([^<]+)<\/title>\s*<link>([^<]+)<\/link>\s*<guid>[^<]+<\/guid>\s*<pubDate>([^<]+)<\/pubDate>\s*<\/item>/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    const [, title, link, pubDate] = m;
    // Fix typo in feed (bemyfriens → bemyfriends)
    const link2 = link.replace('bemyfriens.com', 'bemyfriends.com');
    const slug = link2.split('/article/')[1]?.replace(/\/$/, '');
    if (slug) items.push({ title, link: link2, pubDate, slug });
  }
  return items;
}

function mapCategory(code, title = '') {
  if (CATEGORY_MAP[code]) return CATEGORY_MAP[code];
  for (const [re, cat] of KEYWORD_CATEGORY) {
    if (re.test(title)) return cat;
  }
  return 'etc';
}

function sanitizeSlug(slug) {
  return slug
    .replace(/-en$/, '')
    .replace(/-ko$/, '')
    .replace(/[^a-z0-9-]/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
}

function toMarkdown(html) {
  if (!html) return '';
  const md = td.turndown(String(html));
  // Clean up excess whitespace
  return md.replace(/\n{3,}/g, '\n\n').trim();
}

async function ensureDir(path) {
  await mkdir(path, { recursive: true });
}

async function exists(path) {
  try {
    await access(path);
    return true;
  } catch {
    return false;
  }
}

async function downloadImage(key, slug) {
  if (!key) return null;
  // key looks like "/20260416/abc123" — need to try CDN bases + add extension
  const ext = 'jpg'; // CDN images are JPEG
  for (const base of CDN_BASES) {
    const url = `${base}${key}`;
    try {
      const bytes = await fetchBinary(url);
      const relPath = `/uploads/news/${slug}.${ext}`;
      const absPath = join(ROOT, 'public', relPath);
      if (!DRY_RUN) {
        await ensureDir(dirname(absPath));
        await writeFile(absPath, bytes);
      }
      return relPath;
    } catch (e) {
      continue;
    }
  }
  return null;
}

function frontmatter(obj) {
  const lines = ['---'];
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined) continue;
    if (typeof v === 'string') {
      const escaped = v.replace(/"/g, '\\"');
      lines.push(`${k}: "${escaped}"`);
    } else if (v instanceof Date) {
      lines.push(`${k}: ${v.toISOString()}`);
    } else if (typeof v === 'boolean' || typeof v === 'number') {
      lines.push(`${k}: ${v}`);
    } else {
      lines.push(`${k}: ${JSON.stringify(v)}`);
    }
  }
  lines.push('---');
  return lines.join('\n');
}

// --- Main migration ---------------------------------------------------------

async function migrateOne(rssItem) {
  const { slug: rawSlug, pubDate } = rssItem;
  // RSS may return either -ko or -en depending on Accept-Language — normalize both forms
  const baseSlug = sanitizeSlug(rawSlug);
  const enSlug = rawSlug.endsWith('-en') ? rawSlug : rawSlug.replace(/-ko$/, '-en');
  const koSlug = rawSlug.endsWith('-ko') ? rawSlug : rawSlug.replace(/-en$/, '-ko');
  const datedSlug = `${pubDate.slice(0, 10).replace(/[^0-9]/g, '')}-${baseSlug}`.slice(0, 100);

  // Fetch EN article with Accept-Language: en
  let enData, koData = null;
  try {
    const html = await fetchText(`${ARTICLE_BASE}/${enSlug}/`, { lang: 'en' });
    const nd = extractNextData(html);
    enData = nd.props.pageProps;
  } catch (e) {
    return { slug: enSlug, ok: false, reason: `EN fetch failed: ${e.message}` };
  }

  // Fetch KO version with Accept-Language: ko
  try {
    const html = await fetchText(`${ARTICLE_BASE}/${koSlug}/`, { lang: 'ko' });
    const nd = extractNextData(html);
    koData = nd.props.pageProps;
  } catch (e) {
    // Korean version may not exist for some articles
    koData = null;
  }

  const article = enData.article || {};
  const title = article.TITLE || enData.title || enSlug;
  const date = new Date(article.PUBLISHED_DATE || pubDate);
  const category = mapCategory(article.CATEGORY, title);

  // Image: prefer OG_IMG_THUMB_KEY, fallback to PC_THUMB_KEY
  const imgKey = article.OG_IMG_THUMB_KEY || article.PC_THUMB_KEY;
  let imagePath = null;
  if (imgKey) {
    imagePath = await downloadImage(imgKey, datedSlug);
  }

  // Extract body HTML from CONTENTS (array of {CONTENTS: html, BG_COLOR})
  const contentsArr = Array.isArray(article.CONTENTS) ? article.CONTENTS : [];
  const bodyHtmlEn = contentsArr.map((c) => c.CONTENTS || '').join('\n\n');
  const bodyHtmlKo = koData?.article?.CONTENTS
    ? (Array.isArray(koData.article.CONTENTS)
        ? koData.article.CONTENTS.map((c) => c.CONTENTS || '').join('\n\n')
        : String(koData.article.CONTENTS))
    : '';

  const bodyMdEn = toMarkdown(bodyHtmlEn);
  const bodyMdKo = toMarkdown(bodyHtmlKo);

  // Excerpt: use META_DESCRIPTION
  const excerptEn = (article.META_DESCRIPTION || article.DESCRIPTION_OG || article.TITLE_OG || title).slice(0, 300);
  const excerptKo = koData?.article?.META_DESCRIPTION
    || koData?.article?.DESCRIPTION_OG
    || koData?.article?.TITLE_OG
    || koData?.article?.TITLE
    || excerptEn;

  const koTitle = koData?.article?.TITLE || title;

  // Write KO file (primary locale in src/content/news/)
  const koFrontmatter = frontmatter({
    title: koTitle,
    date,
    category,
    excerpt: String(excerptKo).slice(0, 300),
    image: imagePath,
    featured: false,
    sourceUrl: `${ARTICLE_BASE}/${koSlug}/`,
    originalId: article.ID,
  });
  const koContent = `${koFrontmatter}\n\n${bodyMdKo || bodyMdEn}\n`;
  const koFile = join(ROOT, 'src/content/news', `${datedSlug}.md`);
  if (!DRY_RUN) {
    await ensureDir(dirname(koFile));
    await writeFile(koFile, koContent);
  }

  // Write EN file (secondary locale in src/content/news-en/)
  const enFrontmatter = frontmatter({
    title,
    date,
    category,
    excerpt: excerptEn,
    image: imagePath,
    featured: false,
    sourceUrl: `${ARTICLE_BASE}/${enSlug}/`,
    originalId: article.ID,
  });
  const enContent = `${enFrontmatter}\n\n${bodyMdEn}\n`;
  const enFile = join(ROOT, 'src/content/news-en', `${datedSlug}.md`);
  if (!DRY_RUN) {
    await ensureDir(dirname(enFile));
    await writeFile(enFile, enContent);
  }

  return { slug: datedSlug, ok: true, koFile, enFile, imagePath, hasKo: !!koData };
}

// --- Entry ------------------------------------------------------------------

async function main() {
  console.log(DRY_RUN ? '[DRY RUN]' : '[LIVE RUN]');
  console.log('Fetching RSS feed…');
  const xml = await fetchText(RSS_URL);
  const items = parseRss(xml);
  console.log(`Found ${items.length} articles in RSS`);

  const toProcess = items.slice(0, LIMIT);
  console.log(`Processing ${toProcess.length} articles…\n`);

  const limit = pLimit(4);
  let done = 0, ok = 0, failed = 0, withKo = 0;
  const failures = [];

  const results = await Promise.all(
    toProcess.map((item) =>
      limit(async () => {
        try {
          const r = await migrateOne(item);
          done++;
          if (r.ok) {
            ok++;
            if (r.hasKo) withKo++;
            process.stdout.write(`  [${done}/${toProcess.length}] ✓ ${r.slug}${r.hasKo ? ' (ko+en)' : ' (en only)'}\n`);
          } else {
            failed++;
            failures.push({ slug: item.slug, reason: r.reason });
            process.stdout.write(`  [${done}/${toProcess.length}] ✗ ${item.slug}: ${r.reason}\n`);
          }
          return r;
        } catch (e) {
          failed++;
          failures.push({ slug: item.slug, reason: e.message });
          process.stdout.write(`  [${++done}/${toProcess.length}] ✗ ${item.slug}: ${e.message}\n`);
          return { slug: item.slug, ok: false, reason: e.message };
        }
      })
    )
  );

  console.log('\n=== Summary ===');
  console.log(`  Total processed: ${done}`);
  console.log(`  Success: ${ok}`);
  console.log(`  With Korean version: ${withKo}`);
  console.log(`  Failed: ${failed}`);
  if (failures.length) {
    console.log('\n  Failures:');
    failures.slice(0, 10).forEach((f) => console.log(`    - ${f.slug}: ${f.reason}`));
  }
}

main().catch((e) => {
  console.error('Migration failed:', e);
  process.exit(1);
});
