You are an expert full-stack engineer. Build a complete, production-ready, open-source URL shortener with analytics (a Bitly alternative). The app must be deployable for free on Vercel using Supabase for the database and authentication. It should be a full-stack application with a public shortening interface, a user dashboard, and a high-performance redirect engine.

work this in bitly_dope folder

## 1. Project Overview
- Name: "FreeLink" (or another clean, open-source-sounding name).
- Core value: Users can shorten long URLs, get a clean short link, and view basic click analytics (country, device, referrer) from a personal dashboard. No IP addresses are stored (privacy-first).
- Target: Individuals and small teams who want a free, open-source, self-hostable alternative to Bitly.
- License: MIT (include a LICENSE file).

## 2. Tech Stack (Non-Negotiable)
- Framework: Next.js 14/15 with App Router.
- Language: TypeScript.
- Styling: Tailwind CSS + shadcn/ui (Button, Card, Input, Table, Dialog, Badge, Chart).
- Database & Auth: Supabase (PostgreSQL + Supabase Auth). Use the `@supabase/ssr` package for server-side auth helpers.
- Redirect Engine: Next.js **Edge Runtime** (`export const runtime = 'edge'`) for the `/[code]` route. This ensures millisecond redirects globally.
- Analytics: Log clicks asynchronously (fire-and-forget) so the redirect is not delayed. Extract geo data from hosting headers (`x-vercel-ip-country` or `cf-ipcountry`).
- Charts: Recharts (for the click analytics bar chart).
- Icons: `lucide-react`.
- Deployment: Vercel (free Hobby tier is sufficient for this scope). Include a `vercel.json` if needed, but rely on Vercel’s auto-detection for Next.js.

## 3. Core Features (MVP — Must Build All)
1. **Public Landing Page (`/`)**
   - Hero section: "Shorten links. Own your data. Free forever."
   - A simple form: paste a long URL, optionally provide a custom alias (slug), and click "Shorten".
   - If the user is not logged in, the link is still shortened (anonymous), but the dashboard is unavailable. (Alternatively, require login for all shortening to simplify the MVP—choose login-required to keep the analytics ownership clean.)
   - Display the generated short link with a "Copy" button.

2. **Authentication**
   - Supabase Auth with email/password (magic link optional).
   - A `/login` page and a `/signup` page.
   - Protect the `/dashboard` route; redirect unauthenticated users to `/login`.

3. **User Dashboard (`/dashboard`)**
   - A table listing all links created by the logged-in user.
   - Columns: Short Code, Destination URL (truncated), Clicks (total), Created At, Actions (Copy, Delete, View Analytics).
   - A "Create New Link" button that opens a dialog or navigates to a form.
   - Summary stat cards at the top: Total Links, Total Clicks.

4. **Link Detail / Analytics Page (`/dashboard/links/[id]`)**
   - Show the full destination URL, short link, and creation date.
   - A bar chart (Recharts) showing clicks over the last 7 days.
   - A breakdown of clicks by:
     - Country (top 5)
     - Device type (mobile, desktop, tablet)
   - A button to delete the link.

5. **Redirect Engine (`/[code]`)**
   - This route must use `export const runtime = 'edge'`.
   - Look up the `code` in Supabase.
   - If found and active, return a `302` redirect to the `destination_url`.
   - If not found, return a 404 page.
   - Log the click asynchronously: insert a row into a `clicks` table with `link_id`, `country`, `device_type`, `referrer`, and `created_at`. **Do not await this insert**; fire it and return the redirect immediately.

6. **Privacy Banner**
   - A footer note: "We do not store IP addresses. Analytics are aggregated and privacy-friendly."

## 4. Non-Goals (Do NOT Build These)
- No custom domains in the MVP (use the Vercel-provided subdomain).
- No team/organization features (single-user ownership only).
- No link expiry in the MVP (add it as a stretch goal if time permits).
- No QR code generation in the MVP.
- No billing or subscription tiers.
- No server-side cron jobs or background workers.

## 5. Database Schema (Supabase SQL)
Generate a `supabase/schema.sql` file with the following tables and Row Level Security (RLS) policies:

```sql
-- Links table
create table links (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  code text unique not null, -- the short slug
  destination_url text not null,
  is_active boolean default true,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- Clicks table (no IP addresses)
create table clicks (
  id uuid default gen_random_uuid() primary key,
  link_id uuid references links(id) on delete cascade not null,
  country text, -- e.g., "US" from headers
  device_type text, -- "mobile", "desktop", "tablet"
  referrer text,
  created_at timestamp with time zone default timezone('utc'::text, now())
);

-- RLS: Users can only see and manage their own links
alter table links enable row level security;
create policy "Users can manage their own links"
  on links for all
  using (auth.uid() = user_id);

-- RLS: Clicks are readable by the link owner, but inserts happen via the service role (edge function)
alter table clicks enable row level security;
create policy "Users can view clicks for their own links"
  on clicks for select
  using (exists (
    select 1 from links where links.id = clicks.link_id and links.user_id = auth.uid()
  ));
6. File Structure (Generate This Exactly)
text
freelink/
├── app/
│   ├── layout.tsx
│   ├── page.tsx (landing + shortening form)
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   ├── dashboard/
│   │   ├── page.tsx (link table)
│   │   └── links/[id]/page.tsx (analytics)
│   └── [code]/route.ts (Edge redirect)
├── components/
│   ├── ui/ (shadcn components)
│   ├── ShortenForm.tsx
│   ├── LinkTable.tsx
│   ├── AnalyticsChart.tsx
│   └── Navbar.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts
│   │   ├── server.ts
│   │   └── middleware.ts
│   └── utils.ts
├── supabase/
│   └── schema.sql
├── next.config.js
├── vercel.json
├── package.json
├── tsconfig.json
├── LICENSE (MIT)
└── README.md (with Supabase and Vercel setup instructions)
7. Implementation Details
Short code generation: Use nanoid (6 characters, alphanumeric) on the server when creating a link. Check for collisions and retry up to 3 times.

Edge redirect: In app/[code]/route.ts, use createClient from @supabase/supabase-js (not the SSR client) with the service role key for the lookup and async insert. This avoids auth overhead in the redirect path.

Device detection: Parse the user-agent header to determine device_type (simple regex for "Mobile", "Tablet", otherwise "Desktop").

Geo data: Read request.headers.get('x-vercel-ip-country') or request.headers.get('cf-ipcountry'). Fallback to 'XX' if not present.

Referrer: Use request.headers.get('referer') and truncate to 255 characters.

Auth middleware: Use Supabase’s createMiddlewareClient to refresh sessions and protect /dashboard routes.

Charts: Use Recharts BarChart to render clicks per day. Aggregate data in a server component or a Supabase RPC function if needed.

Error handling: Toast notifications for failed link creation, invalid URLs, and duplicate aliases.

8. Deployment Instructions (Include in README)
Supabase: Create a free project, run supabase/schema.sql in the SQL editor, and copy the Project URL and anon key into .env.local.

Vercel: Push to GitHub, import the repo into Vercel, and add the Supabase environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY). Deploy.

Free tier notes: Supabase free tier includes 500 MB database and 50,000 monthly active users. Vercel Hobby tier includes 100 GB bandwidth. This stack is sufficient for thousands of links and clicks before any paid upgrade is needed.

9. Quality Bar
The app must compile with zero TypeScript errors.

The redirect must be fast (Edge runtime).

The dashboard must be responsive and clean.

RLS policies must be tested (users cannot see each other’s links).

The code must be ready to be open-sourced under MIT.

Generate the complete codebase file by file. Start with package.json, then the Supabase schema, then the app directory, then components, then lib, then the README. Do not skip any file.