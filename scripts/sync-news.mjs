#!/usr/bin/env node
/**
 * 운영 사이트(bemyfriends.com) 뉴스룸 전체를 src/content/news(KO), news-en(EN)에 맞춘다.
 *
 *   node scripts/sync-news.mjs            # 무엇이 바뀌는지만 출력
 *   node scripts/sync-news.mjs --apply    # 실제 반영
 *   node scripts/sync-news.mjs --apply --prune   # 운영 사이트에 없는 파일도 지운다
 *
 * - 목록: /api/article?hl=ko|en  (06_current_site_audit 문서에 기록된 경로)
 * - 본문: /article/{slug}/ 페이지의 __NEXT_DATA__
 * - 이미 있는 기사는 파일 이름과 썸네일을 그대로 두고 내용만 최신으로 덮어쓴다.
 * - 새 기사는 `0-{slug}.md` 로 만들고 썸네일을 내려받는다(영문 public/uploads/news, 국문 public/uploads/news/ko).
 * - 분류는 운영 사이트 분류를 그대로 쓴다(N1·N5·N7·N8·N9).
 */
import { readFile, writeFile, readdir, unlink, access, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import TurndownService from 'turndown';
import pLimit from 'p-limit';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://bemyfriends.com';
const CDN = ['https://bmf-web-cdn.static.astage.in', 'https://bmf-web-cdn.astage.in'];
const APPLY = process.argv.includes('--apply');
const PRUNE = process.argv.includes('--prune');
const DIRS = { ko: 'src/content/news', en: 'src/content/news-en' };
const CATEGORY = { N1: 'announcements', N5: 'success-stories', N7: 'bfriends', N8: 'fandom-business', N9: 'fandom-trends' };
const UA = { 'user-agent': 'Mozilla/5.0' };

const td = new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' });
td.addRule('strip-styles', { filter: (n) => n.nodeName === 'SPAN' || n.nodeName === 'DIV', replacement: (c) => c });

const base = (slug) => slug.replace(/-(ko|kr|en)$/i, '').replace(/[^a-z0-9-]/gi, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').toLowerCase();
const exists = (p) => access(p).then(() => true, () => false);

async function get(url, as = 'text', tries = 3) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { headers: UA });
      if (!res.ok) throw new Error(`${res.status}`);
      return as === 'json' ? res.json() : as === 'bytes' ? new Uint8Array(await res.arrayBuffer()) : res.text();
    } catch (e) {
      if (i >= tries - 1) throw new Error(`${e.message} ${url}`);
      await new Promise((r) => setTimeout(r, 800 * (i + 1)));
    }
  }
}

async function indexDir(dir) {
  const map = new Map(); // base slug -> { file, image }
  for (const fn of await readdir(join(ROOT, dir))) {
    if (!fn.endsWith('.md')) continue;
    const text = await readFile(join(ROOT, dir, fn), 'utf8');
    const src = text.match(/^sourceUrl:\s*"([^"]*)"/m)?.[1];
    const image = text.match(/^image:\s*"([^"]*)"/m)?.[1];
    const featured = /^featured:\s*true/m.test(text);
    if (src) map.set(base(src.replace(/\/$/, '').split('/').pop()), { file: fn, image, featured });
  }
  return map;
}

const fm = (o) => ['---', ...Object.entries(o).filter(([, v]) => v !== null && v !== undefined)
  .map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : v}`), '---'].join('\n');

async function main() {
  const index = { ko: await indexDir(DIRS.ko), en: await indexDir(DIRS.en) };
  if (APPLY) await mkdir(join(ROOT, 'public/uploads/news/ko'), { recursive: true });
  const limit = pLimit(4);
  const report = {};

  for (const lang of ['ko', 'en']) {
    const list = await get(`${SITE}/api/article?hl=${lang}`, 'json');
    const seen = new Set();
    const used = new Set([...index.ko.values(), ...index.en.values()].map((v) => v.file));
    const stat = { live: list.length, added: [], updated: 0, failed: [], removed: [] };

    await Promise.all(list.map((item) => limit(async () => {
      const b = base(item.SLUG);
      seen.add(b);
      const mine = index[lang].get(b);
      const other = index[lang === 'ko' ? 'en' : 'ko'].get(b);
      let file = mine?.file ?? other?.file;
      if (!file) { file = `0-${b}.md`; }
      if (!mine) stat.added.push(`${item.PUBLISHED_DATE.slice(0, 10)} ${item.TITLE}`);
      if (!APPLY) { if (mine) stat.updated++; return; }
      try {
        const html = await get(`${SITE}/article/${item.SLUG}/?hl=${lang}`);
        const data = JSON.parse(html.match(/__NEXT_DATA__"[^>]*>(\{.*?\})<\/script>/s)[1]).props.pageProps;
        const a = data.article ?? {};
        const body = td.turndown((Array.isArray(a.CONTENTS) ? a.CONTENTS : []).map((c) => c.CONTENTS || '').join('\n\n'))
          .replace(/\n{3,}/g, '\n\n').trim();
        if (!body) throw new Error('본문 없음');
        // 썸네일에는 글자가 들어가 있어 언어마다 다르다. 국문은 news/ko/ 아래에 따로 둔다.
        const imgDir = lang === 'ko' ? '/uploads/news/ko' : '/uploads/news';
        let image = mine?.image && dirname(mine.image) === imgDir ? mine.image : null;
        if (!image || !(await exists(join(ROOT, 'public', image)))) {
          image = null;
          const key = a.OG_IMG_THUMB_KEY || a.PC_THUMB_KEY || item.PC_THUMB_KEY;
          for (const host of key ? CDN : []) {
            try {
              const rel = `${imgDir}/${file.replace(/\.md$/, '')}.jpg`;
              await writeFile(join(ROOT, 'public', rel), await get(host + key, 'bytes', 1));
              image = rel; break;
            } catch { /* 다음 CDN 주소로 */ }
          }
        }
        const title = a.TITLE || item.TITLE;
        const text = fm({
          title,
          date: new Date(a.PUBLISHED_DATE || item.PUBLISHED_DATE).toISOString(),
          category: CATEGORY[a.CATEGORY || item.CATEGORY] ?? 'announcements',
          excerpt: String(a.META_DESCRIPTION || a.DESCRIPTION_OG || title).replace(/\s+/g, ' ').trim().slice(0, 300),
          image,
          featured: mine?.featured ?? false,
          sourceUrl: `${SITE}/article/${item.SLUG}/`,
          originalId: a.ID ?? item.ID,
        }) + `\n\n${body}\n`;
        await writeFile(join(ROOT, DIRS[lang], file), text);
        if (mine) stat.updated++;
      } catch (e) {
        stat.failed.push(`${item.SLUG}: ${e.message}`);
      }
    })));

    for (const [b, v] of index[lang]) {
      if (seen.has(b)) continue;
      stat.removed.push(v.file);
      if (APPLY && PRUNE) await unlink(join(ROOT, DIRS[lang], v.file));
    }
    report[lang] = stat;
  }

  for (const [lang, s] of Object.entries(report)) {
    console.log(`\n[${lang}] 운영 ${s.live}건 · 갱신 ${s.updated} · 추가 ${s.added.length} · 운영에 없음 ${s.removed.length} · 실패 ${s.failed.length}`);
    s.added.slice(0, 400).forEach((t) => console.log('  + ' + t));
    s.removed.forEach((t) => console.log('  - ' + t));
    s.failed.forEach((t) => console.log('  ! ' + t));
  }
  if (!APPLY) console.log('\n(미리보기: --apply 를 붙이면 반영)');
}

main().catch((e) => { console.error(e); process.exit(1); });
