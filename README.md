# bmf-site-v2

**bemyfriends website — Astro + Sveltia CMS (Decap-compatible) architecture.**

Replaces the static HTML site at `../site/` with a CMS-driven Astro SSG.
Editors (PR/HR/Marketing) manage content via `/admin` — every edit becomes a Git commit that triggers Vercel auto-deploy.

---

## Stack

| Layer              | Technology                                           |
|--------------------|------------------------------------------------------|
| Frontend framework | [Astro 5](https://astro.build) SSG (`output: static`) |
| Content layer      | Astro Content Collections (Markdown + YAML frontmatter) |
| CMS admin UI       | [Sveltia CMS](https://github.com/sveltia/sveltia-cms) (Decap-compatible) |
| Auth               | GitHub OAuth (self-hosted proxy in `api/auth/github.ts`) |
| Hosting            | Vercel (`@astrojs/vercel` adapter)                   |
| i18n               | Astro built-in (`ko`, `en`, `ja`, `zh`)              |

---

## Project structure

```
site-v2/
├── astro.config.mjs
├── package.json
├── tsconfig.json
├── vercel.json
├── src/
│   ├── content.config.ts       Zod schemas for 13 collections
│   ├── content/                Markdown content files
│   │   ├── brands/             (8 brands)
│   │   ├── leaders/            (9 executives)
│   │   ├── offices/            (3 global offices)
│   │   ├── partners/           (18 IPs — seed)
│   │   ├── news/               (10 articles — seed)
│   │   ├── jobs/               (10 openings — seed)
│   │   ├── investors/          (9 investors)
│   │   ├── funding-rounds/     (5 rounds)
│   │   ├── ir-documents/       (5 docs)
│   │   ├── platforms/          (b.stage, b.stage+, bstage.fan)
│   │   ├── business-units/     (BBD, Commerce, Ads, AI)
│   │   ├── metrics/            (5 KPI entries)
│   │   └── pages/              (long-form pages)
│   ├── layouts/
│   │   └── BaseLayout.astro    Header + footer + mobile nav
│   ├── components/
│   │   ├── Hero.astro
│   │   ├── Marquee.astro
│   │   ├── NewsCard.astro
│   │   ├── JobRow.astro
│   │   ├── InvestorChip.astro
│   │   ├── BrandCard.astro
│   │   └── KpiBand.astro
│   └── pages/
│       ├── index.astro         Homepage
│       ├── newsroom/
│       │   ├── index.astro     Listing with filters
│       │   └── [slug].astro    Article detail
│       ├── careers.astro       Job listings with filters
│       ├── investors.astro     Chips + funding table
│       ├── partners.astro      Spotlight + filterable grid
│       ├── ir-room.astro       KPI band + document list
│       ├── contact.astro
│       ├── who/
│       │   ├── about.astro
│       │   ├── brands.astro    Brand portfolio
│       │   ├── leadership.astro
│       │   ├── offices.astro
│       │   └── dreamus.astro
│       └── what/
│           └── [slug].astro    Platforms + business units (single template)
├── public/
│   ├── admin/
│   │   ├── index.html          Sveltia CMS entry
│   │   └── config.yml          CMS schema for 13 collections
│   ├── assets/
│   │   ├── styles.css          Global stylesheet (from legacy site)
│   │   ├── scroll.js           Scroll reveal animations (legacy)
│   │   └── bmf-emblem.png
│   └── uploads/                CMS-uploaded images (per-collection folders)
├── api/
│   └── auth/
│       └── github.ts           Vercel serverless OAuth proxy
├── docs/
│   └── cms-editor-guide.md     Non-technical editor guide
└── scripts/                    Migration helpers (optional)
```

---

## Local development

```bash
cd site-v2
npm install
npm run dev          # http://localhost:4321
```

### Local CMS editing (optional)

Sveltia CMS has a proxy server mode that lets you edit content without GitHub — files write directly to disk:

```bash
npx @sveltia/cms-proxy-server   # keep running in separate terminal
npm run dev
# Open http://localhost:4321/admin — it auto-connects to the proxy
```

---

## Deployment to Vercel

### 1. Push this directory to GitHub

```bash
cd site-v2
git init
git add .
git commit -m "feat: bootstrap Astro + Sveltia CMS"
git remote add origin https://github.com/bemyfriends/bmf-site.git
git push -u origin main
```

### 2. Create a GitHub OAuth App

1. Go to **GitHub → Settings → Developer Settings → OAuth Apps → New OAuth App**
2. Fill in:
   - **Application name**: `bemyfriends CMS`
   - **Homepage URL**: `https://bmf-preview.vercel.app`
   - **Authorization callback URL**: `https://bmf-preview.vercel.app/api/auth/github/callback`
3. Copy the **Client ID** and generate a **Client Secret**.

### 3. Set Vercel environment variables

On the Vercel project dashboard → **Settings → Environment Variables**:

| Name                  | Value                              |
|-----------------------|------------------------------------|
| `GITHUB_CLIENT_ID`     | (from OAuth App)                   |
| `GITHUB_CLIENT_SECRET` | (from OAuth App)                   |
| `GITHUB_SCOPE`         | `repo,user` (default, optional)    |

### 4. Update `public/admin/config.yml` → `backend.repo`

Replace `bemyfriends/bmf-site` with your actual `owner/repo`.

### 5. Change Vercel project root directory

**Vercel Project → Settings → General → Root Directory** → `site-v2`

### 6. Deploy

Vercel auto-deploys on `git push origin main`. Or manually:

```bash
vercel --prod
```

### 7. Verify

- `https://bmf-preview.vercel.app/` — Home page loads
- `https://bmf-preview.vercel.app/admin` — Sveltia CMS login screen
- Click "Login with GitHub" → GitHub OAuth flow → editor UI appears
- Edit a news article → **Publish** → GitHub commit fires → Vercel rebuilds in ~1-2 min

---

## Content workflow

1. **Editor** logs in at `/admin` with their GitHub account (must be a collaborator on the repo).
2. Chooses a collection (News, Jobs, Partners, etc.) and creates/edits entries.
3. Clicks **Publish** → Sveltia commits a `.md` file to `main` via GitHub API.
4. Vercel webhook detects the push → runs `astro build` → deploys.
5. Site reflects the change within ~1-2 minutes.

See `docs/cms-editor-guide.md` for the non-technical editor walkthrough.

---

## Migrating remaining pages

This scaffold ships the high-priority CMS-driven pages.
Remaining pages from the legacy site (still static in `../site/`):

- `what/bbd.html` — covered by `/what/bbd` (driven from `business-units` collection)
- `what/bstage.html`, `bstage-plus.html`, `bstage-fan.html` — covered by `/what/[slug]` (from `platforms`)
- `what/commerce.html`, `ads.html`, `ai.html` — covered by `/what/[slug]` (from `business-units`)

All these are generated from the two shared templates. To customize a specific one further (e.g. bstage landing with custom sections), copy `[slug].astro` to `bstage.astro` and elaborate.

---

## Adding a language

1. Create content files under `src/content/{collection}/{slug}.{lang}.md` (e.g. `news/2026-lck.en.md`).
2. Update `astro.config.mjs` `i18n.locales` if you add new ones.
3. Build — Astro generates per-locale routes automatically.

---

## Troubleshooting

| Problem | Fix |
|---------|-----|
| "Invalid OAuth state" on login | Clear cookies, retry. Check `GITHUB_CLIENT_SECRET` is correct in Vercel env. |
| "Repository not found" in CMS | Verify `backend.repo` in `public/admin/config.yml` matches your actual `owner/repo`. |
| CMS loads but can't publish | Check GitHub OAuth App scope includes `repo`. User must be a collaborator. |
| Build fails on Astro Content validation | Check `src/content.config.ts` Zod schema vs. the Markdown frontmatter. |
| Images not showing | Confirm images are in `public/uploads/...` and paths in frontmatter are absolute (start with `/uploads/...`). |
