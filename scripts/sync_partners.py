#!/usr/bin/env python3
"""bstage.in/owners 목록으로 src/content/partners 를 맞춘다.

  python3 -I scripts/sync_partners.py          # 무엇이 바뀌는지만 출력
  python3 -I scripts/sync_partners.py --apply  # 실제 반영

- 기준은 페이지에 들어 있는 owners 데이터(STAGE_IDX)다.
- 이미 있는 IP: 이름·주소·색 정보와 순서를 owners 값으로 갱신한다.
  분류(category)·국가(country)·스포트라이트·설명·이미지는 그대로 둔다.
- 새 IP: 파일을 만들고 썸네일을 800px JPG 로 내려받는다(macOS sips 사용).
- owners 에서 빠진 IP: 파일과 이미지를 지운다.
- 순서(order)는 owners 페이지에 나오는 순서 그대로다.
"""
import json, os, re, subprocess, sys, tempfile, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR = os.path.join(ROOT, 'src/content/partners')
IMG = os.path.join(ROOT, 'public/uploads/partners')
SRC = 'https://bstage.in/owners/'
CDN = 'https://bmf-web-cdn.static.astage.in'
APPLY = '--apply' in sys.argv
UA = {'User-Agent': 'Mozilla/5.0'}


def get(url):
    return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30).read()


def q(v):
    return json.dumps(v, ensure_ascii=False)


def category(ids):
    # 기존 254건의 분류와 owners 분류 번호를 대조해 얻은 우선순위
    if 4 in ids: return 'kpop'
    if 5 in ids: return 'brand' if 8 in ids else 'actor'
    if 6 in ids: return 'music'
    if 7 in ids: return 'esports'
    return 'brand'


def country(ids):
    if 9 in ids: return 'global'
    if 11 in ids and 10 not in ids: return 'japan'
    return 'korea'


def slugify(name):
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', name.lower())).strip('-')


def field(text, key):
    m = re.search(rf'^{key}:\s*(.*)$', text, re.M)
    if not m: return None
    v = m.group(1).strip()
    return json.loads(v) if v.startswith('"') else v


def main():
    html = get(SRC).decode('utf-8')
    data = json.loads(re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S).group(1))
    owners = data['props']['pageProps']['owners']

    existing = {}
    for fn in os.listdir(DIR):
        if not fn.endswith('.md'): continue
        text = open(os.path.join(DIR, fn), encoding='utf-8').read()
        idx = field(text, 'stageIdx')
        if idx is not None: existing[int(idx)] = (fn, text)

    used = {fn[:-3] for fn, _ in existing.values()}
    seen, added, updated = set(), [], 0
    for pos, o in enumerate(owners, 1):
        idx = o['STAGE_IDX']; seen.add(idx)
        ids = [int(x) for x in (o['CATEGORY_IDXS'] or '').split(',') if x]
        if idx in existing:
            fn, text = existing[idx]
            keep = {k: field(text, k) for k in ('category', 'country', 'image', 'isSpotlight', 'description', 'subDescription', 'logo')}
            slug = fn[:-3]
        else:
            slug = slugify(o['NAME']) or f'stage-{idx}'
            while slug in used: slug += f'-{idx}'
            used.add(slug)
            keep = {'category': category(ids), 'country': country(ids), 'image': None}
            key = o.get('PC_THUMB_KEY') or o.get('PC_URL_KEY') or o.get('MOBILE_THUMB_KEY')
            if key:
                keep['image'] = f'/uploads/partners/{slug}.jpg'
                if APPLY:
                    with tempfile.NamedTemporaryFile(suffix='.img', delete=False) as t:
                        t.write(get(CDN + key))
                    subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '80', '-Z', '800',
                                    t.name, '--out', os.path.join(IMG, slug + '.jpg')],
                                   check=True, capture_output=True)
                    os.unlink(t.name)
            added.append(o['NAME'])

        lines = ['---', f'name: {q(o["NAME"])}', f'category: {keep["category"]}']
        if keep.get('country'): lines.append(f'country: {keep["country"]}')
        if o.get('STAGE_URL'): lines.append(f'stageUrl: {q(o["STAGE_URL"])}')
        if o.get('APP_URL'): lines.append(f'appUrl: {q(o["APP_URL"])}')
        if keep.get('logo'): lines.append(f'logo: {q(keep["logo"])}')
        if keep.get('image'): lines.append(f'image: {q(keep["image"])}')
        if o.get('NAME_FONT_COLOR'): lines.append(f'nameFontColor: {q(o["NAME_FONT_COLOR"])}')
        if o.get('MASK_COLOR'): lines.append(f'maskColor: {q(o["MASK_COLOR"])}')
        if o.get('MASK_TYPE'): lines.append(f'maskType: {q(o["MASK_TYPE"])}')
        if keep.get('isSpotlight') == 'true': lines.append('isSpotlight: true')
        if keep.get('description'): lines.append(f'description: {q(keep["description"])}')
        if keep.get('subDescription'): lines.append(f'subDescription: {q(keep["subDescription"])}')
        lines += [f'stageIdx: {idx}', f'order: {pos}', '---', '']
        new = '\n'.join(lines)
        path = os.path.join(DIR, slug + '.md')
        old = existing[idx][1] if idx in existing else None
        if old != new:
            if idx in existing: updated += 1
            if APPLY: open(path, 'w', encoding='utf-8').write(new)

    removed = []
    for idx, (fn, text) in existing.items():
        if idx in seen: continue
        removed.append(field(text, 'name'))
        if APPLY:
            os.remove(os.path.join(DIR, fn))
            img = field(text, 'image')
            if img and os.path.exists(os.path.join(ROOT, 'public', img.lstrip('/'))):
                os.remove(os.path.join(ROOT, 'public', img.lstrip('/')))

    print(f'owners {len(owners)}건 / 기존 {len(existing)}건')
    print(f'추가 {len(added)}: {", ".join(added)}')
    print(f'삭제 {len(removed)}: {", ".join(removed)}')
    print(f'갱신 {updated}건' + ('' if APPLY else '  (미리보기: --apply 를 붙이면 반영)'))


if __name__ == '__main__':
    main()
