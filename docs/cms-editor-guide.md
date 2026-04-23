# bemyfriends CMS 에디터 가이드

PR · HR · 마케팅 팀을 위한 CMS 사용 매뉴얼.

## 시작하기 전에

- GitHub 계정이 필요합니다. 회사 GitHub 조직의 `bmf-site` 저장소에 `Write` 권한으로 초대받아야 합니다.
- 크롬 또는 사파리 최신 버전 권장.
- 편집 후 사이트에 반영되는 데 약 **1~2분** 소요됩니다 (Vercel 자동 배포 시간).

## 1. 로그인

1. https://bmf-preview.vercel.app/admin 접속
2. **"Login with GitHub"** 버튼 클릭
3. GitHub 인증 팝업 → 권한 승인
4. 에디터 UI 자동 진입

## 2. 콘텐츠 타입 한눈에 보기

좌측 사이드바에 13개 카테고리가 있습니다:

| 아이콘 | 이름 | 무엇을 관리하나요? |
|--------|------|-----------------|
| 📰 | Newsroom | 뉴스·보도자료·공지 |
| 💼 | Jobs | 채용공고 |
| 🤝 | Partners / IPs | 파트너 아티스트·브랜드 |
| 🏷️ | Brand Portfolio | 내부 8개 브랜드(b.stage · BBD 등) |
| 👤 | Leadership | 리더십 프로필 |
| 🌍 | Global Offices | 서울·도쿄·LA 오피스 |
| 💰 | Investors | 투자자 리스트 |
| 💵 | Funding Rounds | Seed → Series C 히스토리 |
| 📄 | IR Documents | IR덱·리포트·Fact Book |
| 📱 | Platforms | b.stage · b.stage+ · bstage.fan |
| 🏢 | Business Units | BBD · Commerce · Ads · AI |
| 📊 | Metrics / KPI | 전사 공통 지표 (여러 페이지에서 참조) |
| 📝 | Pages | 장문 페이지(About, Dreamus Story 등) |

## 3. 새 뉴스 발행하기 (예시)

1. **📰 Newsroom** 클릭
2. 우측 상단 **"+ New Article"** 클릭
3. 필드 입력:
   - **Title**: 제목
   - **Publish Date**: 발행일 (기본 오늘)
   - **Category**: M&A, Product, Partnership, Global, Investment, Press, Etc 중 선택
   - **Excerpt**: 2~3줄 요약 (홈·리스트 페이지에 노출)
   - **Cover Image**: 드래그 앤 드롭 또는 업로드 버튼
   - **Featured**: ✅ 체크하면 뉴스룸 상단 대표 기사로 노출
   - **Body**: 본문 (마크다운 · WYSIWYG 에디터)
4. 우측 상단 **"Publish"** 클릭
5. 커밋 메시지 확인 → **"Publish"** 재확인
6. 1~2분 후 `/newsroom` 페이지에 반영

## 4. 채용 공고 추가하기

1. **💼 Jobs** 클릭 → **+ New Job**
2. 제목, Team, Location, Type 선택
3. 본문(선택)에 상세 JD 작성
4. **isActive** ✅ 유지 (비활성화하려면 체크 해제)
5. Publish

## 5. 이미지 업로드 규칙

- 이미지 필드에 드래그 앤 드롭 또는 클릭 → 파일 선택
- 자동으로 `public/uploads/{collection}/` 경로에 커밋됩니다
- 권장 사양:
  - **뉴스 커버**: 16:9, 1600x900 이상
  - **파트너 로고**: 정사각형, PNG 투명 배경
  - **리더 초상화**: 4:5, 1200x1500 이상
- **10MB 이하** 권장 (git 저장소 용량 절약)

## 6. 번역 추가하기 (다국어)

1. 편집 화면 우측 상단 언어 탭 `KO / EN / JA / ZH`
2. 다른 언어 탭을 클릭하면 해당 언어용 필드가 나타남
3. 번역 내용 입력 → Publish
4. 방문자가 해당 언어 사이트(/en/, /ja/, /zh/)로 접속 시 자동 노출
5. 번역이 없는 언어는 한국어로 자동 대체(fallback)됩니다

## 7. 삭제 / 발행 취소

- 에디트 화면에서 **"Delete"** 버튼
- 혹은 삭제 대신 **isActive**(채용) 또는 **featured** 체크 해제로 노출만 빼기

## 8. 자주 묻는 질문

**Q. 실수로 잘못 저장했어요.**
A. 개발자에게 알려주세요. Git 이력으로 한 번의 커밋이라도 전부 롤백 가능합니다.

**Q. 저장(Publish)했는데 사이트에 안 보여요.**
A. Vercel 배포가 1~2분 걸립니다. 3분 지나도 안 보이면 `Ctrl+Shift+R`(강력 새로고침). 여전히 안 보이면 개발자에게 문의.

**Q. 이미지 용량이 커서 업로드가 안 돼요.**
A. 10MB 초과 시 [TinyPNG](https://tinypng.com)로 압축 후 재업로드하거나, Cloudinary 무료 플랜 사용 (개발자에게 요청).

**Q. 동료가 같은 글을 동시에 편집하고 있어요.**
A. Sveltia는 실시간 편집을 지원하지 않습니다. 편집 전 Slack에 `#cms` 채널에서 공지 후 작업하세요. 만약 충돌하면 마지막 저장이 이깁니다.

**Q. 마크다운 문법을 모릅니다.**
A. 본문 에디터는 WYSIWYG(위지윅) 지원 — 버튼으로 굵게·기울임·링크·리스트 모두 넣을 수 있습니다. 마크다운을 직접 입력할 필요 없습니다.

## 9. 긴급 연락처

- 기술 문의: dev@bemyfriends.io
- 콘텐츠 가이드: pr@bemyfriends.io
