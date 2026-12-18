# Decision Log — Tally (`Tallyy`)

Complete record of every product, UX, architecture, legal, and monetization decision finalized during initial design & prototyping.

---

## 1. Product Positioning & Scope

- **Core Premise:** "Shoebox-to-bill" — drop messy real-world job inputs (crumpled receipts, voice notes, text logs, work photos, timer sessions) into a Job, let a small AI agent organize and humanize them, and send a trustworthy itemized bill in seconds.
- **v1 Beachhead Audience:** **Blue-collar & independent tradespeople only** (handymen, plumbers, electricians, landscapers, painters, general contractors, cleaners, mobile mechanics).
- **v1 Lifecycle Scope:** Strictly **`Active Job -> Itemized Bill`**.
  - Explicitly deferred to v2+: Upfront Estimates/Quotes, Recurring Maintenance Jobs, Multi-User Crew logins, Stripe Connect card processing, and adjacent Lenses (`Services` for tutors, `Group Split` for friend trips, `Project Ledger` for wedding/event planners — though `jobs.lens_type` is already reserved in the DB schema).
- **Platform:** **Standalone Mobile App** (iOS + Android via **React Native / Expo SDK 58**) paired with a **Zero-Login Next.js Web Bill Viewer** (`/b/[token]`) and server-side matching PDF export.

---

## 2. Core UX & Navigation Decisions

- **Primary Interaction Model:** **Fast Capture Stream + 1-Tap Agent Clarification Cards + Multimodal Agent Chat** (not a rigid manual form, not a chat-only wall).
- **Top-Level App Navigation:** Clean **3-tab top navigation bar** (`Jobs` | `Clients` | `Account`), hidden during Auth/Onboarding.
  - **Business Settings** lives cleanly inside `Account` via a 2-tab switch (`Plan & Account` | `Business Settings`) so there is no top-right crowding or redundant overlap. *(Note: Expo Go's floating dev settings button overlaps the top-right corner during dev only.)*
- **Job Workspace Navigation:** **3-tab segmented control** (`Stream` | `Agent` | `Bill`) plus a compact **1-Tap Start/Pause Job Timer** in the job header.
- **Multimodal Agent Chat Composer:** The chat bar inside `Agent` MUST include **Camera** (receipt photo / work photo attach tray) + **Microphone** (live voice-memo recording strip) + **Text Input** right alongside each other for job-site ease.
- **Auth & Onboarding Flow:**
  - **Simple Sign-In Upfront (v1.0):** **Apple**, **Google**, and **Email (6-Digit Inbox Code)** — Phone SMS OTP is deferred to v1.1 to avoid SMS costs and US carrier A2P 10DLC registration delays at launch.
  - Local auth/tier session persisted in `expo-sqlite` (`apps/mobile/src/db/session.ts`) so Fast Refresh and app restarts never kick a signed-in user back to `/auth`.
  - **Skippable 2-Step Starter Setup:**
    - **Step 1 (Profile):** Business/Your Name, Primary Trade chips including **`Other`** (reveals inline custom trade text field), Default Hourly Rate with **`$15 / $25 / $55 / $100`** quick presets + **`− / +` (`±$5`) steppers** + fill-in-the-blank field, and an **iOS-Messages-style Multi-Bubble License/Cert token input** (Return / Comma / `+` creates a Forest pill bubble; Backspace pops the last bubble).
    - **Step 2 (Payments & Tax):** Zero-fee payment handles (Venmo, Zelle, Cash App) + default per-category tax mode (`Materials Only` | `All Items` | `No Tax`).

---

## 3. Transparent Markup, Tax & Legal Rules

- **Transparent Changeable Markup Fee (Default):**
  - Workers can set **any custom markup percentage** (`0% / 10% / 15% / 20%` quick presets + `±1%` steppers + fill-in-the-blank `%` input).
  - **Transparent Mode is the default (`pricingMode: "transparent_fee"`):** Material line items display at their exact store receipt cost, store receipt proof remains verifiable to the homeowner, and **any markup > 0% ALWAYS appears explicitly as a `Materials Markup Fee (X%)` line on the customer's bill** so customers are always aware.
  - Workers have an optional **`Hide Store Slip`** toggle (`privacyLocked: true`) if they prefer not to attach the raw store receipt photo, while the **`Materials Markup Fee (X%)`** line still stays disclosed on the bill.
  - 1-tap exclusion checkboxes let workers strip personal/other-job items (e.g. Gatorade, gloves) from multi-job hardware store receipts.
- **Tax Handling:**
  - Simple per-category sales tax (`Materials Only` vs. `Materials + Labor` vs. `No Tax`).
  - Deterministic **Double-Tax Guard** (`store_tax_double_tax` clarification card) detects when a store receipt already includes retail sales tax so workers don't accidentally double-tax clients.
- **No Default Warranty/Guarantee Copy:**
  - Removed `"1-Year Craftsmanship Guarantee"` completely — Tally never asserts warranties on a contractor's behalf. Pro bills offer only an optional, user-authored **Custom Thank-You Note**.
- **Mandatory External Payment Disclaimer:**
  - Every Client Web Bill displays a clear plain-English disclaimer directly beneath the Zero-Fee Payment Options stating that **Tally simply links to the contractor's external accounts and does not process or verify payments; verification lies strictly between buyer and seller.**

---

## 4. Visual Identity & Design System

- **Signature Color Palette:** **Forest Craft** (Deep Evergreen `#0F766E` + Pine `#0B4F4A` on Warm Field Stone `#F4F7F5` for Light Mode; `#14B8A6` on `#091311` for Dark Mode).
- **Overall + Per-Job Margins (Pro / Trial):** Workers loved seeing both the **Overall Monthly Net Take-Home & Margin Cockpit** AND **Per-Job Margin strips** (`Net $... · Cost $... · XX% margin` + proportional Forest bar) right on each job card.
- **Design Tooling Installed:**
  - **Impeccable (`impeccable@4.12.0`)** installed into `.agent/skills/impeccable/` + `.agents/hooks.json` (`PRODUCT.md` & `DESIGN.md` initialized; Craft Floor enforced: zero emoji UI icons, `tabular-nums`, hue-tinted text on dark Forest surfaces, 44pt/48dp touch targets).
  - **Expo Official Skills (`expo/skills`)**: all 26 skills installed into `.agents/skills/`.

---

## 5. AI & Technical Architecture Decisions

- **Offline-First Capture + Cloud Small Multimodal Model (Flash-Class):**
  - Capturing photos, voice memos, and timer sessions works 100% offline locally (`expo-sqlite` + file cache).
  - Cloud Flash-class multimodal inference (`@google/genai`, `gemini-2.5-flash`) was explicitly chosen over on-device VLM after evaluating on-device costs (**1.5–3.5 GB** model footprint, 2–4 GB RAM spikes / OOM risk on older job-site Android phones, 15–45s latency, +4–8 weeks native C++ binding work, and worse OCR on crumpled thermal receipts vs. `~$0.001–$0.002/receipt` cloud cost and 2–4s latency).
  - Keep only tiny OS-native helpers on device (camera framing/blur check + SQLite offline queue).
- **Zero LLM Arithmetic:** All calculations run deterministically in `@tally/ledger` (`packages/ledger/src/calculator.ts`) in integer cents.
- **Expo SDK Alignment:** Upgraded `apps/mobile` from SDK 52 to **Expo SDK 58** (`expo@58.1.0`, `expo-router@58.0.33`, `react-native@0.88.1`) to match the current iOS App Store Expo Go app, with `apps/mobile/metro.config.js` configured for pnpm monorepo resolution.

---

## 6. Monetization & Trial Philosophy

- **Guiding Principle:** Keep Tally affordable (low margins are fine); never cripple basic utility on Free; make one paid Pro tier feel unmistakably worth it in **client prestige, financial margin clarity, and workflow speed**. *(Exact tier packaging & price point to be revisited once full backend/hardware features are live.)*
- **5-Day No-Card Free Pro Trial:** Every new account starts with 5 days of full Pro with **no credit card required**, automatically reverting to Free with zero surprise charges and zero locked jobs.
- **Free Tier (100% Functional Utility):**
  - Unlimited jobs, **single-scan** receipt capture, voice logs, multimodal Agent Chat, job timer, transparent changeable markup, clean neutral utility web bill + PDF, small `"Itemized with Tally"` footer, and subtle in-app worker-only banner ad (**strictly never on client bills**).
- **Pro Tier (Working Baseline: `~$4.99/mo` or `$45/yr`):**
  - Zero ads + zero watermark.
  - **Branded Forest Studio Client Bill** (Forest header banner, monogram/logo, `Licensed & Insured` + license pills, side-by-side Before/After work showcase, optional user-authored Thank-You Note).
  - **Overall Monthly Net Take-Home Cockpit + Per-Job Margin strips + Job Profit View**.
  - **`Batch` multi-receipt parallel scan** + **Fast-Lane priority AI** + **Agent Standing Memory / Auto-Rules**.
  - **Client Lifetime Totals** + **Pro Tax CSV Exports** *(Client Web Bill PDF ships in v1.0; zipped multi-receipt PDF bundle deferred to v1.1)*.
- **Locked v1.0 Backend Stack:** **Supabase** (Postgres + Auth + Private Storage + RLS) + **Next.js 15 on Vercel** (`apps/web`) + **Gemini 2.5 Flash** (`packages/agent`) + **RevenueCat** (Apple/Google IAP) + **Google AdMob** (non-personalized worker-only Free banner).
