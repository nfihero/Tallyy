import { describe, expect, it } from "vitest";
import { calculateJobTotals } from "./calculator";
import { evaluateReceiptClarifications } from "./rules";
import type { EvidenceItem, ExtractedReceipt, JobConfig, LineItem, Payment } from "./schemas";

const JOB_ID = "11111111-1111-4111-8111-111111111111";
const EV_ID = "22222222-2222-4222-8222-222222222222";

describe("@tally/ledger deterministic engine", () => {
  it("computes transparent disclosed markup fee by default while keeping receipt proof visible", () => {
    const job: JobConfig = {
      id: JOB_ID,
      lensType: "job_materials",
      title: "Miller Deck Repair",
      clientName: "Sarah Miller",
      status: "draft",
      taxRateBps: 825, // 8.25%
      taxMode: "materials_only",
      discountCents: 0
    };

    const evidence: Record<string, EvidenceItem> = {
      [EV_ID]: {
        id: EV_ID,
        jobId: JOB_ID,
        type: "receipt_photo",
        storageKey: "receipts/hd-1.jpg",
        localUri: null,
        status: "ready",
        vendor: "The Home Depot",
        evidenceDate: "2026-11-20",
        printedSubtotalCents: 10000,
        printedTaxCents: 825,
        printedTotalCents: 10825,
        pricingMode: "transparent_fee",
        markupPct: 15,
        privacyLocked: false
      }
    };

    const items: LineItem[] = [
      {
        id: "33333333-3333-4333-8333-333333333333",
        jobId: JOB_ID,
        evidenceId: null,
        section: "labor",
        description: "Deck joist replacement & ledger flashing",
        rawDescription: null,
        itemDate: "2026-11-20",
        quantity: 4,
        unit: "hr",
        costCents: 8500,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: true,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 1,
        bboxNorm: null,
        sortOrder: 0
      },
      {
        id: "44444444-4444-4444-8444-444444444444",
        jobId: JOB_ID,
        evidenceId: EV_ID,
        section: "materials",
        description: "Simpson Hurricane Tie Brackets (10-Pack)",
        rawDescription: "SIMP H2.5A HURR TIE 10PK",
        itemDate: "2026-11-20",
        quantity: 2,
        unit: "ea",
        costCents: 5000,
        markupPct: 15, // Base $100.00 + explicit $15.00 Materials Markup Fee
        overrideUnitCents: null,
        taxable: true,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 0.98,
        bboxNorm: null,
        sortOrder: 1
      },
      {
        id: "55555555-5555-4555-8555-555555555555",
        jobId: JOB_ID,
        evidenceId: EV_ID,
        section: "materials",
        description: "Gatorade (Personal)",
        rawDescription: "GATORADE 28OZ",
        itemDate: "2026-11-20",
        quantity: 1,
        unit: "ea",
        costCents: 349,
        markupPct: 0,
        overrideUnitCents: null,
        taxable: true,
        excluded: true,
        showProofToClient: false,
        confidenceScore: 0.99,
        bboxNorm: null,
        sortOrder: 2
      }
    ];

    const payments: Payment[] = [
      {
        id: "66666666-6666-4666-8666-666666666666",
        jobId: JOB_ID,
        amountCents: 15000,
        paymentType: "deposit",
        method: "zelle",
        paidAt: "2026-11-19T15:00:00Z",
        note: "Materials deposit"
      }
    ];

    const totals = calculateJobTotals(job, items, payments, evidence);

    expect(totals.laborSubtotalCents).toBe(34000);       // 4 * $85
    expect(totals.materialsSubtotalCents).toBe(10000);   // Exact receipt cost ($100.00)
    expect(totals.materialsMarkupFeeCents).toBe(1500);   // Disclosed 15% markup fee ($15.00)
    expect(totals.effectiveMarkupPct).toBe(15);
    expect(totals.subtotalCents).toBe(45500);            // $340 + $100 + $15
    expect(totals.taxableBaseCents).toBe(11500);         // Materials + markup fee
    expect(totals.taxCents).toBe(949);                   // round(11500 * 0.0825) = 949
    expect(totals.totalCents).toBe(46449);
    expect(totals.balanceDueCents).toBe(31449);
    expect(totals.internalMaterialsCostCents).toBe(10000);
    expect(totals.internalMarkupProfitCents).toBe(1500);

    // Transparent mode keeps receipt proof verifiable alongside disclosed markup fee
    const materialLine = totals.lines.find((l) => l.item.section === "materials");
    expect(materialLine?.effectiveShowProofToClient).toBe(true);
  });

  it("hides raw receipt proof when privacyLocked is explicitly enabled while still disclosing markup fee", () => {
    const job: JobConfig = {
      id: JOB_ID,
      lensType: "job_materials",
      title: "Custom Job",
      clientName: "Alex",
      status: "draft",
      taxRateBps: 0,
      taxMode: "none",
      discountCents: 0
    };

    const evidence: Record<string, EvidenceItem> = {
      [EV_ID]: {
        id: EV_ID,
        jobId: JOB_ID,
        type: "receipt_photo",
        storageKey: "receipts/hd-2.jpg",
        localUri: null,
        status: "ready",
        vendor: "Home Depot",
        evidenceDate: "2026-11-20",
        printedSubtotalCents: 10000,
        printedTaxCents: 0,
        printedTotalCents: 10000,
        pricingMode: "markup",
        markupPct: 12,
        privacyLocked: true
      }
    };

    const items: LineItem[] = [
      {
        id: "44444444-4444-4444-8444-444444444444",
        jobId: JOB_ID,
        evidenceId: EV_ID,
        section: "materials",
        description: "Copper Pipe",
        rawDescription: "COPPER 1/2",
        itemDate: "2026-11-20",
        quantity: 1,
        unit: "ea",
        costCents: 10000,
        markupPct: 12,
        overrideUnitCents: null,
        taxable: false,
        excluded: false,
        showProofToClient: true,
        confidenceScore: 0.98,
        bboxNorm: null,
        sortOrder: 0
      }
    ];

    const totals = calculateJobTotals(job, items, [], evidence);
    expect(totals.materialsMarkupFeeCents).toBe(1200);
    expect(totals.effectiveMarkupPct).toBe(12);
    expect(totals.lines[0]?.effectiveShowProofToClient).toBe(false);
  });

  it("emits double-tax and math-mismatch clarification cards deterministically", () => {
    const job: JobConfig = {
      id: JOB_ID,
      lensType: "job_materials",
      title: "Sink Repair",
      clientName: "Mark Lee",
      status: "draft",
      taxRateBps: 800,
      taxMode: "materials_only",
      discountCents: 0
    };

    const receipt: ExtractedReceipt = {
      vendor: "Lowe's",
      receipt_date: "2026-11-20",
      currency: "USD",
      printed_subtotal_cents: 5000,
      printed_tax_cents: 400,
      printed_total_cents: 5900,
      items: [
        {
          raw_description: "SHARKBITE 1/2 TEE",
          human_description: "1/2-Inch Push-to-Connect Brass Tee",
          quantity: 2,
          unit: "ea",
          unit_cost_cents: 2500,
          line_cost_cents: 5000,
          likely_personal_or_tool: false,
          confidence: 0.94,
          bbox_norm: null
        }
      ]
    };

    const cards = evaluateReceiptClarifications({
      receipt,
      job,
      existingEvidence: []
    });

    expect(cards.map((c) => c.cardType)).toContain("math_mismatch");
    expect(cards.map((c) => c.cardType)).toContain("store_tax_double_tax");
  });
});
