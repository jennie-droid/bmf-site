# BMF 사이트 콘텐츠 관리 가이드

홈페이지의 텍스트·이미지를 어떻게 수정할지 한 장으로 정리한 문서입니다. 이 시스템은 3-레이어로 구성되어 있어 **무엇을 수정하느냐**에 따라 다른 파일을 건드리면 됩니다.

---

## 🎯 빠른 결정 가이드

| 수정하고 싶은 것 | 어디를 수정? |
|------------------|-------------|
| 홈페이지 헤드라인 / 섹션 제목 / CTA 버튼 라벨 | `src/content/ui/home.md` |
| 다른 페이지의 모든 텍스트 (뉴스룸, 채용, IR 등) | `src/content/ui/{페이지명}.md` |
| 섹션 배경 이미지 | `public/uploads/sections/{페이지}/{슬롯}.jpg` 덮어쓰기 |
| 새 뉴스 기사 추가 | `/admin` → 📰 Newsroom |
| 새 채용공고 / 파트너 / 케이스 스터디 추가 | `/admin` → 해당 컬렉션 |
| 투자자 로고 교체 | `public/uploads/investors/{name}.png` 덮어쓰기 |
| 투자자 추가 | `/admin` → 💰 Investors |

모든 수정은 **GitHub 자동 커밋 → 1-2분 후 사이트 반영** 됩니다.

---

## Layer 1 — UX 카피 사전 (`src/content/ui/`)

페이지의 모든 **고정 텍스트** (타이틀, 부제, CTA 라벨, 섹션 설명) 가 페이지별 1개 파일에 모여 있습니다.

```
src/content/ui/
├── home.md           ← 홈페이지 (Hero, Brand Architecture, Cases, Newsroom, Finale)
├── about.md          ← /who/about 페이지
├── brands.md         ← /who/brands 페이지
├── leadership.md     ← /who/leadership 페이지
├── offices.md        ← /who/offices 페이지
├── dreamus.md        ← /who/dreamus 페이지
├── newsroom.md       ← /newsroom 리스트 페이지
├── careers.md        ← /careers 페이지
├── investors.md      ← /investors 페이지
├── partners.md       ← /partners 페이지
├── ir-room.md        ← /ir-room 페이지
└── contact.md        ← /contact 페이지
```

### 수정 예시: 홈페이지 Hero 슬로건 바꾸기

`src/content/ui/home.md` 파일을 열고 frontmatter 의 `hero.headline.lines` 두 줄을 수정:

```yaml
hero:
  headline:
    lines:
      - "Make More"      ← 첫 줄
      - "Of It."         ← 둘째 줄
```

저장 → 커밋 → 1-2분 후 홈페이지 반영.

### 섹션별 필드 구조 (home.md 기준)

| 섹션 키 | 어디에 노출? | 주요 필드 |
|---------|-------------|----------|
| `hero` | 홈 최상단 | eyebrow, vol, location, headline.lines, metabar, image |
| `marquee` | "EVERYONE IS A FAN OF SOMETHING" 띠 | text |
| `who` | "팬이 있는 곳에…" 섹션 | kicker, titleLine1, titleLine2 |
| `brandArch` | Brand Architecture 그리드 위 | kicker, titleLine1, titleLine2, description |
| `cases` | Success Stories 섹션 위 | kicker, titleLine1, titleLine2, description, ctaLabel |
| `newsroom` | 홈의 뉴스 4건 위 | kicker, title, ctaLabel |
| `finale.investors` | 투자자 로고 그리드 위 | kicker, titleLine1, titleLine2, description, viewAllLabel |
| `finale.cta` | "Want to partner with us?" 섹션 | kicker, titleLine1/2, description, primary/secondary1/2/footnote |

---

## Layer 2 — 이미지 슬롯 약속 (`public/uploads/sections/`)

각 페이지에 노출되는 **고정 위치의 이미지** 는 **약속된 파일 이름** 으로 저장되어 있습니다. 같은 이름으로 새 파일을 덮어쓰면 자동으로 사이트에 반영됩니다.

```
public/uploads/sections/
├── home/
│   └── hero.jpg            ← 홈 Hero 영역 메인 이미지 (24:10, 권장 2880x1200)
├── about/
│   └── hero.jpg            ← /who/about 페이지 헤더 이미지
├── brands/
│   └── hero.jpg
├── leadership/
│   └── hero.jpg
├── offices/
│   └── hero.jpg
├── newsroom/
│   └── hero.jpg
├── careers/
│   └── hero.jpg
├── investors/
│   └── hero.jpg
├── partners/
│   └── hero.jpg
├── ir-room/
│   └── hero.jpg
├── contact/
│   └── hero.jpg
└── dreamus/
    └── hero.jpg
```

### 수정 방법

같은 이름·같은 확장자로 새 파일을 업로드하면 됩니다:

1. **CMS 통해서**: `/admin` → "📰 Newsroom" 등 어디든 들어가서 → 이미지 업로드 → 파일명을 `hero.jpg` 로 지정 → 같은 폴더 위치에 저장
2. **개발자가 직접**: `public/uploads/sections/home/hero.jpg` 를 IDE/Finder 에서 새 파일로 덮어씀 → git 커밋 푸시

권장 이미지 사양:

| 슬롯 | 비율 | 권장 크기 | 형식 |
|------|------|----------|------|
| `home/hero.jpg` | 24:10 (와이드) | 2880×1200 | JPG (퀄리티 80, 200KB↓) |
| `*/hero.jpg` (서브 페이지) | 16:9 | 1920×1080 | JPG |

---

## Layer 3 — 컬렉션 데이터 (`/admin`)

리스트형 콘텐츠는 CMS 어드민에서 **건별로 추가/편집**:

| CMS 메뉴 | 위치 | 무엇을 관리? |
|---------|------|-------------|
| 📰 Newsroom | `src/content/news/` | 뉴스 기사 (한국어) |
| 📰 Newsroom (English) | `src/content/news-en/` | 뉴스 기사 (영문) |
| 💼 Jobs | `src/content/jobs/` | 채용공고 |
| 🤝 Partners / IPs | `src/content/partners/` | 파트너 IP 리스트 |
| 🏷️ Brand Portfolio | `src/content/brands/` | b.stage · BBD · Commerce 등 8개 브랜드 |
| 👤 Leadership | `src/content/leaders/` | CEO + 리더십 팀 |
| 🌍 Global Offices | `src/content/offices/` | 서울 · 도쿄 · LA |
| 💰 Investors | `src/content/investors/` | 투자자 9개 (로고 + 이름) |
| 💵 Funding Rounds | `src/content/funding-rounds/` | Seed → Series C 펀딩 히스토리 |
| 📄 IR Documents | `src/content/ir-documents/` | IR덱·리포트·Fact Book |
| 📱 Platforms | `src/content/platforms/` | b.stage / b.stage+ / bstage.fan |
| 🏢 Business Units | `src/content/business-units/` | BBD · Commerce · Ads · AI |
| 📊 Metrics / KPI | `src/content/metrics/` | 350+ IPs · 100만 구독자 등 |
| 🏆 Case Studies | `src/content/case-studies/` | 홈 Success Stories 섹션 노출 |
| ✏️ UI Copy | `src/content/ui/` | 페이지별 UX 텍스트 (Layer 1) |

---

## 일괄 업데이트 워크플로우

홈페이지 UX와 이미지를 한 번에 전면 개편하고 싶을 때 추천 순서:

### A. 단순 텍스트 수정만
1. `src/content/ui/home.md` 등의 파일을 각각 수정
2. Git 커밋 → 자동 배포 (1-2분)

### B. 이미지 + 텍스트 동시 수정
1. `public/uploads/sections/{page}/hero.jpg` 등의 이미지를 모두 같은 파일명으로 교체
2. `src/content/ui/{page}.md` 의 텍스트를 수정
3. 한 번에 커밋 → 자동 배포

### C. 신규 케이스 스터디 / 뉴스 / 파트너 추가
1. `/admin` 으로 접속
2. 해당 컬렉션 → "+ New" → 입력 → Publish
3. 자동 배포

### D. 전면 리뉴얼 (디자인 + 콘텐츠 동시)
1. 개발자가 컴포넌트/CSS 를 수정
2. 동시에 UX 카피 + 이미지를 새로 등록
3. 한 PR 로 묶어서 리뷰 후 머지

---

## 트러블슈팅

| 증상 | 해결 |
|------|------|
| 텍스트를 수정했는데 사이트에 안 보임 | 빌드 시간 (1-2분) 대기 후 강력 새로고침 (Cmd+Shift+R) |
| 이미지를 덮어썼는데 옛날 이미지가 보임 | 브라우저 캐시. Cmd+Shift+R. 그래도 안 되면 파일명에 `?v=2` 같은 버전 추가 |
| frontmatter YAML 에러 | YAML 들여쓰기는 **반드시 공백 2칸** 사용 (탭 금지). 따옴표 짝 맞추기 |
| `getEntry('ui', 'home')` 빌드 에러 | `src/content/ui/home.md` 파일 존재 + frontmatter `page: home` 매칭 확인 |

---

## 권장 운영 흐름

- **PR 팀**: `/admin` 에서 뉴스·채용·파트너 추가 (Layer 3 만 사용)
- **마케팅 팀**: `src/content/ui/*.md` 직접 편집 OR `/admin` → ✏️ UI Copy 사용 (Layer 1·2)
- **디자인 팀**: `public/uploads/sections/*/hero.jpg` 같은 약속된 파일 덮어쓰기 (Layer 2)
- **개발팀**: 컴포넌트/CSS/페이지 구조 변경 (`src/components/`, `src/pages/`)

세 팀이 같은 시간에 다른 영역을 동시에 수정해도 git 충돌이 거의 없도록 분리되어 있습니다.
