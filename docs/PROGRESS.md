# Tally (`Tallyy`) — Build Progress & Next Steps

Last updated: **2026-12-17**

---

## Completed & Verified

- [x] **Product, Backend & v1.0 Scope Locked:** Finalized `PRODUCT.md`, `DESIGN.md`, `docs/product_spec.md`, `docs/DECISIONS.md`, and `docs/RELEASE_ROADMAP.md` (Supabase + Vercel Next.js 15 + Gemini 2.5 Flash + RevenueCat + AdMob; v1.0 Auth = Apple + Google + Email Code; v1.0 Exports = Client Web Bill PDF + Pro Tax CSV).
- [x] **Interactive Front-End Workbench:** Polished Forest Craft prototype (`docs/interactive_mockup.html`).
- [x] **Monorepo & Tooling:** Turborepo + `pnpm@12.23.0` + TypeScript 5.9 + Expo SDK 58 + Next.js 15 + Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`).
- [x] **Agent Skills Installed:** `impeccable@4.12.0` (`.agent/skills/impeccable/`) and all 26 official `expo/skills` (`.agents/skills/`).
- [x] **Deterministic Ledger Engine (`packages/ledger`):**
  - Zod schemas, integer-cents calculator, transparent-by-default changeable markup fee (`materialsMarkupFeeCents`), per-category tax, double-tax & math-mismatch clarification rules.
  - Verified with `pnpm --filter @tally/ledger test` (**3/3 passing**).
- [x] **Small AI Agent Package (`packages/agent`):**
  - Gemini Flash-class system prompts + structured receipt & voice/text parsing wrapper (`TallySmallAgent`).
- [x] **Production Forest Client Web Bill & Legal Pages (`apps/web` — Next.js 15):**
  - Forest Light/Dark design tokens & `@media print` invoice stylesheet (`src/app/globals.css`).
  - Interactive Client Web Bill (`src/components/client-bill-view.tsx` + `src/app/b/[token]/page.tsx`) supporting Pro Forest Studio vs. Free Utility (`?tier=free|pro`), `Licensed & Insured` + license pills, exact receipt-cost Materials + always-disclosed `Materials Markup Fee (X%)`, tap-to-zoom Store Receipt & Before/After Work Photo lightbox modal, Venmo / Copy Zelle / Cash App / Check strip, mandatory external payment verification disclaimer, Print / Save PDF button, and optional user-authored Thank-You Note.
  - App Store-required legal & support pages (`/privacy`, `/terms`, `/support`) plus preview directory (`/`).
  - Verified with `pnpm --filter @tally/web build` (clean Next.js 15 production build).
- [x] **Standalone Mobile App UI & Complete v1.0 CRUD (`apps/mobile` — Expo SDK 58):**
  - Forest Light/Dark tokens (`src/theme/`), cross-platform native icons (`src/components/AppIcon.tsx` — SF Symbols via `expo-symbols` on iOS, 1.75px-stroke SVGs via `react-native-svg` on Android/Web), live `@tally/ledger`-powered store (`src/state/AppStore.tsx`), and SQLite session persistence (`src/db/session.ts`).
  - Login & 2-Step Onboarding (`app/auth/index.tsx` — Apple, Google, Email Code; optional Contact Phone; `Other` trade; `$15/$25/$55/$100` rate presets + stepper; multi-bubble License input; zero-fee handles; 5-day no-card Pro trial).
  - Top 3-tab navigation (`Jobs | Clients | Account`, with `Plan & Account | Business Settings`, `Export Pro Tax CSV`, and mandatory destructive `Delete Account` confirmation inside Account).
  - Jobs Dashboard with `+ New Job` modal sheet, Overall Monthly Net Take-Home Cockpit + Per-Job Margin strips + Capture Dock (Single Scan Free / Batch Pro).
  - Job Workspace (`Stream | Agent | Live Bill`) with live Job Timer, changeable transparent Markup % controls, 1-tap item exclusion, full `Add / Edit / Delete Line Item` modal, `Record Payment / Deposit` modal + recorded payments ledger, Client vs. Profit View, and Multimodal Agent Chat bar (Camera + Mic + Text).
  - Verified with `pnpm typecheck` (**4/4 packages passing**) and tested on physical iPhone via Expo Go SDK 58.

---

## Currently Stubbed / Preview Mode (Track B — Live Cloud & Hardware Wiring)

1. **Auth & Cloud Sync (`apps/mobile/src/lib/supabase.ts`):** Ready for Supabase Auth once `EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY` are added to `.env`; currently runs in local Preview Auth Mode.
2. **Hardware Capture & Offline SQLite (`apps/mobile`):** `Snap Receipt`, `Batch`, `Work Photo`, and `Mic` currently simulate extracted items in `AppStore.tsx` — next up is real `expo-camera`, `expo-audio`, image compression, and full SQLite table persistence (`jobs`, `evidence`, `line_items`, `payments`, `upload_queue`).
3. **Cloud AI Ingestion (`apps/web/src/app/api/agent/process/route.ts`):** Endpoint scaffolded; needs live Supabase Storage media fetch, `TallySmallAgent` (`gemini-2.5-flash`) call, DB commit, and `agent_audit_log` Undo persistence.
4. **Live Client Bill Lookup & PDF (`apps/web`):** `/b/[token]` currently renders deterministic demo data via `@tally/ledger`; needs live Supabase lookup by `share_token`, `bill_views` tracking, and server-rendered PDF export (`/api/bills/[token]/pdf`).

---

## Next Engineering Milestones

1. **Track B — Live Supabase + Hardware Capture + Gemini Flash Agent:**
   Provision Supabase project, apply `0001_initial_schema.sql`, configure `.env`, wire Apple/Google/Email Supabase Auth, real `expo-camera` (single-scan Free + multi-shot `Batch` Pro) & `expo-audio`, full local SQLite persistence + offline upload queue, and live `POST /api/agent/process` calling `@tally/agent` (`gemini-2.5-flash`).
2. **Track C — Live Web Bill Data, Subscriptions, Ads & Store Release:**
   Connect `/b/[token]` to live Supabase data + `bill_views` + server PDF export, wire RevenueCat (App Store / Play Store subscriptions after 5-day no-card trial) + Google AdMob worker-only Free banner, run EAS Build (`preview` -> TestFlight & Play Internal Testing), and submit to App Store / Play Store.
