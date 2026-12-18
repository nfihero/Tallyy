# Product & Technical Blueprint: Tally (Working Title) — v1
**Standalone Mobile Itemized Billing App for Independent Tradespeople**

> [!NOTE]
> **Document Status:** v1.0 Locked Blueprint (Post-Design Alignment)  
> **Target Audience (v1):** Independent blue-collar & tradespeople (handymen, plumbers, electricians, landscapers, painters, general contractors, cleaners, mobile mechanics)  
> **Platform:** Standalone Mobile App (**React Native / Expo** for iOS & Android) + Zero-Login **Next.js** Web Bill Viewer  
> **Core Scope:** Strictly `Active Job -> High-Trust Itemized Bill`

---

## 1. Product Vision & Locked v1 Decisions

### The Core Premise
**"Snap receipts, log hours, and document work as you go. A small AI agent turns messy job-site inputs into a clean, trustworthy itemized bill in seconds."**

Tradespeople lose hours every week decoding crumpled hardware store receipts, forgetting small supply runs, or texting homeowners awkward lump-sum totals. Tally acts as an invisible, ultra-fast job bookkeeper inside a standalone mobile app—built for dirty hands, bright sun, spotty cell reception, and fast payment without bloated SaaS fees.

### Summary of Locked v1 Decisions

| Area | Locked v1 Decision |
| :--- | :--- |
| **Beachhead Persona** | **Blue-collar & tradespeople only** (Job & Materials). Underlying schema stays extensible for v2 lenses (Tutors, Group Trips, Wedding Planners). |
| **Lifecycle Scope** | Strictly **Active Job -> Itemized Bill** (Estimates/Quotes and Recurring Jobs deferred to v2). |
| **Core UX Model** | **Fast Capture Stream + 1-Tap Agent Cards + Multimodal Agent Chat** (`Stream \| Agent \| Bill` 3-tab job workspace; Camera + Mic + Text available directly in the chat bar and capture dock). |
| **Visual Direction** | **Forest Palette** (`#0f766e` deep evergreen + `#0b4f4a` pine accent + `#f4f7f5` warm stone canvas) — grounded, outdoor-legible craft aesthetic. |
| **Materials & Markup** | **Transparent Changeable Markup Fee (Default):** Workers can pick any markup `%` (`0%/10%/15%/20%` presets, `±1%` stepper, or blank input). By default (`transparent_fee`), items show exact store receipt cost, store slips stay verifiable, and any markup `> 0%` **always** appears explicitly as a `Materials Markup Fee (X%)` line on the bill. Optional `Hide Store Slip` toggle still keeps the markup fee disclosed. Includes 1-tap exclusion of personal/other-job items. |
| **Labor Capture** | **Voice/Text + Saved Rate Presets + 1-Tap Start/Stop Job Timer** (single-user; handles hourly, flat-rate, and verbally mentioned helper hours). |
| **Tax & Branding** | **Per-Category Tax** (`Materials Only` vs. `Materials + Labor` + store receipt double-tax detection) + Business Header (Name, Phone, optional License #, Logo). |
| **Bill Delivery** | **Shareable Web Bill Link** (tap-to-zoom work/receipt photos, `"Viewed"` read-receipt) + **1-Tap Matching PDF Download** via SMS/Email. |
| **Payments** | **Zero-Fee Payment Strip** (Venmo, Cash App, PayPal deep links; tap-to-copy Zelle/Check info; custom URL) + manual **Record Payment / Deposit** tracking. Stripe Connect deferred to v2. |
| **Tech Stack** | **React Native (Expo SDK 58)** (iOS + Android) + **Next.js 15 on Vercel** + **Supabase** (Postgres, Auth, Storage, RLS) + **Gemini 2.5 Flash** + **RevenueCat** + **AdMob**. |
| **AI & Offline** | **Offline-First Capture Queue** (tiny OS-native blur/edge check + local SQLite/file cache) + **Cloud Small Multimodal Model (Flash-class)** + **100% Deterministic Math Engine**. |
| **Auth & Onboarding** | **Simple Sign-In Upfront (v1.0):** **Apple / Google / Email Code** *(Phone SMS OTP deferred to v1.1)* + skippable 2-step setup (`Other` trade, `$15/$25/$55/$100` rate stepper, iOS-style multi-bubble License tokens, zero-fee handles) -> persisted in SQLite. |
| **Monetization** | **Low-Cost, Accessible Model + 5-Day No-Card Free Pro Trial**: Every new account starts with **5 days of full Pro free with zero credit card required**, then automatically drops to the 100% functional Free tier (never locks jobs) unless the user chooses to keep Pro (working baseline **\$4.99/mo or \$45/yr**). Free has subtle in-app banner ads *(never on client bills)* + small watermark. |

---

## 2. Screen-by-Screen Mobile App & Web Bill UX

### User Flow Overview

```mermaid
flowchart LR
    A["Sign In (Apple/Google/Phone)"] --> B["Jobs Dashboard"]
    B --> C["Open / Create Job"]
    C --> D["Capture Offline or Online (Receipt / Work Photo / Voice / Timer)"]
    D --> E["Cloud Small AI Agent Parses & Reconciles"]
    E --> F{"Needs Decision?"}
    F -- "Yes" --> G["1-Tap Clarification Card"]
    F -- "No" --> H["Live Bill Updated"]
    G --> H
    H --> I["Review & Polish (Markup / Proof Toggles)"]
    I --> J["Share Web Link or PDF via SMS/Email"]
    J --> K["Client Views Proof & Pays via Deep Link"]
    K --> L["Worker Sees 'Viewed' & Marks Paid"]
```

### Key Mobile Screens (Expo)

1. **Auth & Quick Profile (`Sign-In` -> `Setup Sheet`)**
   - 1-tap Apple, Google, or Phone OTP login.
   - Optional 2-field starter prompt (skippable): **Business / Your Name** and **Default Hourly Rate** (e.g., `\$85/hr`). Business logo, license #, payment handles, and default tax rules live in Settings and can be added anytime.
2. **Jobs Dashboard (Home)**
   - Clean list of Jobs grouped by status (`Active`, `Sent / Awaiting Payment`, `Paid`) showing client name, job title, running total, and status pill (`Draft`, `Sent`, `Viewed 2h ago`, `Partial`, `Paid`).
   - **Floating Quick-Action Bar** at bottom: `[+ New Job]`, `[Camera]`, `[Hold Mic]` (if tapped from home, prompts which active job or creates a new one).
   - *Free Tier Only:* Single subtle, non-intrusive banner ad anchored cleanly above bottom navigation (never blocking capture buttons, never modal popups).
3. **Job Workspace (`Stream` | `Agent` | `Bill` 3-Tab Segmented Toggle)**
   - **Header Bar:** Job Title, Client Name, live **Total Due**, and a compact **1-Tap Job Timer pill** (`▶ Start Timer` / `⏸ 1:42:10 — Log`).
   - **Tab 1 — `Stream` (Evidence & Agent Cards):**
     - **Pinned Clarification Cards** at top (only shown when agent needs a 1-tap decision—e.g., roll-up vs. itemize, store tax handling, duplicate warning), each with a `Discuss ->` jump to Agent Chat.
     - Chronological cards of snapped store receipts, work-proof photos, voice notes (with transcript snippet), and timer logs, each showing sync/status (`Queued Offline`, `Processing...`, `Added 4 items`).
     - Persistent bottom capture dock: **Snap Receipt** (single scan on Free), **Voice Log**, and **`⚡ Batch`** *(Pro: rapid-fire multi-receipt parallel scan)*.
   - **Tab 2 — `Agent` (Multimodal Receipt & Bill Chat):**
     - Context-aware conversation thread (reachable directly via **`💬 Ask Agent About Slip`** from Receipt Triage or Clarification Cards) to walk through receipts, split items across jobs, apply courtesy discounts, or check job margins.
     - **Multimodal Composer Bar:** **📷 Camera** (quick attach tray for Receipt Photo or Work Photo), **🎙️ Mic** (live voice-memo recording strip), and **Text Input** right alongside each other for effortless job-site input.
     - Every edit runs through the deterministic ledger and posts an inline **`✓ Applied — [Undo]`** card synced immediately to the live bill.
   - **Tab 3 — `Bill` (Live WYSIWYG Preview):**
     - Renders the clean client-facing itemized bill in real time (`Labor`, `Materials`, `Other / Fees`, `Subtotal`, `Tax`, `Deposits`, `Balance Due`).
     - Worker-only toggle at top: **`Client View`** vs. **`Profit View`** *(Pro)* (shows internal cost basis, markup dollars earned, margin %, and net take-home).
     - Tap any line item to edit description, qty, rate, taxability, or proof-photo visibility inline.
4. **Receipt Triage Sheet (Auto-opens on tap of a scanned receipt)**
   - Shows cropped receipt image alongside extracted humanized line items.
   - **1-Tap Exclusion Checkboxes:** Uncheck personal items (e.g., `"Gatorade"`, `"Work Gloves"`) or items bought for another job on the same Home Depot trip.
   - **Pricing & Privacy Lock Toggle:**
     - `Pass-Through (At Cost)` -> Store receipt image *can* be attached to the bill as client proof.
     - `Markup % / Custom Price` -> **Privacy Lock activates automatically** (lock icon: `"Receipt hidden from client to protect your cost price"`).
   - **Low-Confidence Highlight:** Any blurry number appears with a soft amber highlight and a zoomed crop of that exact receipt line directly above the keypad.

### Client-Facing Web Bill (`/b/[shareToken]` — Next.js)
- **Zero login, zero ads ever, mobile-first typography** designed to look as trustworthy as a Stripe receipt.
- **Header:** Business Name, Logo *(Pro)*, Phone (tap-to-call), optional License #, Job Title, Date, Invoice #.
- **Summary Hero:** Large **Balance Due** (or **PAID** stamp), quick jump buttons (`Pay Now`, `Download PDF`).
- **Itemized Sections:**
  - `Labor` (date, description, hours @ rate, or flat rate)
  - `Materials` (humanized descriptions; tap camera badge to open full-screen zoomable receipt *only when Privacy Lock is off*)
  - `Job Documentation` (before/after work photo gallery attached by the worker)
- **Totals & Payment History:** Subtotal, Tax (clearly labeled e.g. `Tax (Materials 8.25%)`), Prior Deposits/Payments, **Total Due**.
- **Zero-Fee Payment Strip + Verification Disclaimer:** Pre-filled deep links for configured methods (`Pay with Venmo`, `Pay with Cash App`, `PayPal`, `Copy Zelle Info`, `Check Payable To...`, or custom link), accompanied by a mandatory plain-English disclaimer stating that Tally only links to the contractor's external accounts and payment/account verification remains strictly between buyer and seller.
- **Footer:** Subtle `"Itemized with Tally"` link *(Free tier only; removed on Pro)*.

---

## 3. Small AI Agent Specification & Tool Contract

### Design Principles
1. **Bounded Specialist, Not a Chatbot:** The agent only outputs structured JSON tool calls and compact 1-tap clarification cards.
2. **Zero LLM Arithmetic:** The model *never* computes final bill totals, taxes, markups, or balances. It extracts raw unit figures and proposes structured mutations; a tested **Deterministic Ledger Engine** computes every cent using integer arithmetic.
3. **Humanized Clarity + Raw Auditability:** Store SKUs are translated into plain homeowner English while keeping the raw printed SKU in `raw_description`.
   - `SIMP H2.5A HURR TIE 10PK` -> `Simpson Hurricane Tie Brackets (10-Pack)`
   - `SHARKBITE 1/2IN BRASS TEE` -> `1/2" Brass Push-to-Connect Tee Fitting`

### Agent Processing Pipeline

```mermaid
flowchart TD
    In["Raw Input (Receipt Photo / Voice Audio / Text)"] --> Local["On-Device Pre-Check (Blur/Framing + Offline SQLite Queue)"]
    Local --> Upload["Upload to Object Storage (Presigned URL)"]
    Upload --> Worker["Cloud Agent Worker (Async Job Queue)"]
    Worker --> LLM["Small Multimodal Model (Gemini Flash-Class)"]
    LLM --> Out1["Structured Extraction JSON"]
    LLM --> Out2["1-Tap Clarification Card(s)"]
    Out1 --> Verify["Deterministic Reconciliation & Math Engine"]
    Verify -- "Sum Mismatch > $0.02" --> Out2
    Verify --> DB["Commit Versioned Line Items + Audit Log"]
    DB --> Sync["Push Live Update to Mobile App"]
```

### Structured Tool & Output Contracts

#### 1. `extract_receipt` (Image -> JSON)
```json
{
  "vendor": "The Home Depot",
  "receipt_date": "2026-11-20",
  "currency": "USD",
  "printed_subtotal_cents": 12450,
  "printed_tax_cents": 1027,
  "printed_total_cents": 13477,
  "items": [
    {
      "raw_description": "HDX 12GA EXT CRD 25FT",
      "human_description": "25ft 12-Gauge Heavy-Duty Extension Cord",
      "quantity": 1,
      "unit": "ea",
      "unit_cost_cents": 3498,
      "line_cost_cents": 3498,
      "likely_personal_or_tool": false,
      "confidence": 0.97,
      "bbox_norm": [0.12, 0.34, 0.88, 0.39]
    }
  ]
}
```
*Note on `bbox_norm`: Normalized bounding box allows the mobile UI to display a zoomed crop of any low-confidence line (`confidence < 0.85`) right above the edit field.*

#### 2. `parse_voice_or_text_log` (Audio/Text -> Structured Actions)
Inputs: Audio file or text + Job context (`saved_rates`, `current_line_items`, `default_markup_pct`).
Outputs one or more deterministic ledger actions:
- `add_labor_item(description, date, hours, rate_cents | flat_cents, helper_name?)`
- `add_material_item(description, quantity, unit, cost_cents, apply_default_markup)`
- `apply_discount(target_section, percent | flat_cents, reason)`
- `update_line_item(line_item_id, patch)`
- `record_payment(amount_cents, method, type)`

#### 3. Deterministic Clarification Card Triggers (Rules Engine)
Rather than relying solely on the LLM to decide when to interrupt, deterministic rules emit 1-tap cards:

| Trigger Condition | 1-Tap Card Shown to Worker |
| :--- | :--- |
| **Long Hardware Receipt** (`items.length >= 8`) | *"Home Depot has 14 items (\$134.77). List every item or roll up into 'Hardware & Materials'?"* `[Roll Up]` `[List All]` |
| **Math Mismatch** (`abs(sum(items) + tax - printed_total) > 2 cents`) | *"Receipt total is \$134.77, extracted lines add to \$129.77 (\$5.00 difference). Review highlighted lines?"* `[Review Receipt]` `[Add \$5.00 Misc]` |
| **Duplicate Receipt** (same vendor + date + total within 24h) | *"Looks identical to a \$134.77 Home Depot receipt already in this job."* `[Keep Both]` `[Discard Duplicate]` |
| **Store Tax Already Paid** (`printed_tax_cents > 0` AND job has `tax_materials = true`) | *"Home Depot already charged \$10.27 tax. Avoid double-taxing?"* `[Use Pre-Tax + My Tax]` `[Use Taxed Total, No Extra Tax]` |
| **Markup Privacy Lock** (user sets `markup_pct > 0` on a receipt) | *"15% markup applied — store receipt image automatically hidden from client."* `[Got It]` |

### Deterministic Math Rules
- All monetary amounts are stored as **integers in cents** (`BIGINT` / `INTEGER`).
- Per line item:
  - `billable_unit_cents = round(cost_cents * (1 + markup_pct / 100))` (or explicit `override_unit_cents`).
  - `line_total_cents = round(quantity * billable_unit_cents)`.
- Per job:
  - `labor_subtotal_cents`, `materials_subtotal_cents`, `other_subtotal_cents`
  - `tax_cents`: computed strictly based on `job.tax_mode` (`none | materials_only | materials_and_labor`) and per-item `taxable` flag.
  - `total_cents = subtotal_cents - discount_cents + tax_cents`
  - `balance_due_cents = total_cents - sum(payments.amount_cents)`

---

## 4. System Architecture & Data Model

### High-Level Architecture

```mermaid
flowchart TB
    subgraph Mobile ["Mobile App (React Native / Expo)"]
        UI["Screens & Capture UI"]
        LocalDB["Local SQLite + Offline Queue"]
        OSHelper["OS Camera Blur/Edge Check"]
    end

    subgraph Cloud ["Backend Services (TypeScript / Node + Supabase or Postgres)"]
        API["REST / tRPC API + Auth"]
        Storage["S3 / R2 Encrypted Bucket (Receipts & Work Photos)"]
        Queue["Job Queue (Async AI Processing)"]
        Agent["Small AI Agent Service (Flash-Class Multimodal)"]
        Ledger["Deterministic Ledger & Math Engine"]
        PDF["HTML-to-PDF Renderer (Playwright)"]
    end

    subgraph Web ["Client Viewer (Next.js)"]
        BillPage["/b/[shareToken] Interactive Bill"]
    end

    UI <--> LocalDB
    UI --> OSHelper
    LocalDB <--> API
    Mobile --> Storage
    API --> Queue --> Agent --> Ledger --> API
    BillPage <--> API
    BillPage --> Storage
    BillPage --> PDF
```

### Offline-First Sync Protocol
1. Every Job, EvidenceItem, LineItem, and Timer session is created locally first with a **client-generated UUIDv7** in local SQLite (`expo-sqlite` / Drizzle).
2. Receipt photos, work photos, and voice recordings are saved to local app storage and enqueued in an `upload_queue` table.
3. When network connectivity is detected, the background sync worker:
   - Requests presigned upload URLs and uploads compressed media (JPEG max 1600px width for receipts—crisp text, ~250 KB/image; M4A/Opus for voice notes).
   - POSTs the evidence record to trigger the async Cloud AI Agent.
   - Pulls back extracted line items and clarification cards via lightweight polling / realtime subscription.
4. Every AI mutation is idempotent (`evidence_id` keyed) and recorded in `agent_audit_log` so any AI edit can be cleanly undone with 1 tap.

### Core Database Schema (Postgres)

```mermaid
erDiagram
    USER ||--o{ JOB : owns
    USER ||--o{ RATE_PRESET : saves
    JOB ||--o{ EVIDENCE_ITEM : captures
    JOB ||--o{ LINE_ITEM : contains
    JOB ||--o{ CLARIFICATION_CARD : surfaces
    JOB ||--o{ PAYMENT : records
    JOB ||--o{ BILL_VIEW : tracks
    EVIDENCE_ITEM ||--o{ LINE_ITEM : extracts
```

#### Key Tables & v2 Extensibility
- **`users`**: `id`, `auth_provider`, `display_name`, `business_name`, `trade_type`, `phone`, `email`, `license_number`, `logo_url`, `default_hourly_cents`, `default_markup_pct`, `default_tax_rate_bps` (basis points, e.g. `825` = 8.25%), `default_tax_mode`, `payment_methods_json`, `plan_tier` (`free | pro`).
- **`rate_presets`**: `id`, `user_id`, `label` (e.g., `"Standard Labor"`, `"Helper Rate"`, `"Emergency Callout"`), `unit` (`hr | flat | mi`), `rate_cents`.
- **`jobs`**: `id`, `user_id`, `lens_type` (default `'job_materials'`, extensible for v2 `'services' | 'group_split' | 'project_ledger'`), `title`, `client_name`, `client_contact`, `status` (`draft | sent | partial | paid`), `tax_rate_bps`, `tax_mode`, `discount_cents`, `share_token`, `sent_at`, `created_at`.
- **`evidence_items`**: `id`, `job_id`, `type` (`receipt_photo | work_photo | voice_note | text`), `storage_key`, `local_uri`, `status` (`queued_offline | uploading | processing | ready | failed`), `vendor`, `evidence_date`, `printed_subtotal_cents`, `printed_tax_cents`, `printed_total_cents`, `pricing_mode` (`pass_through | markup | hidden`), `markup_pct`, `privacy_locked` (bool), `raw_ai_json`.
- **`line_items`**: `id`, `job_id`, `evidence_id` (nullable), `section` (`labor | materials | other`), `description`, `raw_description`, `item_date`, `quantity_decimal`, `unit` (`hr | ea | flat | mi`), `cost_cents`, `markup_pct`, `override_unit_cents`, `taxable` (bool), `excluded` (bool), `show_proof_to_client` (bool), `confidence_score`, `bbox_json`, `sort_order`.
- **`clarification_cards`**: `id`, `job_id`, `evidence_id`, `card_type`, `prompt_text`, `options_json`, `resolved_action`, `status` (`pending | resolved | dismissed`).
- **`payments`**: `id`, `job_id`, `amount_cents`, `payment_type` (`deposit | partial | full`), `method` (`venmo | zelle | cash_app | paypal | check | cash | other`), `paid_at`, `note`.
- **`bill_views`**: `id`, `job_id`, `viewed_at`, `viewer_ip_hash`, `user_agent` (powers `"Viewed by client"` status).
- **`agent_audit_log`**: `id`, `job_id`, `action_summary`, `before_snapshot_json`, `after_snapshot_json`, `undone` (bool), `created_at`.

---

## 5. Monetization & Unit Economics (Low-Cost Accessible Model)

> [!NOTE]
> **Working Baseline (Subject to Refinement Post-Build):** Pricing and feature boundaries below reflect the goal of keeping the app affordable and high-value for solo tradespeople, with final tier packaging to be validated once core features are built.

### Free vs. Single Pro Tier

| Capability | Free Tier *(100% Complete Utility)* | Pro Tier *(~ \$4.99/mo or \$45/yr — Prestige + Speed)* |
| :--- | :--- | :--- |
| **Core Job & Receipt Billing** | Unlimited jobs, **single-scan** receipt capture, voice logs, multimodal Agent Chat, job timer, web bill links & PDF export *(generous anti-abuse fair-use guard)* | Unlimited + **`⚡ Batch` Multi-Receipt Parallel Scan** + **Fast-Lane Priority AI** |
| **Smart Markup & Privacy Lock** | Manual per-receipt markup & auto-privacy lock | **Agent Standing Memory / Auto-Rules** + **Job Profit View** + **Monthly Take-Home & Margin Cockpit** |
| **In-App Ads** | Subtle, non-intrusive banner ad in worker's app *(strictly NEVER on client-facing bills)* | **Zero Ads** |
| **Client Bill Branding & Polish** | Clean monochrome utility invoice, compact photo link, small `"Itemized with Tally"` footer | **Branded Forest Studio Header**, custom logo, **`✓ Licensed & Insured`** badge, **Before/After Photo Showcase**, optional user-authored **Thank-You Note** *(never default warranty text)*, zero watermark |
| **Business & Tax Power Tools** | Basic job list | **Client History Directory** + **Pro Tax CSV Export** *(zipped multi-receipt PDF bundle deferred to v1.1)* |

### Unit Economics Sanity Check
- **AI Cost:** Flash-class multimodal inference costs ~**\$0.001 – \$0.002** per receipt/voice note. A busy solo handyman capturing **80 inputs/month** costs ~**\$0.12 – \$0.16/month** in AI API calls.
- **Storage & Bandwidth:** Compressed receipt/work photos (~250 KB each) on Cloudflare R2 / S3 cost **< \$0.02/user/month**.
- **Takeaway:** Even at an ultra-accessible **\$4.99/mo** (after ~15% Apple/Google Small Business Program fee = ~\$4.24 net), gross margin per Pro subscriber exceeds **90%**, while modest banner-ad CPMs + Pro conversions easily subsidize active Free-tier users.

---

## 6. v1 Engineering Milestones & Post-v1 Roadmap

### v1 Build Plan (8-Week Target)
- **Phase 1 — Foundation & Auth (Weeks 1–2):**
  - Turborepo monorepo (`apps/mobile` Expo, `apps/web` Next.js, `packages/ledger` shared TypeScript deterministic math engine + Zod schemas).
  - Postgres schema + Auth (Apple / Google / Phone OTP) + Business Profile settings.
  - Local SQLite schema + offline sync queue skeleton.
- **Phase 2 — Capture & Small AI Agent (Weeks 3–4):**
  - Camera capture (receipt + work photo) with lightweight blur warning, Hold-to-Talk voice recorder, and 1-tap Job Timer.
  - Presigned media uploads + Async Cloud Agent pipeline (Flash-class structured extraction, SKU humanization, audio parsing).
  - Deterministic reconciliation checks + 1-Tap Clarification Cards (`Roll Up`, `Math Mismatch`, `Duplicate`, `Store Tax`).
- **Phase 3 — Smart Markup, Privacy Lock & Live Bill (Weeks 5–6):**
  - Receipt Triage Sheet (exclude non-job items, Pass-Through vs. Markup Privacy Lock, low-confidence cropped-image inline editor).
  - Live Bill screen with per-category tax (`Materials Only` vs. `Materials + Labor`), inline editing, quick natural-language edit command bar, and Undo log.
  - Payment deep links configuration + Record Payment/Deposit tracking.
- **Phase 4 — Web Bill Viewer, PDF & Launch Polish (Weeks 7–8):**
  - Next.js `/b/[shareToken]` responsive client bill with zoomable proof drawer, `"Viewed"` telemetry, and server-side matching PDF generation.
  - In-app banner ad slot (Free) + RevenueCat Pro subscription hooks + TestFlight / Google Play internal beta with real tradespeople.

### v2+ Expansion Roadmap (Powered by the Same Core Engine)
1. **Tradesperson Power-Ups:** Lightweight upfront Estimates/Quotes (1-tap convert to Job), Stripe Connect (Card & Apple Pay with auto-paid sync), Recurring Maintenance Jobs (lawn/pool/cleaning), Email receipt forwarding.
2. **Unlocking Adjacent Lenses:**
   - **Services Lens** (Tutors, coaches, nannies — session calendars & recurring monthly bills)
   - **Group Split Lens** (Friends splitting trips — multi-payer assignment & settle-up graph)
   - **Project Ledger Lens** (Wedding/event planners — multi-vendor tracking, Budget vs. Actual, client receipt packets)
