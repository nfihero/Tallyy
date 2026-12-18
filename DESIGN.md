# Design System — Tally v1

## Surface Mode & Philosophy

- **Mode:** `Operate` (with `Read` clarity on the Client Web Bill `/b/[token]`).
- **Design POV:** **Craftsman's Field Ledger** — tactile, calm, outdoor-legible precision. The app feels like a trusted modern trade tool (grounded evergreen Forest palette, crisp hairlines, unmistakable tabular numbers, zero decorative clutter), never like intimidating enterprise accounting software or generic SaaS.
- **Native Respect:** iOS follows Human Interface Guidelines (safe areas, edge-swipe back, sheets for triage, grouped inset lists for Settings/Account, SF Pro + SF Symbols). Android follows Material 3 (edge-to-edge insets, predictive Back, 48dp touch targets, Roboto, tonal elevation, snackbars with inline Undo).

---

## Color Tokens (Forest Craft System)

### Light Mode (Default — Outdoor & Job-Site Legible)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#F4F7F5` | Warm stone-tinted app background |
| `--bg-surface` | `#FFFFFF` | Elevated cards, grouped lists, bill sheet |
| `--bg-subtle` | `#EBF1EE` | Inactive segmented controls, neutral chips |
| `--border-hairline` | `#D7E2DC` | 1px subtle dividers & input borders |
| `--ink-primary` | `#0D1F1C` | Headings, line item names, dollar totals |
| `--ink-secondary` | `#4A615C` | Metadata, dates, units, subtitles (>= 4.5:1) |
| `--accent-primary` | `#0F766E` | Primary actions, active tab indicator, selected pills |
| `--accent-deep` | `#0B4F4A` | Pro Studio Client Bill header, pressed states, profit cockpit |
| `--accent-tint` | `#E3F2EF` | License bubbles, soft badges, secondary action fills |
| `--on-accent-muted` | `#C7EAE4` | Tinted secondary copy on dark Forest surfaces (never gray!) |
| `--status-profit` | `#047857` | Net take-home, positive margins, paid badges |
| `--status-warning-bg` | `#FEF3C7` | Blurry OCR crops, offline queue banner, 1-tap clarification cards |
| `--status-warning-ink` | `#92400E` | High-contrast amber text on warning backgrounds |
| `--status-danger` | `#BE123C` | Destructive actions, live recording indicator, Undo |

### Dark Mode (First-Class — Truck Cab / Dusk)
| Token | Hex / Value | Usage |
| :--- | :--- | :--- |
| `--bg-canvas` | `#091311` | Deep pine-charcoal canvas |
| `--bg-surface` | `#10201D` | Elevated cards & grouped lists |
| `--border-hairline` | `#1E3530` | Crisp dark dividers |
| `--ink-primary` | `#ECFDF5` | High-contrast primary copy |
| `--ink-secondary` | `#9BB5AE` | Tinted secondary copy |
| `--accent-primary` | `#14B8A6` | High-contrast interactive teal on dark surfaces |

---

## Typography & Numeric Discipline

- **Font Family:** One native system sans family per platform (`SF Pro` on iOS, `Roboto` on Android, `system-ui` on Web). No decorative display fonts on UI controls or labels.
- **Monospace Rule:** Reserved strictly for raw store receipt SKUs (`SIMP H2.5A HURR TIE`) and thermal slip previews—never used as a generic "tech" costume.
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` is **mandatory** on all dollar totals, subtotals, hourly rates, margin percentages, and live Job Timer readouts so digits never jitter.
- **Type Scale (Tight Operate Ratio):**
  - Hero Balance Due: `28–32px`, `font-weight: 800`, tracking `-0.025em`
  - Screen Title: `20–22px`, `font-weight: 800`, tracking `-0.02em`
  - Section Heading / Card Title: `15–16px`, `font-weight: 700`
  - Body / Line Item: `14px`, `font-weight: 500–600`
  - Metadata / Labels: `12px` floor (never below `11pt` on iOS), `font-weight: 500–600`

---

## Iconography & Craft Floor Rules

- **Zero Emojis as UI Icons:** Never use Unicode emojis (`🧾`, `🎙️`, `🔒`, `⚡`, `🎁`, `★`) as interface icons. Use one consistent **1.75px stroke** vector icon set (`SF Symbols` on iOS / `lucide-react-native` & authored SVG on Android/Web).
- **No Redundant Eyebrows/Kickers:** Let headings carry their own weight without decorative uppercase kickers above every title.
- **No Nested Cards:** Separate related items inside a card with clean hairline dividers (`--border-hairline`) instead of stacking rounded boxes inside rounded boxes.
- **Touch Targets:** Minimum `44x44 pt` (iOS) / `48x48 dp` (Android) on every primary action, capture button, stepper, and tab.
- **Motion:** Fast state-conveying transitions (`150–220ms`, ease-out). No decorative page-load choreography. Honor OS Reduce Motion.

---

## Key Screen Architecture (Locked v1)

1. **Auth & Onboarding (No-Friction Entry):**
   - Sign-In (v1.0): Monogram mark, punchy headline, 3 clean icon-backed value pills, full-width Apple / Google / Email Code buttons *(Phone SMS OTP deferred to v1.1)*, and transparent **"5 days of Pro free — no credit card required"** callout.
   - Step 1 (Profile): Business Name, Primary Trade chips (incl. `Other` -> inline input), Default Hourly Rate (`$15/$25/$55/$100` presets + `±$5` stepper + fill-in-the-blank), iOS-style multi-bubble License/Cert token field.
   - Step 2 (Payments & Tax): Zero-fee Venmo / Zelle / Cash App handles + default per-category tax rule. Both steps skippable.
2. **Top App Navigation (`Jobs` | `Clients` | `Account`):**
   - Clean 3-tab bar at the top of signed-in pages with Forest active underline; hidden during Auth/Onboarding. Business Settings lives cleanly inside `Account` (`Plan & Account | Business Settings` sub-switch) to avoid top-right overlap.
3. **Jobs Dashboard (Overall + Per-Job Margins in Pro/Trial):**
   - Pro / 5-Day Trial: **Monthly Take-Home & Margin Cockpit** at top (Total Billed, Materials Cost, Net Take-Home, Margin % bar) + **Per-Job Margin strip** (`Net $354 · 74% margin` + proportional bar) integrated cleanly into every job card.
   - Free: Clean active jobs list + subtle bottom banner ad (never modal, never on client bills).
   - Persistent Capture Dock: `Snap Receipt` (single-scan Free) + `Voice Log` + `Batch` (Pro/Trial multi-scan).
4. **Job Workspace (`Stream` | `Agent` | `Bill`):**
   - Compact header with 1-tap Start/Pause **Job Timer** pill.
   - **`Stream`:** Pinned 1-tap Clarification Cards (`Discuss` jumps to Agent), chronological evidence feed with offline sync status.
   - **`Agent`:** Context pill (`Discussing: Home Depot #4092`), quick starter chips, thread with inline **`Applied — Undo`** action receipts, and **Multimodal Composer Bar** (Camera attach tray + Live Mic recorder + Text input).
   - **`Bill`:** Live WYSIWYG preview + `Client View` vs. `Profit View` (Pro/Trial) + `Tax Export`.
5. **Receipt Triage & Markup Controls:**
   - **Changeable Markup %:** Quick chips (`0% / 10% / 15% / 20%`), `− / +` stepper, and fill-in-the-blank `%` input.
   - **Transparent Mode (Default):** Line items show exact receipt costs, store slip remains verifiable, and any markup > 0% is **always** disclosed clearly as a separate **`Materials Markup Fee (X%)`** line on the customer's bill. Includes an optional `Hide Store Slip` toggle (the markup fee itself still stays disclosed on the bill).
   - Blurry-digit cropped verification bar, 1-tap exclude checkboxes for personal/other-job items, and `Ask Agent` jump.
6. **Client Web Bill (`/b/[token]` — Zero Login, Zero Ads):**
   - **Free:** Clean neutral utility invoice + compact photo view + subtle `"Itemized with Tally"` footer.
   - **Pro / Trial:** Deep Forest branded header banner, custom monogram/logo, `Licensed & Insured` + license pills, side-by-side Before/After photo showcase, optional user-authored thank-you note (never default legal/warranty language), zero watermark.
   - **Mandatory Payment Disclaimer (All Tiers):** Placed directly under the Zero-Fee Payment Options strip stating clearly that Tally only links to the contractor's external payment accounts and that account/payment verification lies strictly between buyer and seller.
