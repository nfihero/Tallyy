# Tally (`Tallyy`) — Agent & Multi-Device Project Context

This repository is the single source of truth for **Tally (working title)**, a standalone mobile itemized billing app for independent tradespeople. Read this file first in every new chat or cloud session.

## Authoritative Docs

- [PRODUCT.md](./PRODUCT.md) — Durable product scope, audience, constraints, and pricing model (Impeccable schema).
- [DESIGN.md](./DESIGN.md) — Finalized **Forest Craft** v1 visual design system (Light & Dark tokens, typography, iconography, adaptive iOS/Android rules).
- [docs/DECISIONS.md](./docs/DECISIONS.md) — Complete log of every product, UX, legal, pricing, and architecture decision made so far.
- [docs/PROGRESS.md](./docs/PROGRESS.md) — Current build status (what is live vs. stubbed) and ordered next milestones.
- [docs/RELEASE_ROADMAP.md](./docs/RELEASE_ROADMAP.md) — Gate-by-gate engineering & launch plan from current prototype to App Store / Play Store v1.0 release.
- [docs/product_spec.md](./docs/product_spec.md) — Full Product & Technical Blueprint (PRD, AI tool contracts, DB schema, roadmap).
- [docs/interactive_mockup.html](./docs/interactive_mockup.html) — Self-contained interactive front-end design workbench (open in any browser).

---

## Non-Negotiable Engineering & Product Rules

1. **Zero LLM Arithmetic:** The small multimodal AI agent (`@tally/agent`) ONLY extracts structured JSON line items, humanizes SKUs, and proposes undoable ledger actions. Every subtotal, markup fee, per-category tax, margin, and balance due MUST be computed strictly in `@tally/ledger` (`packages/ledger/src/calculator.ts`) using **integer cents**.
2. **Transparent, Changeable Markup Fee (Default):**
   - Workers can set any custom markup `%` (`0% / 10% / 15% / 20%` presets, `±1%` stepper, or fill-in-the-blank).
   - Default mode is `transparent_fee`: material items list at exact store receipt cost, store slips stay verifiable, and any markup `> 0%` **ALWAYS** appears explicitly as a **`Materials Markup Fee (X%)`** line on the customer's bill.
   - Workers may optionally toggle `Hide Store Slip` (`privacyLocked: true`), but the **`Materials Markup Fee (X%)`** line still remains transparently disclosed on the bill.
3. **Legal & Payment Boundaries:**
   - **Never** insert default warranties or guarantees (such as "1-Year Craftsmanship Guarantee") onto bills. Pro bills only allow an optional, user-authored **Custom Thank-You Note**.
   - Every Client Web Bill (`/b/[token]`) and Bill preview MUST include the external payment disclaimer: *"Tally only links to the contractor's external payment accounts and does not process or verify payments. Confirming account details and payment receipt remains solely between buyer and seller."*
4. **Free Tier Integrity & 5-Day No-Card Trial:**
   - New accounts automatically start on a **5-day Free Pro trial with zero credit card required**, reverting cleanly to the 100% functional Free tier (never locking jobs or bills).
   - Core single-scan billing, voice logging, multimodal Agent Chat, and clean utility web bills stay free forever. Free uses subtle in-app worker-only banner ads (**strictly never on client-facing bills**) and a small bill footer.
   - Pro (`~$4.99/mo` baseline, subject to refinement) wins on client prestige (Branded Forest Studio Bill, logo, `Licensed & Insured` pills, Before/After showcase, no watermark), financial clarity (Overall Monthly Net Take-Home Cockpit + Per-Job Margins), and speed (`Batch` multi-receipt parallel scan, Fast-Lane AI, Agent standing memory, Tax CSV/PDF exports).
5. **Visual Craft & Native Discipline (Impeccable + Expo Skills):**
   - Signature palette: **Forest Craft** (`#0F766E` / `#0B4F4A` on `#F4F7F5` light, `#14B8A6` on `#091311` dark).
   - **No emojis as UI icons** in production components (use consistent 1.75px stroke vectors / SF Symbols).
   - Mandatory `tabular-nums` on all currency, timer, and margin figures.
   - Minimum touch targets: `44x44 pt` (iOS) / `48x48 dp` (Android).
   - Always use the installed skills in `.agent/skills/impeccable/` and `.agents/skills/` (`expo-router`, `expo-native-ui`, `expo-ui`, etc.).

---

## Monorepo Map

```text
apps/mobile/      # Expo SDK 58 (React Native 0.88, Expo Router 58, expo-sqlite) — standalone iOS/Android app
apps/web/         # Next.js 15 App Router — zero-login Client Web Bill (/b/[token]) & AI/PDF API routes
packages/ledger/  # Shared Zod schemas, integer-cents deterministic math & clarification card rules
packages/agent/   # Gemini Flash-class multimodal extraction & voice/text parsing wrapper
supabase/         # Postgres migrations & Row-Level Security policies
```

## Standard Commands

```bash
pnpm install                                    # Uses pnpm@12.23.0 and Node >= 20.18
pnpm typecheck                                  # Strict tsc --noEmit across all 4 packages
pnpm --filter @tally/ledger test                # Vitest unit tests for deterministic math & rules
pnpm --filter @tally/mobile exec expo start -c  # Launch Expo SDK 58 dev server (matches App Store Expo Go 58)
pnpm dev:web                                    # Launch Next.js client bill viewer & API routes
```
