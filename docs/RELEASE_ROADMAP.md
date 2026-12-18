# Tally (`Tallyy`) — Current Build State to Full Production Release Roadmap

> **Goal:** Take Tally from today's verified **Expo SDK 58.1.4 + `@tally/ledger` interactive UI prototype** to a live, revenue-ready **v1.0 production release** on the **iOS App Store**, **Google Play Store**, and **Production Web (`tally.app/b/[token]`)**.

---

## 1. Current Build State (Ground Truth Audit)

| Subsystem | Current State | Production Readiness | Key Gaps to Close |
| :--- | :--- | :--- | :--- |
| **Monorepo & Toolchain** | Turborepo, `pnpm@12.23.0`, Expo `58.1.4`, RN `0.88.2`, Next.js `15.5`, `pnpm typecheck` 4/4 green | **90%** | Add CI workflow (GitHub Actions: typecheck + Vitest + Next build), add `eas.json` |
| **Deterministic Math (`@tally/ledger`)** | Integer-cents math, transparent changeable markup fee, per-category tax, clarification rules, `3/3` Vitest passing | **85%** | Add edge-case tests (roll-up, 0% markup, multi-payment partial/overpay, discount proration, rounding) |
| **Mobile UI & Navigation (`apps/mobile`)** | Forest Light/Dark tokens, Auth/Onboarding, `Jobs \| Clients \| Account`, Overall + Per-Job Margins, `Stream \| Agent \| Bill`, Job Timer | **65%** | Replace text icon placeholders with SF Symbols / 1.75px SVGs, add Create Job / Edit Line Item / Record Payment sheets, empty/error/loading states, real App Icon & Splash |
| **Local SQLite & Offline Sync** | Only `app_kv` session flags (`isAuthenticated`, `planTier`) persist in SQLite; jobs/items are in-memory React state | **20%** | Persist full Jobs, Clients, Evidence, LineItems, Payments, and `upload_queue` in `expo-sqlite`; wire background sync on reconnect |
| **Device Hardware (Camera & Mic)** | Simulated demo items on tap | **10%** | Wire `expo-camera` (single-scan Free + multi-shot `Batch` Pro + image resize/compression + blur hint) and `expo-audio` voice recorder |
| **Backend, Auth & Storage (`supabase/`)** | Initial 9-table DDL written; `supabase.ts` client ready in preview mode | **25%** | Provision Supabase project, complete RLS policies for all 9 tables + Storage buckets, wire live Apple / Google / Phone OTP / Email Auth |
| **Cloud AI Pipeline (`@tally/agent` + API)** | Prompts & `TallySmallAgent` written; `/api/agent/process` scaffolded | **30%** | Wire JWT auth check, Storage media fetch, live Gemini Flash extraction, DB commit, `clarification_cards`, `agent_audit_log` (real Undo), rate limiting & fair-use guard |
| **Client Web Bill & PDF (`apps/web`)** | Basic `/b/[token]` demo page using `@tally/ledger`; `/pdf` returns `501` | **25%** | Build full Forest Free Utility vs. Pro Studio bill UI, tap-to-zoom proof viewer, real Venmo/Zelle/Cash App links, live Supabase lookup, `bill_views` tracking, PDF renderer, Legal pages (`/privacy`, `/terms`) |
| **Monetization & Ads** | UI previews for `5d Trial` / `Pro` / `Free` + placeholder `FreeBannerSlot` | **15%** | Server-enforced 5-day no-card trial clock, RevenueCat (Apple IAP + Google Play Billing), AdMob native banner (Free worker app only), ATT/privacy compliance |
| **Store Release & Ops** | Running in Expo Go SDK 58 | **10%** | Move to EAS Development Build (required for native IAP/Ads/Apple Auth), Sentry/EAS Observe telemetry, TestFlight & Play Internal Beta, App Store & Play Store submission |

---

## 2. End-to-End Release Pipeline

```mermaid
flowchart LR
    P0["Gate 0: Current State\n(SDK 58 UI + Ledger)"] --> P1["Gate 1: Data & Auth\n(Supabase + SQLite)"]
    P1 --> P2["Gate 2: Capture & AI\n(Camera/Audio + Flash Agent)"]
    P2 --> P3["Gate 3: Client Bill & PDF\n(Next.js + Deep Links)"]
    P3 --> P4["Gate 4: Native Polish\n(Icons + Editing + Dark Mode)"]
    P4 --> P5["Gate 5: Monetization & EAS\n(Trial + RevenueCat + AdMob)"]
    P5 --> P6["Gate 6: Beta & Store Launch\n(TestFlight + Play + Prod)"]
```

---

## 3. Detailed Phase-by-Phase Execution Plan

### Gate 1 — Backend Foundation, Live Auth & Offline SQLite Persistence
**Goal:** Replace in-memory demo data with real user accounts, encrypted cloud storage, and true offline-first local persistence.

1. **Supabase Provisioning & Security:**
   - Create staging + production Supabase projects; run `0001_initial_schema.sql`.
   - Add `0002_rls_and_storage.sql`: Row-Level Security policies for **all** child tables (`rate_presets`, `evidence_items`, `line_items`, `clarification_cards`, `payments`, `bill_views`, `agent_audit_log`) scoped via `job.user_id = auth.uid()`, plus private encrypted `evidence` storage bucket + signed URL rules.
   - Add `trial_started_at` and `trial_ends_at` (`now() + interval '5 days'`) columns on `public.users` so the 5-day no-card Pro trial is enforced server-side (cannot be reset by reinstalling).
2. **Live Authentication (`apps/mobile`):**
   - Wire Email OTP and Phone SMS OTP (Supabase + Twilio/MessageBird) end-to-end.
   - Add native Sign in with Apple (`expo-apple-authentication` — **mandatory by Apple** whenever third-party login like Google is offered!) and Google Sign-In (`expo-auth-session` / native Google SDK).
   - Auto-create `public.users` profile row on first login with `trial_ends_at = now() + 5 days`.
3. **Full Local SQLite Repository (`apps/mobile/src/db/`):**
   - Run `LOCAL_SQLITE_MIGRATIONS` on app boot; persist Jobs, Clients, Evidence, LineItems, Payments, Profile, and `upload_queue` locally using client-generated UUIDv7s.
   - Build bidirectional sync worker (`NetInfo` listener -> flush `upload_queue` -> pull updates).

**Exit Criteria:** You can sign in on a phone, create a real Job, turn on Airplane Mode, edit profile/items, kill & reopen the app with zero data loss, and sync cleanly when back online.

---

### Gate 2 — Real Hardware Capture & Live Small AI Agent Pipeline
**Goal:** Snap a real crumpled Home Depot receipt or speak a real voice memo on a job site and watch clean itemized lines appear in 2–4 seconds.

1. **Camera & Batch Capture (`apps/mobile`):**
   - Build Receipt Camera screen (`expo-camera`) with framing guide + lightweight brightness/blur check + `expo-image-manipulator` compression (max 1600px JPEG, ~250 KB).
   - **Free:** Single-shot receipt capture.
   - **Pro / 5d Trial:** **`Batch`** multi-shot shutter + gallery multi-select (`expo-image-picker`) uploading in parallel.
   - Work Photo capture (Before/After tag) saving into Job Documentation.
2. **Voice Memo Capture (`apps/mobile`):**
   - Wire `expo-audio` (`useAudioRecorder` per SDK 55+ guidelines — never deprecated `expo-av`) in both the Capture Dock and the **Multimodal Agent Chat** composer bar.
3. **Production Cloud Agent Endpoint (`apps/web/src/app/api/agent/process/route.ts`):**
   - Verify Supabase JWT (`Authorization: Bearer ...`) and enforce fair-use rate limits + Pro Fast-Lane priority queue.
   - Download uploaded receipt/audio from Supabase Storage -> invoke `@tally/agent` (`gemini-2.5-flash` structured JSON output).
   - Run `@tally/ledger` deterministic rules (`evaluateReceiptClarifications`) -> emit 1-tap Clarification Cards (`Roll Up`, `Math Mismatch`, `Duplicate`, `Store Tax Double-Tax Guard`, `Low-Confidence Blurry Crop`).
   - Persist extracted `line_items`, `clarification_cards`, and before/after snapshot in `agent_audit_log` so **1-tap Undo** works reliably.
4. **Live Agent Chat Endpoint (`POST /api/agent/chat`):**
   - Accept conversation history + active receipt context + multimodal attachment -> return natural reply + validated `AgentAction[]` executed strictly through `@tally/ledger`.
   - Persist Pro **Standing Rules / Agent Memory** (e.g., default vendor markup %, auto-exclude personal items).

**Exit Criteria:** Real paper receipts from Home Depot/Lowe's parse accurately into humanized SKUs with working blurry-line crops, 1-tap clarification cards, working voice logs, and 1-tap Undo.

---

### Gate 3 — Production Client Web Bill (`/b/[token]`) & Matching PDF Export
**Goal:** Ship the zero-login homeowner experience that makes independent workers look like top-tier pros.

1. **Production Web Bill UI (`apps/web/src/app/b/[token]/page.tsx`):**
   - Server-side lookup by `share_token` (strictly filtering out `excluded = true` items and enforcing `effectiveShowProofToClient` server-side so hidden receipts are **never** leaked in HTML/JSON payloads!).
   - Render **Free Utility Bill** (clean monochrome header + `"Itemized with Tally"` footer) vs. **Pro Branded Studio Bill** (Forest gradient header, uploaded business logo/monogram, `Licensed & Insured` + license pills, Before/After photo showcase, optional user-authored Thank-You Note, zero watermark).
   - **Always** render the explicit **`Materials Markup Fee (X%)`** row when `markup > 0%`.
   - Tap-to-zoom receipt & work photo lightbox (using short-lived signed Storage URLs).
   - Working zero-fee deep links (`venmo://paycharge?...`, Cash App `$cashtag/amount`, PayPal.me, 1-tap Copy Zelle handle, Check payable-to card) + **mandatory buyer/seller verification disclaimer**.
   - Record anonymous view event in `bill_views` -> updates `"Viewed Xm ago"` in the worker's mobile app!
2. **Matching PDF Export (`/api/bills/[token]/pdf`):**
   - Render `/b/[token]?print=1` via headless Chromium/Playwright (or `@react-pdf/renderer` for fast serverless cold starts on Vercel) matching the web bill cleanly.
   - Add Pro **Tax CSV & Receipt PDF Zip Bundle** export route (`/api/exports/tax`).
3. **Production Web Hosting & Legal Pages:**
   - Deploy `apps/web` to Vercel (or Cloudflare/EAS Hosting) on your custom domain (e.g., `tally.app`).
   - Publish required **`/privacy`**, **`/terms`**, and **`/support`** pages (strictly required by Apple App Store & Google Play Review!).

**Exit Criteria:** Sharing a real job via iOS/Android Share Sheet sends a live HTTPS URL that opens instantaneously in Safari/Chrome with verified photos, working Venmo/Zelle buttons, `"Viewed"` telemetry, and a clean PDF download.

---

### Gate 4 — Complete Mobile Workflows & Native Craft Polish (Impeccable + Expo Skills)
**Goal:** Close every missing CRUD flow and polish the app to true App Store quality.

1. **Missing Core CRUD Flows:**
   - `+ New Job` modal/sheet (pick existing Client or create new Client, job title, tax default).
   - Inline **Line Item Editor** sheet (edit description, qty, unit, cost, tax toggle, delete, manual add).
   - **Record Payment / Deposit** sheet (amount, method: Venmo/Zelle/Cash App/Check/Cash, deposit vs. partial vs. full -> auto-transitions job status `draft -> sent -> partial -> paid`).
   - **Logo Upload** (Pro) in `Account -> Business Settings`.
   - **Account Deletion** flow inside `Account` (**strictly required by Apple App Store Guideline 5.1.1(v)**!).
2. **Impeccable Native Polish Pass:**
   - Replace text button placeholders (`Cam`, `Mic`, `+`, `−`) with **SF Symbols (`expo-symbols`) on iOS** and crisp 1.75px vector icons (`lucide-react-native`) on Android.
   - Add tactile haptics (`expo-haptics`) on shutter snap, voice start/stop, timer toggle, and Undo.
   - Add skeleton loading states, helpful empty states (`"Snap your first receipt to start"`), and clear offline/retry banners.
   - Design real **App Icon** (Forest monogram `T`, iOS + Android Adaptive Icon) and **Splash Screen** (`expo-splash-screen`).
   - Audit every screen on **iOS Simulator & Android Emulator** in **Light Mode, Dark Mode, and 1.3x Dynamic Type / Font Scale**!

**Exit Criteria:** Zero placeholder buttons, full create/edit/delete/pay lifecycle works offline and online, passes Apple/Google UX & account-deletion requirements.

---

### Gate 5 — Transition to EAS Dev Builds, Subscriptions & AdMob
**Goal:** Move off Expo Go onto real native builds and wire monetization cleanly.

> **Important:** Expo Go cannot load native binary SDKs like RevenueCat (`react-native-purchases`), Google AdMob (`react-native-google-mobile-ads`), or native Apple Sign-In cleanly in production. Gate 5 introduces **EAS Build** (`eas.json`).

1. **EAS Configuration (`eas.json`):**
   - Configure `development` (internal Dev Client), `preview` (TestFlight / Android APK), and `production` (App Store / Play Store + EAS Update OTA channel) profiles.
   - Connect Apple Developer Account (\$99/yr) and Google Play Console (\$25 one-time).
2. **Subscriptions & 5-Day No-Card Trial (`RevenueCat`):**
   - Configure `Tally Pro Monthly (\$4.99/mo)` and `Tally Pro Annual (\$45/yr)` in App Store Connect & Google Play Console (final pricing adjustable before launch).
   - Sync RevenueCat webhook -> Supabase `users.plan_tier` so server-side Pro perks (`Batch`, `Fast-Lane`, Branded Web Bill, Tax Export) unlock instantaneously.
   - Verify **5-day no-card trial expiry** gracefully drops to Free with zero locked jobs and zero surprise charges.
3. **Subtle Worker-App Banner Ads (`FreeBannerSlot`):**
   - Integrate `react-native-google-mobile-ads` strictly inside `FreeBannerSlot` (never on Pro/Trial, never during Auth, never modal interstitials, **strictly never on `/b/[token]` Client Web Bills**).
   - Configure non-personalized ads by default (avoids needing an intrusive ATT tracking popup on iOS while keeping UX respectful!).

**Exit Criteria:** Real sandbox IAP purchase/restore works on TestFlight and Android internal test track; Free tier shows subtle banner cleanly; Pro removes ads and unlocks Studio Bill + Batch + Margins immediately.

---

### Gate 6 — Observability, Field Beta & App Store / Play Store Launch
**Goal:** Validate on real job sites with real tradespeople, squash bugs, and ship v1.0.

1. **Observability & Safety Net:**
   - Wire crash reporting & error tracking (**Sentry** or **EAS Observe**) on mobile + web API routes.
   - Add basic privacy-respecting product telemetry (Time-to-Bill, AI receipt reconciliation rate, Trial-to-Pro conversion, Web Bill view rate).
   - Add GitHub Actions CI (`pnpm typecheck`, `pnpm --filter @tally/ledger test`, `pnpm --filter @tally/web build`).
2. **Real-World Field Beta (1–2 Weeks):**
   - Ship `preview` build to **TestFlight** (iOS) and **Google Play Internal Testing** (Android) for 10–25 real tradespeople (handymen, plumbers, landscapers).
   - Test edge cases: crumpled 3-foot Home Depot receipts, faded thermal ink, noisy truck cabs, basement dead zones, split-job receipts, double-tax states, and homeowner Venmo/Zelle clicks.
3. **Store Listing & Submission:**
   - Prepare App Store / Play Store screenshots (iPhone 6.7", 6.1", Android phone), App Privacy nutrition labels (Camera, Mic, Contact Info, Purchase History), review demo account credentials for Apple/Google reviewers.
   - Submit `eas build --platform all --profile production` + `eas submit` -> **v1.0 Launch**!

---

## 4. Suggested Order of Attack (Starting Now)

If you want to keep momentum high and see tangible progress every session:

1. **Commit SDK `58.1.4` updates** (4 modified files currently sitting clean locally).
2. **Build Gate 3's Frontend First (or Gate 1 Supabase Setup):**
   - **Option A (Fastest Visible Win):** Polish the **Client Web Bill** (`apps/web/src/app/b/[token]/page.tsx`) + add `+ New Job`, `Edit Line Item`, and `Record Payment` sheets + crisp vector icons in `apps/mobile` so the *entire* end-to-end UX is visually complete before wiring cloud credentials.
   - **Option B (Backend-First):** Spin up your free **Supabase** project + **Gemini API key**, wire real Auth + SQLite + `expo-camera` + `expo-audio` + live Gemini Flash receipt scanning so your phone actually scans a real paper receipt in your hand right away!
