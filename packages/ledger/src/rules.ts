import { formatCents } from "./calculator";
import type { EvidenceItem, ExtractedReceipt, JobConfig } from "./schemas";

export interface ClarificationOption {
  id: string;
  label: string;
  emphasis?: "primary" | "secondary" | "danger";
}

export interface ClarificationCardDraft {
  cardType:
    | "long_receipt_rollup"
    | "math_mismatch"
    | "duplicate_receipt"
    | "store_tax_double_tax"
    | "low_confidence_lines";
  promptText: string;
  options: ClarificationOption[];
  metadata: Record<string, unknown>;
}

/**
 * Deterministic Clarification Card Engine.
 * Evaluates extracted receipt JSON against job state to emit crisp 1-tap cards
 * instead of forcing the worker into an open-ended chat loop.
 */
export function evaluateReceiptClarifications(params: {
  receipt: ExtractedReceipt;
  job: JobConfig;
  existingEvidence: EvidenceItem[];
}): ClarificationCardDraft[] {
  const { receipt, job, existingEvidence } = params;
  const cards: ClarificationCardDraft[] = [];

  // 1. Duplicate receipt check (same vendor + printed total + date)
  const duplicate = existingEvidence.find(
    (e) =>
      e.type === "receipt_photo" &&
      e.vendor?.toLowerCase() === receipt.vendor.toLowerCase() &&
      e.printedTotalCents === receipt.printed_total_cents &&
      e.evidenceDate === receipt.receipt_date
  );
  if (duplicate) {
    cards.push({
      cardType: "duplicate_receipt",
      promptText: `Looks identical to a ${formatCents(receipt.printed_total_cents)} ${receipt.vendor} receipt already in this job.`,
      options: [
        { id: "discard_duplicate", label: "Discard Duplicate", emphasis: "danger" },
        { id: "keep_both", label: "Keep Both", emphasis: "secondary" }
      ],
      metadata: { duplicateEvidenceId: duplicate.id }
    });
  }

  // 2. Deterministic Math Reconciliation Check (> $0.02 delta)
  const extractedSumCents = receipt.items.reduce((sum, item) => sum + item.line_cost_cents, 0);
  const expectedTotalCents = extractedSumCents + receipt.printed_tax_cents;
  const deltaCents = receipt.printed_total_cents - expectedTotalCents;

  if (Math.abs(deltaCents) > 2) {
    cards.push({
      cardType: "math_mismatch",
      promptText: `Receipt total is ${formatCents(receipt.printed_total_cents)}, but extracted items + tax sum to ${formatCents(expectedTotalCents)} (${formatCents(Math.abs(deltaCents))} difference).`,
      options: [
        { id: "review_receipt", label: "Review Highlighted Lines", emphasis: "primary" },
        {
          id: "add_adjustment",
          label: `Add ${formatCents(deltaCents)} Adjustment`,
          emphasis: "secondary"
        }
      ],
      metadata: { deltaCents, extractedSumCents, expectedTotalCents }
    });
  }

  // 3. Double-Tax Protection (store receipt already includes sales tax AND job taxes materials)
  if (
    receipt.printed_tax_cents > 0 &&
    job.taxRateBps > 0 &&
    job.taxMode !== "none"
  ) {
    cards.push({
      cardType: "store_tax_double_tax",
      promptText: `${receipt.vendor} already charged ${formatCents(receipt.printed_tax_cents)} sales tax. Avoid double-taxing your client?`,
      options: [
        { id: "pass_taxed_cost_no_extra_tax", label: "Bill Taxed Total (No Extra Tax)", emphasis: "primary" },
        { id: "use_pretax_apply_my_tax", label: "Use Pre-Tax + Apply My Tax", emphasis: "secondary" }
      ],
      metadata: { printedTaxCents: receipt.printed_tax_cents }
    });
  }

  // 4. Long Hardware Receipt Roll-Up Suggestion (>= 8 items)
  if (receipt.items.length >= 8) {
    cards.push({
      cardType: "long_receipt_rollup",
      promptText: `${receipt.vendor} receipt has ${receipt.items.length} items (${formatCents(receipt.printed_total_cents)}). Roll up into one line or list all ${receipt.items.length}?`,
      options: [
        { id: "rollup_materials", label: `Roll Up (${receipt.vendor} Materials)`, emphasis: "primary" },
        { id: "list_all_items", label: `List All ${receipt.items.length} Items`, emphasis: "secondary" }
      ],
      metadata: { itemCount: receipt.items.length }
    });
  }

  // 5. Low-confidence OCR digits check
  const lowConfidenceCount = receipt.items.filter((i) => i.confidence < 0.85).length;
  if (lowConfidenceCount > 0) {
    cards.push({
      cardType: "low_confidence_lines",
      promptText: `${lowConfidenceCount} blurry line${lowConfidenceCount > 1 ? "s" : ""} on ${receipt.vendor} receipt need a quick 1-tap check.`,
      options: [{ id: "open_triage", label: "Check Blurry Lines", emphasis: "primary" }],
      metadata: { lowConfidenceCount }
    });
  }

  return cards;
}
