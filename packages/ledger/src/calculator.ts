import type { EvidenceItem, JobConfig, LineItem, Payment } from "./schemas";

export interface ComputedLineItem {
  item: LineItem;
  billableUnitCents: number;
  lineCostCents: number;
  lineBillableCents: number;
  lineProfitCents: number;
  isTaxed: boolean;
  /** Enforces Privacy Lock: if markup/override > cost or evidence is privacyLocked, proof is NEVER exposed */
  effectiveShowProofToClient: boolean;
}

export interface JobTotals {
  lines: ComputedLineItem[];
  laborSubtotalCents: number;
  materialsSubtotalCents: number;
  otherSubtotalCents: number;
  subtotalCents: number;
  discountCents: number;
  taxableBaseCents: number;
  taxCents: number;
  totalCents: number;
  paidCents: number;
  balanceDueCents: number;
  /** Internal worker-only profit tracking (Materials cost vs. billable + Labor revenue) */
  internalMaterialsCostCents: number;
  internalMarkupProfitCents: number;
  internalNetRevenueCents: number;
}

/**
 * Deterministic cents-based unit price calculator.
 * Never let an LLM perform arithmetic; all pricing runs through this engine.
 */
export function computeBillableUnitCents(item: LineItem): number {
  if (item.overrideUnitCents !== null) {
    return item.overrideUnitCents;
  }
  if (item.markupPct <= 0) {
    return item.costCents;
  }
  return Math.round(item.costCents * (1 + item.markupPct / 100));
}

/**
 * Enforces the Smart Markup Privacy Lock:
 * If a worker marks up a material item above cost, or marks the source evidence
 * as privacyLocked/markup/hidden, the raw store receipt MUST NEVER be shown to the client.
 */
export function resolveProofVisibility(
  item: LineItem,
  billableUnitCents: number,
  evidence?: EvidenceItem
): boolean {
  if (!item.showProofToClient) return false;
  if (evidence?.privacyLocked) return false;
  if (evidence && evidence.pricingMode !== "pass_through") return false;
  if (item.section === "materials" && (item.markupPct > 0 || billableUnitCents > item.costCents)) {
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
  let otherSubtotalCents = 0;
  let taxableBaseCents = 0;
  let internalMaterialsCostCents = 0;
  let internalMarkupProfitCents = 0;

  for (const item of items) {
    if (item.excluded) continue;

    const billableUnitCents = computeBillableUnitCents(item);
    const lineCostCents = Math.round(item.quantity * item.costCents);
    const lineBillableCents = Math.round(item.quantity * billableUnitCents);
    const lineProfitCents =
      item.section === "materials" ? lineBillableCents - lineCostCents : lineBillableCents;

    const evidence = item.evidenceId ? evidenceById[item.evidenceId] : undefined;
    const effectiveShowProofToClient = resolveProofVisibility(item, billableUnitCents, evidence);
    const taxed = isItemTaxed(item, job.taxMode);

    if (item.section === "labor") {
      laborSubtotalCents += lineBillableCents;
    } else if (item.section === "materials") {
      materialsSubtotalCents += lineBillableCents;
      internalMaterialsCostCents += lineCostCents;
      internalMarkupProfitCents += lineBillableCents - lineCostCents;
    } else {
      otherSubtotalCents += lineBillableCents;
    }

    if (taxed) {
      taxableBaseCents += lineBillableCents;
    }

    computedLines.push({
      item,
      billableUnitCents,
      lineCostCents,
      lineBillableCents,
      lineProfitCents,
      isTaxed: taxed,
      effectiveShowProofToClient
    });
  }

  const subtotalCents = laborSubtotalCents + materialsSubtotalCents + otherSubtotalCents;
  const discountCents = Math.min(job.discountCents, subtotalCents);

  // Proportionally reduce taxable base if a flat discount applies
  const adjustedTaxableBaseCents =
    subtotalCents > 0
      ? Math.max(0, Math.round(taxableBaseCents * ((subtotalCents - discountCents) / subtotalCents)))
      : 0;

  const taxCents = Math.round((adjustedTaxableBaseCents * job.taxRateBps) / 10_000);
  const totalCents = subtotalCents - discountCents + taxCents;
  const paidCents = payments.reduce((sum, p) => sum + p.amountCents, 0);
  const balanceDueCents = Math.max(0, totalCents - paidCents);

  // Worker's net revenue after out-of-pocket material costs (excluding pass-through tax)
  const internalNetRevenueCents =
    subtotalCents - discountCents - internalMaterialsCostCents;

  return {
    lines: computedLines,
    laborSubtotalCents,
    materialsSubtotalCents,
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
