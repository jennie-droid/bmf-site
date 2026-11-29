#!/usr/bin/env python3
"""뉴스 기사 한 건을 국문(src/content/news)·영문(src/content/news-en)으로 등록한다.

  python3 -I scripts/add_news.py spec.json            # 무엇을 만들지 출력만
  python3 -I scripts/add_news.py spec.json --apply    # 실제로 파일을 만든다
  python3 -I scripts/add_news.py --check              # 등록된 기사 전체 점검

spec.json 형식 (영문 en 은 없어도 된다):
{
  "slug": "ne-yo-group-value-chain",
  "date": "2026-11-24",
  "category": "success-stories",
  "featured": false,
  "related": ["20-neyo-launches-fan-engagement-platform", "..."],
  "ko": {"title": "...", "excerpt": "...", "body": "본문 마크다운 또는 .md 파일 경로",
         "thumbnail": "뉴스룸 썸네일", "cover": "최상단 이미지", "og": "국문 OG 이미지"},
  "en": {"title": "...", "excerpt": "...", "body": "...", "thumbnail": "...", "cover": "...", "og": "..."}
}
(body·이미지의 상대 경로는 spec.json 이 있는 폴더 기준. thumbnail 은 꼭 있어야 하고 cover·og 는 없어도 된다)

- 이미지 세 종류 (운영 사이트와 같은 구조):
    thumbnail → image   목록 카드 썸네일, 가로 800px (운영 사이트 썸네일 800x631 과 같음)
    cover     → cover   기사 상단 배너, 가로 1400px (없으면 썸네일을 쓴다)
    og        → ogImage 링크 공유 이미지, 가로 1200px (없으면 썸네일을 쓴다)
  국문은 public/uploads/news/ko/, 영문은 public/uploads/news/ 아래에 둔다.
- related 는 연관 기사 파일 이름(확장자 없이) 최대 3개. 그 언어에 없는 기사는 빼고, 모자라면 화면에서 같은 분류 최신 기사로 채운다.
- sourceUrl 은 쓰지 않는다. scripts/sync-news.mjs --prune 이 이 기사를 지우지 않게 하려는 것이다.
- 이미 같은 slug 가 있으면 멈춘다. 고쳐 쓰려면 --update 를 붙인다.
"""
import json, os, re, subprocess, sys, tempfile
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANGS = {
    'ko': ('src/content/news', 'public/uploads/news/ko', '/uploads/news/ko'),
    'en': ('src/content/news-en', 'public/uploads/news', '/uploads/news'),
}
CATEGORIES = ('announcements', 'success-stories', 'fandom-business', 'fandom-trends', 'bfriends')
SLUG_RE = re.compile(r'^[a-z0-9]+(-[a-z0-9]+)*$')
# 이미지 종류: spec 이름 → (머리말 이름, 하위 폴더, 가로 px)
IMAGES = {'thumbnail': ('image', '', 800), 'cover': ('cover', 'cover/', 1400), 'og': ('ogImage', 'og/', 1200)}


def fail(msg):
    print('오류:', msg)
    sys.exit(1)


def body_text(v, base):
    p = os.path.join(base, v)
    if v.endswith('.md') and os.path.exists(p):
        return open(p, encoding='utf-8').read()
    return v


def make_image(src, dst, width):
    """macOS sips 로 JPG 를 만든다. 가로가 width 보다 크면 비율을 유지한 채 줄인다."""
    with tempfile.TemporaryDirectory() as tmp:
        jpg = os.path.join(tmp, 'x.jpg')
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', src, '--out', jpg],
                       check=True, capture_output=True)
        w = int(re.search(r'pixelWidth: (\d+)', subprocess.run(['sips', '-g', 'pixelWidth', jpg],
                capture_output=True, text=True).stdout).group(1))
        if w > width:
            subprocess.run(['sips', '--resampleWidth', str(width), jpg], check=True, capture_output=True)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        with open(jpg, 'rb') as a, open(dst, 'wb') as b:
            b.write(a.read())


def frontmatter(d):
    lines = ['---']
    for k, v in d.items():
        if v is None:
            continue
        lines.append(f'{k}: {json.dumps(v, ensure_ascii=False) if isinstance(v, (str, list)) else str(v).lower()}')
    lines.append('---')
    return '\n'.join(lines)


def add(spec_path, apply, update):
    spec = json.load(open(spec_path, encoding='utf-8'))
    base = os.path.dirname(os.path.abspath(spec_path))   # spec 안의 상대 경로는 spec 파일 기준
    slug, cat = spec.get('slug', ''), spec.get('category', '')
    if not SLUG_RE.match(slug) or len(slug) > 70:
        fail(f'slug "{slug}" 는 영문 소문자·숫자·하이픈만, 70자 이하로 쓴다')
    if slug.startswith('0-') or re.match(r'^\d+-', slug):
        fail('slug 는 숫자로 시작하지 않는다 (이관 기사 이름과 겹치지 않게)')
    if cat not in CATEGORIES:
        fail(f'category 는 {", ".join(CATEGORIES)} 중 하나')
    try:
        d = date.fromisoformat(spec.get('date', ''))
    except ValueError:
        fail('date 는 YYYY-MM-DD')
    if 'ko' not in spec:
        fail('국문(ko)은 꼭 있어야 한다')

    plan = []
    for lang, (cdir, idir, iurl) in LANGS.items():
        a = spec.get(lang)
        if not a:
            continue
        if a.get('image') and not a.get('thumbnail'):
            a['thumbnail'] = a['image']          # 예전 spec 이름
        for k in ('title', 'excerpt', 'body', 'thumbnail'):
            if not a.get(k):
                fail(f'{lang}.{k} 가 비어 있다')
        body = body_text(a['body'], base).strip()
        if len(a['excerpt']) > 300:
            fail(f'{lang}.excerpt 는 300자 이하 (지금 {len(a["excerpt"])}자)')
        if re.search(r'^#\s*#\s*#', body, re.M) or '추가 제목' in body:
            fail(f'{lang}.body 에 보도자료 꼬리(# # #, 추가 제목)가 남아 있다')
        md = os.path.join(ROOT, cdir, slug + '.md')
        if os.path.exists(md) and not update:
            fail(f'이미 있는 기사다: {cdir}/{slug}.md (고쳐 쓰려면 --update)')
        images, fields = [], {}
        for key, (field, sub, width) in IMAGES.items():
            if not a.get(key):
                continue
            src = os.path.join(base, a[key])
            if not os.path.exists(src):
                fail(f'{lang}.{key} 파일이 없다: {src}')
            rel = f'{iurl}/{sub}{slug}.jpg'
            images.append((src, os.path.join(ROOT, idir, sub + slug + '.jpg'), width))
            fields[field] = rel
        have = {f[:-3] for f in os.listdir(os.path.join(ROOT, cdir)) if f.endswith('.md')}
        related = [r for r in spec.get('related', []) if r in have and r != slug][:3]
        missing = [r for r in spec.get('related', []) if r not in have]
        if missing and lang == 'ko':
            fail(f'related 에 없는 기사가 있다: {", ".join(missing)}')
        text = frontmatter({
            'title': a['title'].strip(),
            'date': f'{d.isoformat()}T00:00:00.000Z',
            'category': cat,
            'excerpt': re.sub(r'\s+', ' ', a['excerpt']).strip(),
            **fields,
            'related': related or None,
            'featured': bool(spec.get('featured', False)),
        }) + '\n\n' + body + '\n'
        plan.append((lang, md, text, images, fields))

    for lang, md, text, images, fields in plan:
        print(f'[{lang}] {os.path.relpath(md, ROOT)}')
        print('     ' + text.split('\n')[1][:90])
        for field, rel in fields.items():
            print(f'     {field}: {rel}')
        if apply:
            for src, dst, width in images:
                make_image(src, dst, width)
            open(md, 'w', encoding='utf-8').write(text)
    langs = [p[0] for p in plan]
    print(f'주소: /newsroom/{slug}' + (f'  ·  /en/newsroom/{slug}' if 'en' in langs else '  (영문 없음)'))
    if not apply:
        print('(미리보기: --apply 를 붙이면 반영)')


def check():
    problems, count = [], 0
    for lang, (cdir, _, _) in LANGS.items():
        for fn in sorted(os.listdir(os.path.join(ROOT, cdir))):
            if not fn.endswith('.md'):
                continue
            count += 1
            t = open(os.path.join(ROOT, cdir, fn), encoding='utf-8').read()
            fm = re.match(r'^---\n(.*?)\n---\n', t, re.S)
            if not fm:
                problems.append(f'{cdir}/{fn}: 머리말(---) 없음'); continue
            head = fm.group(1)
            for k in ('title', 'date', 'category', 'excerpt'):
                if not re.search(rf'^{k}:', head, re.M):
                    problems.append(f'{cdir}/{fn}: {k} 없음')
            c = re.search(r'^category:\s*"?([^"\n]+)', head, re.M)
            if c and c.group(1) not in CATEGORIES:
                problems.append(f'{cdir}/{fn}: 분류 "{c.group(1)}" 는 쓰지 않는 값')
            for field in ('image', 'cover', 'ogImage'):
                im = re.search(rf'^{field}:\s*"([^"]+)"', head, re.M)
                if im and not os.path.exists(os.path.join(ROOT, 'public', im.group(1).lstrip('/'))):
                    problems.append(f'{cdir}/{fn}: {field} 이미지 없음 {im.group(1)}')
            # related 는 한 줄 목록(이 스크립트) 또는 여러 줄 목록(관리화면) 둘 다 읽는다
            rel = re.search(r'^related:\s*(\[.*\])', head, re.M)
            block = re.search(r'^related:\s*\n((?:\s+-\s*.+\n?)+)', head + '\n', re.M)
            rel_ids = json.loads(rel.group(1)) if rel else (
                [x.strip().strip('"\'') for x in re.findall(r'^\s+-\s*(.+)$', block.group(1), re.M)] if block else [])
            if rel_ids:
                ids = {f[:-3] for f in os.listdir(os.path.join(ROOT, cdir)) if f.endswith('.md')}
                for r in rel_ids:
                    if r not in ids:
                        problems.append(f'{cdir}/{fn}: 연관 기사 없음 {r}')
    print(f'기사 {count}건 점검, 문제 {len(problems)}건')
    for p in problems:
        print(' -', p)
    sys.exit(1 if problems else 0)


if __name__ == '__main__':
    args = sys.argv[1:]
    if '--check' in args:
        check()
    elif args and not args[0].startswith('--'):
        add(args[0], '--apply' in args, '--update' in args)
    else:
        print(__doc__)
