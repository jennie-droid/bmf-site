# 섹션 이미지 슬롯 (Image Slot Convention)

**규칙**: 각 페이지 폴더 안에 약속된 이름의 이미지 파일을 두면, 해당 페이지 섹션에 자동으로 노출됩니다.

## 슬롯 목록

| 페이지 | 파일 경로 | 비율 | 권장 크기 |
|--------|----------|------|----------|
| 홈 Hero | `home/hero.jpg` | 24:10 | 2880×1200 |
| About 페이지 Hero | `about/hero.jpg` | 16:9 | 1920×1080 |
| 브랜드 포트폴리오 Hero | `brands/hero.jpg` | 16:9 | 1920×1080 |
| 리더십 페이지 Hero | `leadership/hero.jpg` | 16:9 | 1920×1080 |
| 글로벌 오피스 Hero | `offices/hero.jpg` | 16:9 | 1920×1080 |
| 뉴스룸 페이지 Hero | `newsroom/hero.jpg` | 16:9 | 1920×1080 |
| 채용 페이지 Hero | `careers/hero.jpg` | 16:9 | 1920×1080 |
| 투자자 페이지 Hero | `investors/hero.jpg` | 16:9 | 1920×1080 |
| 파트너 페이지 Hero | `partners/hero.jpg` | 16:9 | 1920×1080 |
| IR Room Hero | `ir-room/hero.jpg` | 16:9 | 1920×1080 |
| Contact 페이지 Hero | `contact/hero.jpg` | 16:9 | 1920×1080 |
| Dreamus Story Hero | `dreamus/hero.jpg` | 16:9 | 1920×1080 |

## 사용 방법

새 이미지로 덮어쓰려면 **같은 파일명** 으로 저장:

```bash
cp my-new-photo.jpg public/uploads/sections/home/hero.jpg
git add public/uploads/sections/home/hero.jpg
git commit -m "content: update home hero image"
git push
```

→ 1-2분 후 사이트 반영.

## CMS 통한 업로드

`/admin` 접속 → 어떤 컬렉션이든 들어가서 → 이미지 업로드 시 **저장 경로** 를 위 표대로 지정.

## 주의사항

- 파일 확장자는 반드시 `.jpg` (또는 `.png`) 동일하게 유지
- 다른 확장자로 바꾸려면 `src/content/ui/{page}.md` 의 `image:` 필드도 함께 수정
- 10MB 이상 이미지는 [TinyPNG](https://tinypng.com) 등으로 압축 후 업로드 권장
