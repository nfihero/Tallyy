# Tally (`Tallyy`) — Build Progress & Next Steps

Last updated: **2026-12-03**

---

## Completed & Verified

- [x] **Product & Design Specification:** Locked v1 blueprint (`PRODUCT.md`, `DESIGN.md`, `docs/product_spec.md`, `docs/DECISIONS.md`).
- [x] **Interactive Front-End Workbench:** Polished Forest Craft prototype (`docs/interactive_mockup.html`).
- [x] **Monorepo & Tooling:** Turborepo + `pnpm@12.23.0` + TypeScript 5.9 + Expo SDK 58 + Next.js 15 + Supabase SQL schema (`supabase/migrations/0001_initial_schema.sql`).
- [x] **Agent Skills Installed:** `impeccable@4.12.0` (`.agent/skills/impeccable/`) and all 26 official `expo/skills` (`.agents/skills/`).
- [x] **Deterministic Ledger Engine (`packages/ledger`):**
  - Zod schemas, integer-cents calculator, transparent-by-default changeable markup fee (`materialsMarkupFeeCents`), per-category tax, double-tax & math-mismatch clarification rules.
  - Verified with `pnpm --filter @tally/ledger test` (**3/3 passing**).
- [x] **Small AI Agent Package (`packages/agent`):**
  - Gemini Flash-class system prompts + structured receipt & voice/text parsing wrapper (`TallySmallAgent`).
- [x] **Standalone Mobile App UI (`apps/mobile` — Expo SDK 58):**
  - Forest Light/Dark tokens (`src/theme/`), live `@tally/ledger`-powered store (`src/state/AppStore.tsx`), and SQLite session persistence (`src/db/session.ts`).
  - Login & 2-Step Onboarding (`app/auth/index.tsx` — Apple, Google, Phone OTP, Email; `Other` trade; `$15/$25/$55/$100` rate presets + stepper; multi-bubble License input; zero-fee handles; 5-day no-card Pro trial).
  - Top 3-tab navigation (`Jobs | Clients | Account`, with `Plan & Account | Business Settings` inside Account).
  - Jobs Dashboard with Overall Monthly Net Take-Home Cockpit + Per-Job Margin strips + Capture Dock (Single Scan Free / Batch Pro).
  - Job Workspace (`Stream | Agent | Bill`) with live Job Timer, changeable transparent Markup % controls, 1-tap item exclusion, Client vs. Profit View, and Multimodal Agent Chat bar (Cam + Mic + Text).
  - Verified with `pnpm typecheck` (**4/4 packages passing**) and tested on physical iPhone via Expo Go SDK 58.

---

## Currently Stubbed / Preview Mode (Not Yet Wired to Live External Services)

1. **Auth (`apps/mobile/src/lib/supabase.ts`):** Ready for Supabase Auth once `EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY` are added to `.env`; currently runs in Preview Auth Mode.
2. **Hardware Capture (`apps/mobile`):** `Snap Receipt`, `Batch`, `Work Photo`, and `Mic` currently simulate extracted items in `AppStore.tsx` — need real `expo-camera`, `expo-audio` / audio recorder, image compression, and local SQLite persistence (`apps/mobile/src/db/schema.ts`).
3. **Cloud AI Ingestion (`apps/web/src/app/api/agent/process/route.ts`):** Endpoint scaffolded; needs Supabase Storage media fetch, `TallySmallAgent` call, DB commit, and `agent_audit_log` Undo persistence.
4. **Client Web Bill (`apps/web/src/app/b/[token]/page.tsx`):** Currently renders demo data via `@tally/ledger`; needs full Forest Craft Free vs. Pro Studio styling, tap-to-zoom proof modal, zero-fee payment deep links, live Supabase lookup by `share_token`, `bill_views` tracking, and Playwright PDF export (`/api/bills/[token]/pdf`).
5. **Vector Icon Upgrade in `apps/mobile`:** Replace text button labels (`Cam`, `Mic`, `+`, `−`) with `lucide-react-native` / SF Symbols (`expo-symbols`) per `DESIGN.md`.

---

## Recommended Next Engineering Milestones

1. **Milestone A — Polish Client Web Bill (`apps/web/src/app/b/[token]/page.tsx`):**
   Build the production Forest Free Utility vs. Pro Studio bill UI, tap-to-zoom receipt/work photo modal, zero-fee payment deep links (Venmo, Zelle copy, Cash App, Check), explicit `Materials Markup Fee` row, and mandatory buyer/seller payment disclaimer.
2. **Milestone B — Wire Real Mobile Hardware & Local SQLite Persistence (`apps/mobile`):**
   Connect `expo-camera` (single-scan Free + multi-shot `Batch` Pro), real voice recording, vector icons (`expo-symbols` / `lucide-react-native`), and full local SQLite persistence for Jobs, Evidence, Line Items, and the offline `upload_queue`.
3. **Milestone C — Connect Supabase Backend & Live Gemini Flash Agent:**
   Provision Supabase project, apply `0001_initial_schema.sql`, configure `.env`, wire live Auth + Storage uploads + `POST /api/agent/process` calling `@tally/agent` (`gemini-2.5-flash`) + deterministic clarification cards.
4. **Milestone D — PDF Export, Subscriptions & Beta Polish:**
   Implement matching HTML-to-PDF export, wire RevenueCat / App Store & Google Play subscriptions (after 5-day no-card trial), and run an Impeccable audit on iOS Simulator & Android Emulator (Light + Dark Mode + Dynamic Type).
