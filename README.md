# Tally (Working Title) — v1 Monorepo

Standalone mobile itemized billing app for independent tradespeople, powered by an offline-first capture queue, a small multimodal AI agent (Flash-class), and a 100% deterministic ledger engine.

## Repository Structure

```text
├── apps/
│   ├── mobile/          # React Native (Expo Router) — iOS & Android standalone app
│   └── web/             # Next.js (App Router) — Client Web Bill (/b/[token]) + API routes
├── packages/
│   ├── ledger/          # Shared Zod schemas, deterministic cents-based math & clarification rules
│   └── agent/           # Small multimodal AI agent prompts & structured extraction pipeline
└── supabase/
    └── migrations/      # Postgres schema & Row-Level Security (RLS) policies
```

## Prerequisites

- **Node.js `>= 20.18`** (LTS recommended: Node 22 via `brew install node` or `nvm`)
- **pnpm `>= 9`** (`brew install pnpm` or `corepack enable`)
- **Supabase** project (local via Supabase CLI or hosted)
- **Gemini API key** (for Flash-class receipt & voice parsing)

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Copy environment template
cp .env.example .env.local

# 3. Run deterministic ledger unit tests
pnpm --filter @tally/ledger test

# 4. Run web bill viewer + API routes
pnpm dev:web

# 5. Run Expo mobile app (iOS Simulator / Android Emulator / Expo Go)
pnpm dev:mobile
```
