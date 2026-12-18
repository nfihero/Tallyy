# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Stack

Turborepo + pnpm monorepo: React Native (Expo Router + expo-sqlite) for standalone iOS & Android app (`apps/mobile`), Next.js App Router for zero-login client web bill viewer & API routes (`apps/web`), shared TypeScript deterministic math & rules package (`packages/ledger`), Flash-class multimodal AI agent wrapper (`packages/agent`), and Supabase (Postgres + Auth + Storage + Realtime).

## Users

Primary users (v1): Independent blue-collar & skilled tradespeople — handymen, plumbers, electricians, landscapers, painters, general contractors, cleaners, and mobile mechanics — working solo or with an occasional helper. They capture expenses in hardware store parking lots, basements, attics, and truck cabs, often with dirty hands, bright sun, and spotty cell signal.

Secondary viewer: Homeowners / clients opening a shared bill link on their phone (zero app install, zero login required) to verify itemized work and pay immediately.

## Product Purpose

Turn messy real-world job evidence (crumpled store receipts, short voice memos, job-site photos, and timer logs) into crisp, trustworthy, itemized bills in seconds—so tradespeople stop losing billable supply runs, stop spending Sunday nights in spreadsheets, and get paid faster without bloated accounting software.

## Positioning

Unlike accounting suites (QuickBooks, FreshBooks) that force manual desktop form entry, or basic invoice apps that leave workers decoding cryptic store SKUs (`SIMP H2.5A HURR TIE`), Tally combines a **shoebox-to-bill offline capture stream**, a **small multimodal AI agent**, **100% deterministic integer-cents math**, and **Transparent Changeable Markup Fees** (defaulting to transparent mode where items match store receipt costs, store receipts stay verifiable, and any custom markup percentage always appears openly as a `Materials Markup Fee` line on the customer's bill).

## Operating Context

- Real-world environments: bright outdoor sunlight, basements/attics with zero cell reception, quick stops between jobs.
- Core v1 lifecycle: Strictly `Active Job -> Itemized Bill` (Estimates/Quotes, Recurring Jobs, Stripe Connect, and v2 Lenses for Tutors / Group Splits / Wedding Planners are intentionally deferred).
- Payment habits: Independent tradespeople strongly prefer zero-fee rails (Venmo, Zelle, Cash App, PayPal, Check/Cash) over losing ~3% to card processing fees.
- Tax reality: Many US jurisdictions tax materials differently from labor, and retail store receipts already include sales tax (creating double-taxation risk unless flagged).

## Capabilities and Constraints

- **Auth & Onboarding:** Simple upfront sign-in (**Apple / Google / Email Code** in v1.0 — Phone SMS OTP deferred to v1.1 to avoid US carrier A2P 10DLC registration delays), followed by a fast skippable 2-step starter setup (Business Name, Contact Phone, Primary Trade including `Other`, Default Hourly Rate with `15/25/55/100` quick presets + `±$5` stepper + fill-in-the-blank, iOS-style multi-bubble License/Cert tokens, and zero-fee payment handles).
- **Navigation:** Top 3-tab navigation (`Jobs | Clients | Account`, with `Plan & Account` and `Business Settings` cleanly unified inside `Account`); 3-tab job workspace (`Stream | Agent | Bill`) inside a job.
- **Multimodal Capture:** Offline-first local SQLite queue for receipt photos, work photos, voice notes, and a 1-tap start/stop Job Timer. Camera + Microphone + Text are directly accessible inside the Agent Chat composer as well as the Capture Dock.
- **Small AI Agent Guardrails:** Never performs final arithmetic. Outputs Zod-validated structured JSON and 1-tap Clarification Cards (`Roll Up`, `Math Mismatch`, `Duplicate`, `Store Tax Double-Tax Guard`, `Blurry Line Crop`). Every AI mutation is logged and 1-tap undoable.
- **Pricing & Trial Model (Working Baseline — to be finalized after core build):**
  - Every new account receives a **5-day Free Pro trial with no credit card required**, automatically reverting to the 100% functional Free tier (never locking jobs or bills).
  - **Free Tier:** Complete core billing, unlimited jobs, **single-scan** receipt capture, voice logs, multimodal Agent Chat, Privacy Lock, and clean utility web bills/PDFs; supported by subtle in-app banner ads *(strictly never on client bills)* and a small `"Itemized with Tally"` footer.
  - **Pro Tier (baseline ~\$4.99/mo or \$45/yr):** Zero ads, Branded Studio Client Bills (Forest banner, logo, `Licensed & Insured` badges, Before/After showcase, optional user-authored thank-you note, no watermark), **Overall Take-Home & Per-Job Margin tracking**, **`Batch` multi-receipt parallel scan**, Fast-Lane priority AI, Agent standing memory/auto-rules, client lifetime history, and **Tax CSV exports** *(full zipped multi-receipt PDF bundle deferred to v1.1)*.
- **Legal & Payment Boundaries:** Tally never inserts default warranties or guarantees onto bills (any footer note is strictly optional and user-authored). Every client bill's payment strip displays a clear disclaimer stating that Tally simply links to the contractor's external payment accounts and does not process or verify payments—account confirmation and payment verification remain strictly between buyer and seller.

## Brand Commitments

- **Working Name:** Tally (repo: `Tallyy`).
- **Visual Identity:** Forest craft palette (deep evergreen `#0f766e` + pine `#0b4f4a` on warm stone `#f4f7f5`) — grounded, calm, outdoor-legible, trustworthy.
- **Voice:** Direct, plain-spoken, respectful of skilled trade work. Zero corporate finance jargon, zero nagging upsells.

## Evidence on Hand

- Locked v1 Product & Technical Blueprint: conversation artifact `product_spec.md`.
- Interactive Front-End Workbench: conversation artifact `interactive_mockup.html`.
- Shared deterministic ledger engine + unit tests: `packages/ledger/src/calculator.ts`, `packages/ledger/src/rules.ts`, `packages/ledger/src/calculator.test.ts`.
- Database schema: `supabase/migrations/0001_initial_schema.sql`.
- No real customer testimonials, App Store screenshots, or production logos exist yet (must not be fabricated).

## Product Principles

1. **Zero LLM Math:** All totals, markups, per-category taxes, margins, and balances are computed strictly in deterministic integer-cents code (`@tally/ledger`).
2. **Free Stays Truly Useful:** Pro wins on client-facing prestige, financial margin clarity, and batch speed—never by crippling core single-job billing.
3. **Radical Markup Transparency:** Workers can set any custom markup percentage (`0%`, `10%`, `15%`, `20%`, stepper, or blank input). Transparent mode is the default—items list at receipt cost, store proof stays verifiable, and any markup > 0% is **always** clearly itemized as a `Materials Markup Fee (X%)` on the customer's bill (with an optional toggle to hide the raw store slip image if desired).
4. **Job-Site First:** Offline capture works immediately with zero signal; large thumb targets and outdoor legibility outrank decorative ornament.
5. **One Engine, Clean Expansion:** v1 serves tradespeople exclusively without compromising the schema's ability to unlock Tutors, Group Splits, and Event Planners in v2+.

## Accessibility & Inclusion

- High contrast (>= 4.5:1 body text, >= 3:1 large text) for bright outdoor sunlight legibility.
- Minimum 44x44 pt (iOS) / 48x48 dp (Android) touch targets for gloved or tired hands.
- Respect Dynamic Type (iOS) / `sp` font scaling (Android) and Reduce Motion settings.
