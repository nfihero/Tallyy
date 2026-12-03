import { z } from "zod";

export const LensTypeSchema = z.enum([
  "job_materials", // v1 default: Blue-collar & tradespeople
  "services",      // v2: Tutors, coaches, freelancers
  "group_split",   // v2: Friends splitting trips
  "project_ledger" // v2: Wedding & event planners
]);

export const JobStatusSchema = z.enum([
  "draft",
  "sent",
  "partial",
  "paid"
]);

export const TaxModeSchema = z.enum([
  "none",
  "materials_only",
  "materials_and_labor"
]);

export const PricingModeSchema = z.enum([
  "transparent_fee", // Default: Items shown at receipt cost + explicit disclosed Markup Fee line on bill; receipt proof verifiable
  "pass_through",    // 0% markup; bill at exact receipt cost with receipt proof attachable
  "markup",          // Disclosed Markup Fee line with optional hidden raw receipt image
  "hidden"           // Internal-only evidence; never shown to client
]);

export const LineSectionSchema = z.enum(["labor", "materials", "other"]);

export const LineUnitSchema = z.enum(["hr", "ea", "flat", "mi"]);

export const EvidenceTypeSchema = z.enum([
  "receipt_photo",
  "work_photo",
  "voice_note",
  "text"
]);

export const SyncStatusSchema = z.enum([
  "queued_offline",
  "uploading",
  "processing",
  "ready",
  "failed"
]);

export const BBoxNormSchema = z.tuple([
  z.number().min(0).max(1),
  z.number().min(0).max(1),
  z.number().min(0).max(1),
  z.number().min(0).max(1)
]);

export const LineItemSchema = z.object({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  evidenceId: z.string().uuid().nullable().default(null),
  section: LineSectionSchema,
  description: z.string().min(1),
  rawDescription: z.string().nullable().default(null),
  itemDate: z.string().nullable().default(null),
  quantity: z.number().nonnegative(),
  unit: LineUnitSchema,
  /** Worker's internal unit cost in integer cents */
  costCents: z.number().int().nonnegative(),
  /** Markup percentage (e.g. 15 = 15%). Applies to costCents unless overrideUnitCents is set */
  markupPct: z.number().min(0).max(500).default(0),
  /** Optional explicit unit price override in integer cents */
  overrideUnitCents: z.number().int().nonnegative().nullable().default(null),
  taxable: z.boolean().default(true),
  /** Excluded personal/other-job items from a multi-job store receipt */
  excluded: z.boolean().default(false),
  /** Whether client can tap to view source receipt/work photo */
  showProofToClient: z.boolean().default(true),
  confidenceScore: z.number().min(0).max(1).default(1),
  bboxNorm: BBoxNormSchema.nullable().default(null),
  sortOrder: z.number().int().default(0)
});

export const EvidenceItemSchema = z.object({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  type: EvidenceTypeSchema,
  storageKey: z.string().nullable().default(null),
  localUri: z.string().nullable().default(null),
  status: SyncStatusSchema.default("queued_offline"),
  vendor: z.string().nullable().default(null),
  evidenceDate: z.string().nullable().default(null),
  printedSubtotalCents: z.number().int().nonnegative().nullable().default(null),
  printedTaxCents: z.number().int().nonnegative().nullable().default(null),
  printedTotalCents: z.number().int().nonnegative().nullable().default(null),
  pricingMode: PricingModeSchema.default("transparent_fee"),
  markupPct: z.number().min(0).max(500).default(15),
  /** True only when worker explicitly chooses to hide raw receipt image */
  privacyLocked: z.boolean().default(false)
});

export const PaymentMethodSchema = z.enum([
  "venmo",
  "zelle",
  "cash_app",
  "paypal",
  "check",
  "cash",
  "other"
]);

export const PaymentSchema = z.object({
  id: z.string().uuid(),
  jobId: z.string().uuid(),
  amountCents: z.number().int().positive(),
  paymentType: z.enum(["deposit", "partial", "full"]),
  method: PaymentMethodSchema,
  paidAt: z.string(),
  note: z.string().nullable().default(null)
});

export const JobConfigSchema = z.object({
  id: z.string().uuid(),
  lensType: LensTypeSchema.default("job_materials"),
  title: z.string().min(1),
  clientName: z.string().min(1),
  status: JobStatusSchema.default("draft"),
  /** Tax rate in basis points (e.g. 825 = 8.25%) */
  taxRateBps: z.number().int().min(0).max(2500).default(0),
  taxMode: TaxModeSchema.default("materials_only"),
  discountCents: z.number().int().nonnegative().default(0)
});

/** Structured JSON schema expected from the Small AI Agent for receipt extraction */
export const ExtractedReceiptItemSchema = z.object({
  raw_description: z.string().min(1),
  human_description: z.string().min(1),
  quantity: z.number().positive(),
  unit: LineUnitSchema.default("ea"),
  unit_cost_cents: z.number().int().nonnegative(),
  line_cost_cents: z.number().int().nonnegative(),
  likely_personal_or_tool: z.boolean().default(false),
  confidence: z.number().min(0).max(1),
  bbox_norm: BBoxNormSchema.nullable().default(null)
});

export const ExtractedReceiptSchema = z.object({
  vendor: z.string().min(1),
  receipt_date: z.string().nullable(),
  currency: z.string().default("USD"),
  printed_subtotal_cents: z.number().int().nonnegative().nullable(),
  printed_tax_cents: z.number().int().nonnegative().default(0),
  printed_total_cents: z.number().int().nonnegative(),
  items: z.array(ExtractedReceiptItemSchema)
});

/** Structured JSON actions emitted by the Small AI Agent from voice/text input */
export const AgentActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add_labor_item"),
    description: z.string().min(1),
    item_date: z.string().nullable().default(null),
    hours: z.number().positive().nullable().default(null),
    rate_cents: z.number().int().nonnegative().nullable().default(null),
    flat_cents: z.number().int().nonnegative().nullable().default(null),
    helper_name: z.string().nullable().default(null)
  }),
  z.object({
    action: z.literal("add_material_item"),
    description: z.string().min(1),
    quantity: z.number().positive().default(1),
    unit: LineUnitSchema.default("ea"),
    cost_cents: z.number().int().nonnegative(),
    apply_default_markup: z.boolean().default(true)
  }),
  z.object({
    action: z.literal("apply_discount"),
    percent: z.number().min(0).max(100).nullable().default(null),
    flat_cents: z.number().int().nonnegative().nullable().default(null),
    target_section: z.enum(["all", "labor", "materials"]).default("all"),
    reason: z.string().nullable().default(null)
  }),
  z.object({
    action: z.literal("record_payment"),
    amount_cents: z.number().int().positive(),
    payment_type: z.enum(["deposit", "partial", "full"]).default("partial"),
    method: PaymentMethodSchema.default("other"),
    note: z.string().nullable().default(null)
  })
]);

export type LensType = z.infer<typeof LensTypeSchema>;
export type JobStatus = z.infer<typeof JobStatusSchema>;
export type TaxMode = z.infer<typeof TaxModeSchema>;
export type PricingMode = z.infer<typeof PricingModeSchema>;
export type LineItem = z.infer<typeof LineItemSchema>;
export type EvidenceItem = z.infer<typeof EvidenceItemSchema>;
export type Payment = z.infer<typeof PaymentSchema>;
export type JobConfig = z.infer<typeof JobConfigSchema>;
export type ExtractedReceipt = z.infer<typeof ExtractedReceiptSchema>;
export type AgentAction = z.infer<typeof AgentActionSchema>;
