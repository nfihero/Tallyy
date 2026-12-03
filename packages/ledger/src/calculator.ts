import type { EvidenceItem, JobConfig, LineItem, Payment } from "./schemas";

export interface ComputedLineItem {
  item: LineItem;
  /** Unit price displayed on the item line (receipt cost in transparent_fee mode) */
  billableUnitCents: number;
  lineCostCents: number;
  /** Line total before transparent markup fee */
  lineBillableCents: number;
  /** Explicit disclosed markup fee contributed by this item (always shown as a fee on bill) */
  lineMarkupFeeCents: number;
  lineProfitCents: number;
  isTaxed: boolean;
  /** Allows client proof viewing in pass_through and transparent_fee modes unless explicitly hidden */
  effectiveShowProofToClient: boolean;
}

export interface JobTotals {
  lines: ComputedLineItem[];
  laborSubtotalCents: number;
  /** Base materials subtotal (at receipt cost / override before disclosed markup fee) */
  materialsSubtotalCents: number;
  /** Always-disclosed Materials Markup Fee shown clearly on the customer's bill */
  materialsMarkupFeeCents: number;
  /** Weighted/effective markup % across marked-up materials (for display label e.g. "15%") */
  effectiveMarkupPct: number;
  otherSubtotalCents: number;
  subtotalCents: number;
  discountCents: number;
  taxableBaseCents: number;
  taxCents: number;
  totalCents: number;
  paidCents: number;
  balanceDueCents: number;
  /** Internal worker-only profit tracking */
  internalMaterialsCostCents: number;
  internalMarkupProfitCents: number;
  internalNetRevenueCents: number;
}

/**
 * Computes the unit price displayed on the line item itself.
 * For materials with a percentage markup, base items stay at costCents so the
 * markup is always surfaced transparently as an explicit Materials Markup Fee line.
 */
export function computeBillableUnitCents(item: LineItem): number {
  if (item.overrideUnitCents !== null) {
    return item.overrideUnitCents;
  }
  return item.costCents;
}

/**
 * Computes the explicit markup fee in integer cents for a single material line.
 */
export function computeLineMarkupFeeCents(item: LineItem, lineBaseCents: number): number {
  if (item.section !== "materials" || item.markupPct <= 0) {
    return 0;
  }
  return Math.round((lineBaseCents * item.markupPct) / 100);
}

/**
 * In transparent_fee (default) and pass_through modes, receipt proof stays verifiable
 * because line items match receipt costs and markup is disclosed openly as a fee.
 */
export function resolveProofVisibility(
  item: LineItem,
  evidence?: EvidenceItem
): boolean {
  if (!item.showProofToClient) return false;
  if (evidence?.privacyLocked) return false;
  if (evidence && (evidence.pricingMode === "hidden" || evidence.pricingMode === "markup")) {
    return false;
  }
  return true;
}

export function isItemTaxed(item: LineItem, taxMode: JobConfig["taxMode"]): boolean {
  if (!item.taxable || item.excluded) return false;
  if (taxMode === "none") return false;
  if (taxMode === "materials_only") return item.section === "materials";
  return item.section === "materials" || item.section === "labor";
}

export function calculateJobTotals(
  job: JobConfig,
  items: LineItem[],
  payments: Payment[] = [],
  evidenceById: Record<string, EvidenceItem> = {}
): JobTotals {
  const computedLines: ComputedLineItem[] = [];

  let laborSubtotalCents = 0;
  let materialsSubtotalCents = 0;
  let materialsMarkupFeeCents = 0;
  let markedUpMaterialsBaseCents = 0;
  let otherSubtotalCents = 0;
  let taxableBaseCents = 0;
  let internalMaterialsCostCents = 0;
  let internalMarkupProfitCents = 0;

  for (const item of items) {
    if (item.excluded) continue;

    const billableUnitCents = computeBillableUnitCents(item);
    const lineCostCents = Math.round(item.quantity * item.costCents);
    const lineBillableCents = Math.round(item.quantity * billableUnitCents);
    const lineMarkupFeeCents = computeLineMarkupFeeCents(item, lineBillableCents);
    const lineProfitCents =
      item.section === "materials"
        ? lineBillableCents + lineMarkupFeeCents - lineCostCents
        : lineBillableCents;

    const evidence = item.evidenceId ? evidenceById[item.evidenceId] : undefined;
    const effectiveShowProofToClient = resolveProofVisibility(item, evidence);
    const taxed = isItemTaxed(item, job.taxMode);

    if (item.section === "labor") {
      laborSubtotalCents += lineBillableCents;
    } else if (item.section === "materials") {
      materialsSubtotalCents += lineBillableCents;
      materialsMarkupFeeCents += lineMarkupFeeCents;
      if (lineMarkupFeeCents > 0) {
        markedUpMaterialsBaseCents += lineBillableCents;
      }
      internalMaterialsCostCents += lineCostCents;
      internalMarkupProfitCents += lineBillableCents + lineMarkupFeeCents - lineCostCents;
    } else {
      otherSubtotalCents += lineBillableCents;
    }

    if (taxed) {
      taxableBaseCents += lineBillableCents + lineMarkupFeeCents;
    }

    computedLines.push({
      item,
      billableUnitCents,
      lineCostCents,
      lineBillableCents,
      lineMarkupFeeCents,
      lineProfitCents,
      isTaxed: taxed,
      effectiveShowProofToClient
    });
  }

  const effectiveMarkupPct =
    markedUpMaterialsBaseCents > 0
      ? Math.round((materialsMarkupFeeCents / markedUpMaterialsBaseCents) * 1000) / 10
      : 0;

  const subtotalCents =
    laborSubtotalCents + materialsSubtotalCents + materialsMarkupFeeCents + otherSubtotalCents;
  const discountCents = Math.min(job.discountCents, subtotalCents);

  const adjustedTaxableBaseCents =
    subtotalCents > 0
      ? Math.max(0, Math.round(taxableBaseCents * ((subtotalCents - discountCents) / subtotalCents)))
      : 0;

  const taxCents = Math.round((adjustedTaxableBaseCents * job.taxRateBps) / 10_000);
  const totalCents = subtotalCents - discountCents + taxCents;
  const paidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);
  const balanceDueCents = Math.max(0, totalCents - paidCents);

  const internalNetRevenueCents =
    subtotalCents - discountCents - internalMaterialsCostCents;

  return {
    lines: computedLines,
    laborSubtotalCents,
    materialsSubtotalCents,
    materialsMarkupFeeCents,
    effectiveMarkupPct,
    otherSubtotalCents,
    subtotalCents,
    discountCents,
    taxableBaseCents: adjustedTaxableBaseCents,
    taxCents,
    totalCents,
    paidCents,
    balanceDueCents,
    internalMaterialsCostCents,
    internalMarkupProfitCents,
    internalNetRevenueCents
  };
}

export function formatCents(cents: number, currency = "USD"): string {
  const sign = cents < 0 ? "-" : "";
  const absDollars = Math.abs(cents) / 100;
  return `${sign}${new Intl.NumberFormat("en-US", {
    style: "currency",
    currency
  }).format(absDollars)}`;
}
