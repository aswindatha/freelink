# FreeLink

**Shorten links. Own your data. Free forever.**

FreeLink is a free, open-source, privacy-first alternative to Bitly. It gives you a clean short link, a millisecond redirect engine running on the Edge, and a personal analytics dashboard with clicks by day, country, device, and referrer — without ever storing an IP address.

Built with Next.js 15 (App Router) + Supabase, and designed to deploy for $0 on Vercel Hobby and Supabase Free.

[![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth-3ecf8e?logo=supabase&logoColor=white)](https://supabase.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](./LICENSE)

---

## Features

- **Instant short links** — six-character codes from `nanoid`, or your own custom alias.
- **Login-required ownership** — every link belongs to exactly one account, so analytics are private by construction.
- **Edge redirect engine** — `app/[code]/route.ts` runs on `runtime = 'edge'` and resolves links globally.
- **Fire-and-forget analytics** — clicks are logged with Next.js `after()`, which runs *after* the 302 is sent. The redirect never waits on a database insert.
- **Privacy-first click data** — country from `x-vercel-ip-country` / `cf-ipcountry`, device from the user-agent, referrer truncated to 255 chars. **No IP addresses, no cookies, no fingerprinting.**
- **Dashboard** — total links, total clicks, average clicks per link, and a responsive table of every link with instant client-side search and Active/Paused filtering.
- **Per-link analytics** — 7-day Recharts bar chart, top 5 countries, device breakdown, and top referrer domains.
- **Pause & resume links** — toggle `is_active` from the analytics page. Paused links immediately return the 404 page while keeping their click history intact.
- **Row Level Security** — Postgres RLS policies restrict every read and write to the owning user. Click inserts are service-role only.
- **Supabase Auth** — email/password with optional email confirmation, password reset via secure email link, SSR session refresh via `@supabase/ssr`, and protected `/dashboard` routes.
- **Polished UI** — Tailwind CSS + shadcn/ui components, fully responsive, light/dark friendly.
- **MIT licensed** — fork it, audit it, self-host it.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 App Router, React 19, TypeScript (strict) |
| Styling | Tailwind CSS 3, shadcn/ui (Button, Card, Input, Table, Dialog, Badge, Chart) |
| Charts | Recharts 2 |
| Icons | lucide-react |
| Data & Auth | Supabase (Postgres, Supabase Auth) with `@supabase/ssr` |
| Redirect | Next.js Edge Runtime + `@supabase/supabase-js` service-role client |
| Toasts | Sonner |
| Hosting | Vercel Hobby |

## How it works

```mermaid
flowchart LR
    A[Visitor clicks short link] --> B["/[code] Edge Route"]
    B --> C{Lookup code<br/>service role}
    C -- found & active --> D[302 Redirect]
    C -- missing/inactive --> E[404 page]
    D -. after response .-> F[(Insert click:<br/>country, device, referrer)]
    G[Dashboard] --> H[Supabase RLS:<br/>owner-only rows]
```

1. A visitor requests `https://your-domain.com/abc123`.
2. The Edge route validates the slug, looks it up with a per-request service-role client (no cookie/auth parsing), and immediately returns a `302`.
3. `after()` inserts the click row once the response has been sent. It records country, device type, referrer, and timestamp only.
4. The dashboard reads links and aggregated analytics through the user's session and RLS.

## Quick start

### 1. Clone and install

```bash
git clone <your-fork-url> freelink
cd freelink
npm install
```

### 2. Create a Supabase project

1. Go to [database.new](https://database.new) and create a free project.
2. Open **SQL Editor → New query**, paste the entire contents of [`supabase/schema.sql`](./supabase/schema.sql), and run it.
3. Open **Authentication → Providers → Email** and make sure Email is enabled. You can leave **Confirm email** on (recommended) or off for local testing.
4. Open **Authentication → URL Configuration**:
   - **Site URL:** `http://localhost:3000` for development.
   - **Redirect URLs:** add `http://localhost:3000/auth/callback`, plus `https://your-domain.vercel.app/auth/callback` when you deploy. The same `/auth/callback` entry also serves the password-recovery redirect, so no extra URL is needed for reset links.

### 3. Configure environment variables

```bash
cp .env.example .env.local
```

| Variable | Where to find it | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API | Safe to expose |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API | Safe to expose (RLS protects data) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API | **Server-only. Bypasses RLS. Never expose or commit it.** |
| `NEXT_PUBLIC_APP_URL` | Optional | Canonical origin for short links and auth redirects. Falls back to the request origin. |

### 4. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), create an account, and shorten your first link.

### 5. Verify RLS (recommended)

`supabase/rls-test.sql` proves that one user cannot read, update, or delete another user's links, cannot see their clicks, and cannot insert clicks. It runs in a rolled-back transaction.

1. Create two confirmed users in **Authentication → Users**.
2. Copy their UUIDs into the two placeholders at the top of the script.
3. Run it in the SQL Editor. A `RLS PASS` notice means every policy behaved correctly; any failure raises an exception.

## Deploy to Vercel (free)

1. Push the repository to GitHub.
2. In [Vercel](https://vercel.com/new), import the repo. Next.js is auto-detected; `vercel.json` simply pins the framework.
3. Add the environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `NEXT_PUBLIC_APP_URL` (e.g. `https://your-app.vercel.app`)
4. Deploy.
5. Back in Supabase **Authentication → URL Configuration**, set the Site URL to your Vercel domain and add `https://your-app.vercel.app/auth/callback` as a redirect URL.
6. Open your deployment, sign up, and shorten a link. The `/dashboard` route is protected and the `/[code]` route runs on the Edge.

### Free tier notes

- **Supabase Free:** 500 MB database, 50,000 monthly active users, unlimited API requests. Thousands of links and clicks fit comfortably; clicks are a few dozen bytes each.
- **Vercel Hobby:** 100 GB bandwidth/month and generous Edge request limits. Suitable for personal projects and small teams.
- No paid add-ons, cron jobs, or background workers are required.

## Project structure

```text
freelink/
├── app/
│   ├── layout.tsx                 # Root layout, metadata, Navbar/Footer, toasts
│   ├── page.tsx                   # Landing page + shortening form
│   ├── globals.css                # Tailwind layers + shadcn CSS variables
│   ├── icon.svg                   # Favicon
│   ├── error.tsx                  # Route error boundary
│   ├── not-found.tsx              # 404 page
│   ├── login/page.tsx             # Sign in
│   ├── signup/page.tsx            # Sign up
│   ├── forgot-password/page.tsx   # Request a password-reset link
│   ├── reset-password/page.tsx    # Set a new password (session-guarded)
│   ├── auth/callback/route.ts     # Supabase PKCE code exchange
│   ├── robots.ts                  # /robots.txt (privacy-aware)
│   ├── sitemap.ts                 # /sitemap.xml (public pages only)
│   ├── opengraph-image.tsx        # 1200×630 social share image (next/og)
│   ├── dashboard/
│   │   ├── page.tsx               # Link table + stats (search + status filter)
│   │   ├── loading.tsx            # Skeleton
│   │   └── links/[id]/
│   │       ├── page.tsx           # Per-link analytics
│   │       └── loading.tsx        # Skeleton
│   └── [code]/route.ts            # Edge redirect engine
├── components/
│   ├── ui/                        # shadcn/ui primitives + Chart
│   ├── ShortenForm.tsx
│   ├── LinkTable.tsx
│   ├── AnalyticsChart.tsx
│   ├── Navbar.tsx
│   ├── Footer.tsx
│   ├── AuthForm.tsx
│   ├── ForgotPasswordForm.tsx
│   ├── ResetPasswordForm.tsx
│   ├── CreateLinkButton.tsx
│   ├── LinkStatusToggle.tsx
│   ├── DeleteLinkButton.tsx
│   ├── CopyButton.tsx
│   └── Logo.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts              # Browser client
│   │   ├── server.ts              # Server client (cookies)
│   │   └── middleware.ts          # Session refresh + route guard
│   ├── actions/
│   │   ├── links.ts               # createLink / setLinkActive / deleteLink
│   │   └── auth.ts                # signOut
│   ├── analytics.ts               # 7-day UTC bucketing
│   ├── site.ts                    # Canonical origin for SEO metadata
│   ├── database.types.ts          # Supabase types
│   ├── types.ts
│   └── utils.ts
├── supabase/
│   ├── schema.sql                 # Tables, indexes, RLS, RPCs
│   └── rls-test.sql               # Ownership isolation tests
├── middleware.ts                  # Scoped to /dashboard, /login, /signup
├── next.config.js
├── vercel.json
├── tailwind.config.ts
├── tsconfig.json
├── LICENSE
└── README.md
```

## Database schema

| Table | Purpose |
| --- | --- |
| `links` | `id`, `user_id`, unique `code`, `destination_url`, `is_active`, `created_at` |
| `clicks` | `id`, `link_id`, `country`, `device_type`, `referrer`, `created_at` — **no IP column exists by design** |

Two SQL functions power the dashboard without over-fetching:

- `link_click_counts()` — per-link click totals for the signed-in user (RLS enforced).
- `link_analytics(p_link_id)` — a single JSON document with the 7-day daily series, top 5 countries, device counts, and total. It is `security invoker`, so a non-owner gets zeros.

### RLS summary

| Table | anon | authenticated | service role |
| --- | --- | --- | --- |
| `links` | no access | full CRUD on own rows only | full |
| `clicks` | no access | `SELECT` on clicks of own links only | full (insert path) |

There is deliberately **no insert policy on `clicks`** for the API roles, so analytics cannot be forged from a browser session.

## Scripts

```bash
npm run dev        # local dev server
npm run build      # production build
npm run start      # run the production build
npm run lint       # ESLint (next/core-web-vitals)
npm run typecheck  # tsc --noEmit
```

## Privacy

- No IP addresses are read or stored.
- No cookies are set on the redirect path.
- No user-agent strings are stored — only a coarse `mobile` / `tablet` / `desktop` classification.
- Referrers are truncated to 255 characters.
- Country comes from infrastructure headers provided by Vercel/Cloudflare. If absent, `XX` (unknown) is stored.
- Clicks are readable only by the owner of the link, enforced by Postgres RLS.

## Security notes

- The service-role key is used **only** inside the Edge route and is never sent to the browser.
- Destinations are validated to `http:`/`https:` at creation time *and again* at redirect time, preventing `javascript:` or `data:` redirects even if a row is tampered with directly.
- Aliases are validated (`3–32` chars, `A–Z a–z 0–9 _ -`) and application-reserved slugs (`login`, `dashboard`, `api`, …) are rejected.
- User ownership is checked by both the server action and RLS (`eq("user_id", user.id)` plus policies).
- Auth middleware is scoped to `/dashboard`, `/login`, and `/signup` only, keeping the redirect path fast.
- Short codes are case-sensitive and checked against a unique index; generated codes retry up to three times on collision.
- Every response carries `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security` headers (set in `next.config.js`).
- SEO is privacy-aware: `app/robots.ts` disallows `/dashboard`, `/login`, `/signup`, and `/auth`; `app/sitemap.ts` lists only the public landing page; user short links always send `x-robots-tag: noindex`.

## Troubleshooting

**A short link returns the 404 page.**
Confirm `supabase/schema.sql` ran, the link exists and `is_active = true`, and `SUPABASE_SERVICE_ROLE_KEY` is set in the deployment environment (Redeploy after adding it).

**Sign-up email points to localhost.**
Update Supabase **Authentication → URL Configuration** (Site URL and redirect allow-list) and set `NEXT_PUBLIC_APP_URL` to your production origin.

**`/dashboard` redirects to `/login` repeatedly.**
Check that `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are available to the middleware (they must be present at build/runtime on Vercel), and that cookies are allowed for your domain.

**Analytics cards show zero after clicking a link.**
The click insert is fire-and-forget via `after()`. Check the Edge function logs for `Click logging failed` — usually a missing service-role key or the schema not being applied.

**`function public.link_analytics(uuid) does not exist`.**
Re-run `supabase/schema.sql`; the dashboard RPCs are defined at the bottom.

## Non-goals (deliberately out of scope)

Custom domains, teams/organizations, link expiry, QR codes, billing tiers, and server-side cron jobs are intentionally not part of this MVP. Link expiry is the natural first stretch goal.

## Contributing

Issues and pull requests are welcome. Please run `npm run typecheck`, `npm run lint`, and `npm run build` before opening a PR. Keep the privacy guarantees intact: no IP storage, no third-party analytics scripts, and no client-side service-role access.

## License

[MIT](./LICENSE) © FreeLink contributors
