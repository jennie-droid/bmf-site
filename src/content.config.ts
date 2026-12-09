import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const localizedString = z.object({
  ko: z.string().optional(),
  en: z.string().optional(),
  ja: z.string().optional(),
  zh: z.string().optional(),
}).partial();

const brands = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/brands' }),
  schema: z.object({
    name: z.string(),
    nameKo: z.string(),
    tier: z.enum(['brand', 'enabler']),   // brand = 브랜드 레벨(앞), enabler = 필라·엔에이블러(뒤)
    tag: z.string(),
    description: z.string(),
    launchYear: z.number().optional(),
    image: z.string().optional(),
    link: z.string().optional(),
    stats: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    order: z.number().default(100),
    i18n: z.object({
      description: localizedString,
      tag: localizedString,
    }).partial().optional(),
  }),
});

const leaders = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/leaders' }),
  schema: z.object({
    nameKo: z.string(),
    nameEn: z.string(),
    roleKo: z.string(),
    roleEn: z.string(),
    image: z.string().optional(),
    quote: z.string().optional(),
    isCeo: z.boolean().default(false),
    // false 면 About 화면에 나오지 않는다(데이터는 남겨 둔다)
    visible: z.boolean().default(true),
    order: z.number().default(100),
  }),
});

const offices = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/offices' }),
  schema: z.object({
    city: z.string(),
    region: z.string(),
    establishedYear: z.number(),
    image: z.string().optional(),
    description: z.string(),
    meta: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    order: z.number().default(100),
  }),
});

const partners = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/partners' }),
  schema: z.object({
    name: z.string(),
    // Primary domain (matches bstage.in/owners categorization)
    category: z.enum(['kpop', 'jpop', 'sports', 'actor', 'creator', 'brand', 'music', 'esports']),
    // Country / region
    country: z.enum(['korea', 'japan', 'global']).optional(),
    // b.stage subdomain or external IP URL
    stageUrl: z.string().optional(),
    appUrl: z.string().optional(),
    // Display assets
    logo: z.string().optional(),
    image: z.string().optional(),
    // Visual treatment from bstage.in
    nameFontColor: z.string().optional(),
    maskColor: z.string().optional(),
    maskType: z.string().optional(),
    isSpotlight: z.boolean().default(false),
    description: z.string().optional(),
    subDescription: z.string().optional(),
    order: z.number().default(100),
    stageIdx: z.number().optional(),
  }),
});

const newsSchema = z.object({
  title: z.string(),
  date: z.coerce.date(),
  category: z.enum(['announcements', 'success-stories', 'fandom-business', 'fandom-trends', 'bfriends']),
  excerpt: z.string(),
  // image = 목록 카드 썸네일, cover = 기사 상단 배너(없으면 image), ogImage = 링크 공유 이미지(없으면 image)
  image: z.string().optional(),
  cover: z.string().optional(),
  ogImage: z.string().optional(),
  // 연관 기사: 같은 언어 기사 파일 이름(확장자 없이). 3건보다 적으면 같은 분류의 최신 기사로 채운다
  related: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  link: z.string().optional(),
  sourceUrl: z.string().optional(),
  originalId: z.number().optional(),
});

const news = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news' }),
  schema: newsSchema,
});

const newsEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/news-en' }),
  schema: newsSchema,
});

const jobs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/jobs' }),
  schema: z.object({
    title: z.string(),
    team: z.enum(['product', 'engineering', 'ai', 'business', 'design', 'global', 'ops']),
    location: z.enum(['seoul', 'tokyo', 'la', 'remote']),
    type: z.enum(['fulltime', 'contract', 'intern']).default('fulltime'),
    link: z.string().optional(),
    postedAt: z.coerce.date().optional(),
    isActive: z.boolean().default(true),
  }),
});

const investors = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/investors' }),
  schema: z.object({
    name: z.string(),
    role: z.enum(['growth', 'strategic', 'early']),
    logo: z.string().optional(),
    order: z.number().default(100),
  }),
});

const fundingRounds = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/funding-rounds' }),
  schema: z.object({
    year: z.number(),
    roundName: z.string(),
    amount: z.string(),
    description: z.string().optional(),
    status: z.enum(['closed', 'active']).default('closed'),
    order: z.number().default(100),
  }),
});

const irDocuments = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/ir-documents' }),
  schema: z.object({
    title: z.string(),
    date: z.coerce.date(),
    type: z.enum(['deck', 'press', 'financial', 'factbook']),
    format: z.enum(['pdf', 'pptx', 'xlsx', 'docx']).default('pdf'),
    file: z.string().optional(),
  }),
});

const platforms = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/platforms' }),
  schema: z.object({
    name: z.string(),
    slug: z.string(),
    tagline: z.string(),
    heroImage: z.string().optional(),
    heroHeadline: z.string().optional(),
    features: z.array(z.object({ title: z.string(), description: z.string() })).default([]),
    stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    ctaLabel: z.string().optional(),
    ctaLink: z.string().optional(),
    order: z.number().default(100),
  }),
});

const businessUnits = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/business-units' }),
  schema: z.object({
    name: z.string(),
    slug: z.string(),
    tagline: z.string(),
    heroHeadline: z.string().optional(),
    heroImage: z.string().optional(),
    features: z.array(z.object({ title: z.string(), description: z.string() })).default([]),
    stats: z.array(z.object({ value: z.string(), label: z.string() })).default([]),
    ctaLabel: z.string().optional(),
    ctaLink: z.string().optional(),
    order: z.number().default(100),
  }),
});

const metrics = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/metrics' }),
  schema: z.object({
    key: z.string(),
    value: z.string(),
    valueEn: z.string().optional(),   // 영문 화면 표기 (없으면 value)
    label: z.string(),
    yoyChange: z.number().optional(),
    updatedAt: z.coerce.date().optional(),
  }),
});

const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    heroImage: z.string().optional(),
    heroHeadline: z.string().optional(),
    sections: z.array(z.any()).default([]),
  }),
});

// UI Copy Dictionary — page-level UX writing (titles, descriptions, CTAs)
// One file per page. Section image slots referenced by convention path.
const ui = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml,md}', base: './src/content/ui' }),
  schema: z.object({
    page: z.string(),
    label: z.string().optional(),
    sections: z.record(z.any()),
  }),
});

const caseStudies = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/case-studies' }),
  schema: z.object({
    name: z.string(),
    tagline: z.string(),
    category: z.enum(['kpop', 'esports', 'sports', 'entertainment', 'brand', 'actor', 'creator']),
    heroImage: z.string().optional(),
    launchedAt: z.coerce.date().optional(),
    highlights: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    quote: z.string().optional(),
    quoteAttrib: z.string().optional(),
    link: z.string().optional(),
    featured: z.boolean().default(false),
    order: z.number().default(100),
  }),
});

export const collections = {
  brands,
  leaders,
  offices,
  partners,
  news,
  'news-en': newsEn,
  jobs,
  investors,
  'funding-rounds': fundingRounds,
  'ir-documents': irDocuments,
  platforms,
  'business-units': businessUnits,
  metrics,
  pages,
  ui,
  'case-studies': caseStudies,
};
