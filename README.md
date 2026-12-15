# ATAL PROPERTIES — Phase 1 MVP

د خپل خوب کور پیدا کړئ · Find Your Dream Property
Bilingual (Pashto RTL default / English LTR, Dari-ready) real-estate platform for Afghanistan.
Plan: `../ATAL-PROPERTIES-MASTER-PLAN.md` · Locations: `lib/afghanistan-locations.json` (34 provinces, 403 districts).

## Stack
Next.js 15 (App Router) · React 19 · TypeScript · Tailwind CSS 4 · Supabase (Auth/Postgres/Storage) · PWA.

## Run
```bash
npm install
cp .env.example .env.local   # fill Supabase values (optional for preview)
npm run dev
```
Without Supabase env vars the app runs in **preview/demo mode**: clearly-labeled
sample listings (نمونه / Sample), localStorage draft/favorites/demo account
(use an email containing `admin` to preview the admin panel). Samples are never
presented as real listings.

## Connect Supabase (production)
1. His 2 free Supabase projects are used → run `supabase/schema.sql` inside the
   **ATAL CODE ACADEMY** project (all tables are `ap_`-prefixed, no clash), or in a new project.
2. The SQL also creates the public `ap-media` storage bucket + policies.
3. Create Ilhamuddin's auth user (Authentication → Users → Add user), then:
   `update public.ap_profiles set role='super_admin' where email='ilhamuddinatal@gmail.com';`
4. Set env vars in Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   (publishable key), `NEXT_PUBLIC_SITE_URL`.
5. New listings start as `pending`; only admin approval makes them `active`/public (RLS-enforced).

## Routes
`/[ps|en]` home · `/properties` search+filters · `/properties/[id]` details ·
`/add` 7-step wizard · `/login` `/register` `/profile` `/favorites` `/admin` ·
`/manifest.webmanifest` `/sitemap.xml` `/robots.txt` `/app-icon/[size]`

## Phase 2/3 (not in MVP, by design)
In-app chat, OTP, map search, reviews, saved searches, comparison, featured/ads,
subscriptions, payments (manual HesabPay first), Dari.

Live: https://atal-properties.vercel.app
