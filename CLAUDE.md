# bemyfriends 홈페이지 (site-v2) 작업 안내

Claude Code로 이 사이트를 고칠 때 먼저 읽는 파일이다. 기획 배경은 상위 폴더 `../00_README_20260408.md` ~ `../09_*.md`에 있다.

## 한눈에

| 항목 | 값 |
|---|---|
| 스택 | Astro 5 정적 빌드, 콘텐츠는 Markdown(`src/content/`), CMS는 Sveltia(`/admin`) |
| 원격 저장소 | `jennie-droid/bmf-site` (개인 계정) |
| 현재 배포 | Vercel 프로젝트 `bmf-preview` → https://bmf-preview.vercel.app (미리보기용, 정식 도메인 미연결) |
| 언어 | KO(기본), EN(`/en/`). JA·ZH는 구글 자동 번역 위젯 |
| 페이지 | `/`, `/about`, `/business`, `/newsroom`, `/newsroom/[slug]`, `/investors`, `/partners`, `/careers`, `/contact` |

## 자주 하는 일 → 고칠 곳

| 하고 싶은 일 | 고칠 곳 |
|---|---|
| 화면 문구 바꾸기 | `src/content/ui/<페이지>.md` (영문은 `<페이지>-en.md`) |
| 뉴스 새로 등록·수정·내리기 | 두 가지: 스킬 `.claude/skills/bmf-news` ("뉴스 올려줘") 또는 관리화면 `/admin` 뉴스 메뉴. 올린 뒤 `python3 -I scripts/add_news.py --check` |
| 옛 사이트 뉴스 가져오기 (도메인 전환 전까지만) | `node scripts/sync-news.mjs` (미리보기) → `--apply --prune`. 이미지까지 다시 받으려면 `--images` |
| 기사 이미지 구조 | `image` 목록 썸네일 · `cover` 상단 배너 · `ogImage` 공유용, `related` 연관 기사 3건 (`src/content.config.ts`) |
| 파트너(IP) 최신화 | `python3 -I scripts/sync_partners.py` (미리보기) → `--apply`. bstage.in/owners 목록 기준 |
| 뉴스 분류 라벨 | `src/lib/news.ts` (운영 사이트 분류 5종) |
| 숫자(IP 수, 아티스트 수, 누적 가입자 등) | `src/content/metrics/` (영문 표기가 다르면 `valueEn`). 홈에 나오는 4개는 `src/pages/index.astro` 의 목록 |
| 브랜드 아키텍처 (홈 브랜드 목록·Business 페이지의 묶음과 순서) | `src/content/brands/` 의 `tier`(`brand` 브랜드 레벨 / `enabler` 필라·엔에이블러)와 `order`. Business 블록 내용은 같은 파일 이름의 `platforms|business-units` 파일 |
| 파트너·투자사·리더·채용 | `src/content/partners|investors|leaders|jobs/` |
| 관리화면 메뉴 | `public/admin/config.yml` (문구·숫자·뉴스·리더·투자사·오피스·브랜드·사업·채용). 프로그램 버전은 `public/admin/index.html` 에 고정 |
| 메뉴·푸터 | `src/content/ui/global(-en).md`, 구조는 `src/layouts/BaseLayout.astro` |
| JA·ZH 자동 번역에서 영어 그대로 둘 곳 | `BaseLayout.astro` 의 `keepEnglish` 목록. 한글이 없는 제목·소제목·메뉴·브랜드명만 번역에서 빠진다. 새 소제목 클래스를 만들면 여기에 넣는다 |
| 홈 화면 구성·스타일 | `src/pages/index.astro` (스타일도 같은 파일 아래쪽) |
| 공통 색·글자·버튼 | `public/assets/styles.css` 맨 위 `:root` 토큰 |
| 옛 주소 → 새 주소 이동 | `vercel.json`의 `redirects` |

콘텐츠 형식(필수 항목)은 `src/content.config.ts`가 정한다. 형식이 틀리면 빌드가 실패한다.

## 확인 순서

```bash
npm run dev      # http://localhost:4321
npm run build    # 배포 전에 반드시 통과시킨다
```

- 화면을 고쳤으면 PC(1440)와 모바일(375) 두 폭에서 확인한다.
- 커밋·푸시·배포는 Jennie가 요청했을 때만 한다. `main`에 푸시하면 GitHub Actions가 Vercel에 바로 배포한다.

## 디자인 규칙

지금 디자인은 "Pretendard Noir": 흰 바탕, 검정 포인트, Pretendard 한 가지 글꼴, 큰 제목과 넓은 여백, 사진이 주인공.
아래는 최근 티켓·기프트 작업에서 정리한 규칙 중 이 사이트에도 그대로 맞는 것이다
(출처: `~/development/ticket/docs/DESIGN_THEME_PROMPT.md`, `~/Downloads/GIFT_자료전달/GIFT_DESIGN_SYSTEM.md`, 2026-11-06 레퍼런스 검토).

1. 색·크기를 직접 쓰지 않는다. `var(--primary)`, `var(--muted)`, `var(--surf-low)`처럼 토큰을 쓴다. 새 색이 필요하면 `:root`에 토큰을 먼저 만든다.
2. 글자는 12px 이상.
3. 그림자·그라데이션·글래스 효과·장식 이모지로 꾸미지 않는다. 구분은 1px 선과 여백, 바탕 톤 차이로 한다.
4. 움직임은 짧고 조용하게(0.2~0.9초, 튀는 효과 없음). 가속 곡선은 `var(--ease)` 하나만 쓴다. 저절로 계속 움직이는 요소는 한 화면에 하나(홈은 IP 띠)만 둔다.
5. 움직임은 `prefers-reduced-motion`에서 꺼지게 만든다. 애니메이션이 돌지 않아도 내용이 보여야 한다(시작 상태를 숨김으로 두지 않는다).
6. 누르는 요소는 44px 이상. 키보드 포커스 표시(`:focus-visible`)를 지우지 않는다.
7. 숫자는 `font-variant-numeric: tabular-nums`.
8. 사진이 없으면 회색 자리(`--surf-high`)로 둔다. 임의의 이미지나 가짜 수치를 넣지 않는다.

전 화면 공통 틀(2026-11 톤 통일):
- 상단은 흰 바탕 + 경로 한 줄 + 검정 구분선 + 큰 대문자 제목(`.page-hero`). 배경 사진을 깔지 않는다.
- 섹션 제목(`.sec-head`, 홈은 `.ed-head`) 위에는 검정 구분선이 붙는다. 섹션 번호 `(01)` 은 쓰지 않는다. 회색 띠 섹션은 쓰지 않는다.
- 이 규칙은 `public/assets/styles.css`에만 둔다. 화면 파일에서 `.page-hero`를 다시 정의하지 않는다.

레퍼런스에서 가져올 수 있는 구성(필요할 때만):
- 흐르는 공지 띠, 번호 붙은 가로 카드 줄 (modulify "Momentum Slider")
- 겹쳐 쌓인 카드 히어로 (modulify "Cardwall") — 쓴다면 첫 화면 한 곳에만

## 하지 않는 것

- 수치·인용·수상 내역을 지어내지 않는다. 출처가 없으면 비워 두고 Jennie에게 묻는다.
- 비밀 값(토큰, 키)을 파일이나 git 설정에 적지 않는다.
- `dist/`, `.vercel/output/`은 빌드 결과물이라 직접 고치지 않는다.
