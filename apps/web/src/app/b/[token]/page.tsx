import { calculateJobTotals, formatCents, type JobConfig, type LineItem, type Payment } from "@tally/ledger";

export default async function ClientBillPage({
  params
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // Placeholder demo payload — Phase 4 connects this directly to Supabase by share_token
  const job: JobConfig = {
    id: "11111111-1111-4111-8111-111111111111",
    lensType: "job_materials",
    title: "Miller Deck Repair",
    clientName: "Sarah Miller",
    status: "sent",
    taxRateBps: 825,
    taxMode: "materials_only",
    discountCents: 0
  };

  const items: LineItem[] = [
    {
      id: "33333333-3333-4333-8333-333333333333",
      jobId: job.id,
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
      jobId: job.id,
      evidenceId: null,
      section: "materials",
      description: "Simpson Hurricane Tie Brackets (10-Pack)",
      rawDescription: "SIMP H2.5A HURR TIE 10PK",
      itemDate: "2026-11-20",
      quantity: 2,
      unit: "ea",
      costCents: 5000,
      markupPct: 15,
      overrideUnitCents: null,
      taxable: true,
      excluded: false,
      showProofToClient: true,
      confidenceScore: 0.98,
      bboxNorm: null,
      sortOrder: 1
    }
  ];

  const payments: Payment[] = [
    {
      id: "66666666-6666-4666-8666-666666666666",
      jobId: job.id,
      amountCents: 15000,
      paymentType: "deposit",
      method: "zelle",
      paidAt: "2026-11-19T15:00:00Z",
      note: "Materials deposit"
    }
  ];

  const totals = calculateJobTotals(job, items, payments);

  return (
    <main style={{ maxWidth: 520, margin: "24px auto", padding: 20, background: "#fff", borderRadius: 16, border: "1px solid #e2e8f0" }}>
      <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>Bill Token: {token}</p>
      <h1 style={{ fontSize: 22, margin: "6px 0 2px" }}>{job.title}</h1>
      <p style={{ color: "#475569", margin: "0 0 20px" }}>Prepared for {job.clientName}</p>

      <div style={{ padding: 16, borderRadius: 12, background: "#f8fafc", marginBottom: 20 }}>
        <div style={{ fontSize: 12, color: "#64748b", textTransform: "uppercase" }}>Balance Due</div>
        <div style={{ fontSize: 32, fontWeight: 700 }}>{formatCents(totals.balanceDueCents)}</div>
      </div>

      <section style={{ marginBottom: 16 }}>
        {totals.lines.map((line) => (
          <div key={line.item.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #f1f5f9" }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>{line.item.description}</div>
              <div style={{ fontSize: 12, color: "#64748b" }}>
                {line.item.quantity} {line.item.unit} @ {formatCents(line.billableUnitCents)}
              </div>
            </div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{formatCents(line.lineBillableCents)}</div>
          </div>
        ))}
      </section>

      <div style={{ fontSize: 13, color: "#475569", display: "grid", gap: 6 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Labor</span>
          <span>{formatCents(totals.laborSubtotalCents)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Materials (Receipt Cost)</span>
          <span>{formatCents(totals.materialsSubtotalCents)}</span>
        </div>
        {totals.materialsMarkupFeeCents > 0 ? (
          <div style={{ display: "flex", justifyContent: "space-between", color: "#0f766e", fontWeight: 700 }}>
            <span>Materials Markup Fee ({totals.effectiveMarkupPct}%)</span>
            <span>{formatCents(totals.materialsMarkupFeeCents)}</span>
          </div>
        ) : null}
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Subtotal</span>
          <span>{formatCents(totals.subtotalCents)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Tax (Materials 8.25%)</span>
          <span>{formatCents(totals.taxCents)}</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between" }}>
          <span>Deposits Paid</span>
          <span>-{formatCents(totals.paidCents)}</span>
        </div>
      </div>

      <p style={{ fontSize: 11, color: "#64748b", marginTop: 16, lineHeight: 1.5 }}>
        Note: Tally only links to the contractor&apos;s external payment accounts and does not process or verify payments. Confirming account details and payment receipt remains solely between buyer and seller.
      </p>
    </main>
  );
}
