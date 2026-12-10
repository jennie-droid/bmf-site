// 뉴스 분류: 운영 사이트(bemyfriends.com) 분류와 같다. 값은 scripts/sync-news.mjs 의 CATEGORY 와 맞춘다.
export const NEWS_CATEGORIES = ['announcements', 'success-stories', 'fandom-business', 'fandom-trends', 'bfriends'] as const;
export const NEWS_CATEGORY_LABEL: Record<string, string> = {
  announcements: 'Announcements',
  'success-stories': 'Success Stories',
  'fandom-business': 'Fandom Business',
  'fandom-trends': 'Fandom Trends',
  bfriends: 'bfriends',
};

// 기사 상세에서 요약(excerpt)을 본문 위에 따로 보여줄지 정한다.
// 보도자료는 요약 = 부제 불릿이고 본문도 같은 불릿으로 시작하는 경우가 많아,
// 요약 문장이 본문 첫머리(앞 2,000자)에 이미 있으면 따로 보여주지 않는다.
// 비교할 때는 글자·숫자만 남긴다(따옴표 ' ‘ ’, 굵게 ** 같은 차이를 무시).
const letters = (s: string) => s.replace(/[^\p{L}\p{N}]+/gu, '');
export function excerptRepeatsBody(excerpt: string, body = ''): boolean {
  const head = letters(excerpt).slice(0, 60);
  return head.length > 0 && letters(body.slice(0, 2000)).includes(head);
}

// 제목 중간의 '… ' 뒤에서 줄이 끊기지 않게 붙인다.
// 말줄임 처리된 제목이 '공개……'처럼 점이 겹쳐 보이는 것을 막는다.
export function clampTitle(title: string): string {
  return title.replace(/…\s+/g, '…\u00A0');
}
