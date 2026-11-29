// 뉴스 분류: 운영 사이트(bemyfriends.com) 분류와 같다. 값은 scripts/sync-news.mjs 의 CATEGORY 와 맞춘다.
export const NEWS_CATEGORIES = ['announcements', 'success-stories', 'fandom-business', 'fandom-trends', 'bfriends'] as const;
export const NEWS_CATEGORY_LABEL: Record<string, string> = {
  announcements: 'Announcements',
  'success-stories': 'Success Stories',
  'fandom-business': 'Fandom Business',
  'fandom-trends': 'Fandom Trends',
  bfriends: 'bfriends',
};
