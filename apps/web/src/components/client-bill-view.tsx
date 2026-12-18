"use client";

import { formatCents, type JobTotals } from "@tally/ledger";
import React, { useState } from "react";

export interface ClientBillProps {
  token: string;
  invoiceNumber: string;
  billDate: string;
  jobTitle: string;
  clientName: string;
  planTier: "free" | "pro";
  taxLabel: string;
  business: {
    name: string;
    phone: string;
    email: string;
    licenses: string[];
    venmo: string;
    zelle: string;
    cashApp: string;
    /** Optional user-authored thank-you note on Pro bills (never default warranty text) */
    footerNote: string;
  };
  receiptSummary: {
    vendor: string;
    date: string;
    storeSlipVisible: boolean;
    printedSubtotalCents: number;
    printedTaxCents: number;
    printedTotalCents: number;
    rawLines: Array<{ label: string; amountCents: number }>;
  };
  workPhotos: Array<{
    id: string;
    tag: "BEFORE" | "AFTER";
    caption: string;
    detail: string;
  }>;
  totals: JobTotals;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "T";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

function ReceiptIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" aria-hidden="true">
      <path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z" />
      <path d="M8 7h8M8 11h8M8 15h5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

export function ClientBillView(props: ClientBillProps) {
  const {
    invoiceNumber,
    billDate,
    jobTitle,
    clientName,
    planTier,
    taxLabel,
    business,
    receiptSummary,
    workPhotos,
    totals
  } = props;

  const isPro = planTier === "pro";
  const [modalMode, setModalMode] = useState<"receipt" | "work" | null>(null);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);

  const laborLines = totals.lines.filter((l) => l.item.section === "labor");
  const materialLines = totals.lines.filter((l) => l.item.section === "materials");
  const otherLines = totals.lines.filter((l) => l.item.section === "other");
  const hasVisibleReceipt = materialLines.some((l) => l.effectiveShowProofToClient);

  const dueDollars = (totals.balanceDueCents / 100).toFixed(2);
  const venmoHandle = business.venmo.replace(/^@/, "");
  const cashTag = business.cashApp.replace(/^\$/, "");

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedNotice(`Copied ${label}: ${value}`);
    } catch {
      setCopiedNotice(`${label}: ${value}`);
    }
    setTimeout(() => setCopiedNotice(null), 2600);
  };

  return (
    <main className="bill-shell">
      {/* Top Action Strip (Print/PDF + Clean Zero-Login Indicator) */}
      <div
        className="no-print"
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 12,
          fontSize: 12,
          color: "var(--ink-secondary)"
        }}
      >
        <span style={{ fontWeight: 600 }}>Invoice #{invoiceNumber} · {billDate}</span>
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            padding: "8px 12px",
            borderRadius: 10,
            border: "1px solid var(--border-hairline)",
            background: "var(--bg-surface)",
            color: "var(--ink-primary)",
            fontSize: 12,
            fontWeight: 700,
            cursor: "pointer"
          }}
        >
          <DownloadIcon />
          Print / Save PDF
        </button>
      </div>

      <article className="bill-sheet">
        {/* PRO BRANDED STUDIO HEADER vs FREE UTILITY HEADER */}
        {isPro ? (
          <header className="pro-banner">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.16)",
                    border: "1px solid rgba(255,255,255,0.28)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 900,
                    fontSize: 16,
                    flexShrink: 0
                  }}
                >
                  {getInitials(business.name)}
                </div>
                <div>
                  <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: "-0.02em" }}>
                    {business.name}
                  </div>
                  <div style={{ fontSize: 12, color: "var(--on-accent-muted)", marginTop: 2 }}>
                    {business.phone} · {business.email}
                  </div>
                </div>
              </div>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  padding: "4px 10px",
                  borderRadius: 999,
                  background: "rgba(255,255,255,0.16)"
                }}
              >
                #{invoiceNumber}
              </span>
            </div>

            {business.licenses.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 14 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 12,
                    fontWeight: 700,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: "rgba(167, 243, 208, 0.2)",
                    border: "1px solid rgba(167, 243, 208, 0.35)"
                  }}
                >
                  <CheckIcon />
                  Licensed &amp; Insured
                </span>
                {business.licenses.map((lic) => (
                  <span
                    key={lic}
                    style={{
                      fontSize: 12,
                      fontWeight: 700,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: "rgba(255,255,255,0.14)",
                      border: "1px solid rgba(255,255,255,0.22)"
                    }}
                  >
                    {lic}
                  </span>
                ))}
              </div>
            ) : null}

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: 12,
                marginTop: 20,
                paddingTop: 16,
                borderTop: "1px solid rgba(255,255,255,0.18)"
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: "var(--on-accent-muted)", fontWeight: 600 }}>
                  Balance Due · {jobTitle} ({clientName})
                </div>
                <div
                  className="tabular"
                  style={{ fontSize: 34, fontWeight: 900, letterSpacing: "-0.03em", marginTop: 2 }}
                >
                  {formatCents(totals.balanceDueCents)}
                </div>
              </div>
              <a
                href="#pay-options"
                className="no-print"
                style={{
                  minHeight: 42,
                  padding: "0 16px",
                  borderRadius: 12,
                  background: "#ffffff",
                  color: "#0b4f4a",
                  fontSize: 13,
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center"
                }}
              >
                Pay Now
              </a>
            </div>
          </header>
        ) : (
          <header className="free-header">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 800 }}>{business.name}</div>
                <div style={{ fontSize: 12, color: "var(--ink-secondary)", marginTop: 3 }}>
                  {business.licenses.length > 0 ? `Lic: ${business.licenses.join(", ")} · ` : ""}
                  {business.phone}
                </div>
              </div>
              <span style={{ fontSize: 12, color: "var(--ink-secondary)", fontWeight: 600 }}>
                #{invoiceNumber}
              </span>
            </div>

            <div
              style={{
                marginTop: 16,
                padding: 16,
                borderRadius: 14,
                background: "var(--bg-subtle)",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                gap: 12
              }}
            >
              <div>
                <div style={{ fontSize: 12, color: "var(--ink-secondary)", fontWeight: 600 }}>
                  Balance Due · {jobTitle} ({clientName})
                </div>
                <div className="tabular" style={{ fontSize: 30, fontWeight: 900, marginTop: 2 }}>
                  {formatCents(totals.balanceDueCents)}
                </div>
              </div>
              <a
                href="#pay-options"
                className="no-print"
                style={{
                  minHeight: 40,
                  padding: "0 14px",
                  borderRadius: 10,
                  background: "var(--ink-primary)",
                  color: "var(--bg-surface)",
                  fontSize: 13,
                  fontWeight: 800,
                  display: "inline-flex",
                  alignItems: "center"
                }}
              >
                Pay
              </a>
            </div>
          </header>
        )}

        <div className="section-wrap">
          {/* Labor Section */}
          {laborLines.length > 0 ? (
            <section>
              <h2 className="section-title">Labor</h2>
              <div className="group-card">
                {laborLines.map((line) => (
                  <div key={line.item.id} className="line-row">
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 700 }}>{line.item.description}</div>
                      <div className="tabular" style={{ fontSize: 12, color: "var(--ink-secondary)", marginTop: 3 }}>
                        {line.item.quantity} {line.item.unit} @ {formatCents(line.billableUnitCents)}/{line.item.unit}
                      </div>
                    </div>
                    <div className="tabular" style={{ fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                      {formatCents(line.lineBillableCents)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Materials Section (Exact Store Receipt Costs + Explicit Markup Fee Row) */}
          {materialLines.length > 0 ? (
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <h2 className="section-title" style={{ margin: 0 }}>
                  {hasVisibleReceipt && receiptSummary.storeSlipVisible
                    ? "Materials (Receipt Cost)"
                    : "Materials"}
                </h2>
                {hasVisibleReceipt && receiptSummary.storeSlipVisible ? (
                  <button
                    type="button"
                    onClick={() => setModalMode("receipt")}
                    className="no-print"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                      border: "none",
                      background: "transparent",
                      color: "var(--accent-primary)",
                      fontSize: 12,
                      fontWeight: 800,
                      cursor: "pointer",
                      padding: 0
                    }}
                  >
                    <ReceiptIcon />
                    Verify Store Receipt
                  </button>
                ) : null}
              </div>

              <div className="group-card">
                {materialLines.map((line) => (
                  <div key={line.item.id} className="line-row">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, fontWeight: 700, display: "flex", alignItems: "center", gap: 6 }}>
                        <span>{line.item.description}</span>
                        {line.effectiveShowProofToClient && receiptSummary.storeSlipVisible ? (
                          <button
                            type="button"
                            onClick={() => setModalMode("receipt")}
                            className="no-print"
                            aria-label={`View store receipt for ${line.item.description}`}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: "3px 6px",
                              borderRadius: 6,
                              border: "none",
                              background: "var(--accent-tint)",
                              color: "var(--accent-primary)",
                              cursor: "pointer"
                            }}
                          >
                            <ReceiptIcon />
                          </button>
                        ) : null}
                      </div>
                      <div className="tabular" style={{ fontSize: 12, color: "var(--ink-secondary)", marginTop: 3 }}>
                        {line.item.quantity} {line.item.unit} @ {formatCents(line.billableUnitCents)}
                      </div>
                    </div>
                    <div className="tabular" style={{ fontSize: 14, fontWeight: 700, flexShrink: 0 }}>
                      {formatCents(line.lineBillableCents)}
                    </div>
                  </div>
                ))}

                {/* Always-Disclosed Materials Markup Fee Line */}
                {totals.materialsMarkupFeeCents > 0 ? (
                  <div
                    className="line-row"
                    style={{ background: "var(--accent-tint)" }}
                  >
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 800, color: "var(--accent-deep)" }}>
                        Materials Markup Fee ({totals.effectiveMarkupPct}%)
                      </div>
                      <div style={{ fontSize: 12, color: "var(--ink-secondary)", marginTop: 2 }}>
                        Transparent sourcing &amp; handling fee on materials
                      </div>
                    </div>
                    <div
                      className="tabular"
                      style={{ fontSize: 14, fontWeight: 800, color: "var(--accent-deep)", flexShrink: 0 }}
                    >
                      {formatCents(totals.materialsMarkupFeeCents)}
                    </div>
                  </div>
                ) : null}
              </div>
            </section>
          ) : null}

          {/* Other / Additional Fees */}
          {otherLines.length > 0 ? (
            <section>
              <h2 className="section-title">Additional Fees</h2>
              <div className="group-card">
                {otherLines.map((line) => (
                  <div key={line.item.id} className="line-row">
                    <div style={{ fontSize: 14, fontWeight: 700 }}>{line.item.description}</div>
                    <div className="tabular" style={{ fontSize: 14, fontWeight: 700 }}>
                      {formatCents(line.lineBillableCents)}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Work Documentation: Pro gets Before/After showcase, Free gets compact row */}
          {workPhotos.length > 0 ? (
            <section>
              <h2 className="section-title">Completed Work Documentation</h2>
              {isPro ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
                  {workPhotos.map((photo) => (
                    <button
                      key={photo.id}
                      type="button"
                      onClick={() => setModalMode("work")}
                      style={{
                        textAlign: "left",
                        padding: 14,
                        borderRadius: 14,
                        border: "1px solid var(--border-hairline)",
                        background:
                          photo.tag === "AFTER"
                            ? "linear-gradient(145deg, #0b4f4a 0%, #0f766e 100%)"
                            : "#1e293b",
                        color: "#ffffff",
                        cursor: "pointer"
                      }}
                    >
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: "2px 8px",
                          borderRadius: 999,
                          background: "rgba(255,255,255,0.18)"
                        }}
                      >
                        {photo.tag}
                      </span>
                      <div style={{ fontSize: 13, fontWeight: 700, marginTop: 10 }}>{photo.caption}</div>
                      <div style={{ fontSize: 12, opacity: 0.85, marginTop: 2 }}>{photo.detail}</div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="group-card">
                  <div className="line-row" style={{ alignItems: "center" }}>
                    <span style={{ fontSize: 13, fontWeight: 700 }}>
                      Job Photos ({workPhotos.length} attached)
                    </span>
                    <button
                      type="button"
                      onClick={() => setModalMode("work")}
                      className="no-print"
                      style={{
                        border: "none",
                        background: "transparent",
                        color: "var(--accent-primary)",
                        fontSize: 13,
                        fontWeight: 800,
                        cursor: "pointer"
                      }}
                    >
                      View Photos
                    </button>
                  </div>
                </div>
              )}
            </section>
          ) : null}

          {/* Deterministic Totals Summary */}
          <section className="group-card" style={{ padding: 16, display: "grid", gap: 8, fontSize: 13 }}>
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-secondary)" }}>
              <span>Subtotal</span>
              <span className="tabular" style={{ color: "var(--ink-primary)", fontWeight: 700 }}>
                {formatCents(totals.subtotalCents)}
              </span>
            </div>
            {totals.discountCents > 0 ? (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--status-profit)", fontWeight: 700 }}>
                <span>Discount</span>
                <span className="tabular">-{formatCents(totals.discountCents)}</span>
              </div>
            ) : null}
            <div style={{ display: "flex", justifyContent: "space-between", color: "var(--ink-secondary)" }}>
              <span>{taxLabel}</span>
              <span className="tabular" style={{ color: "var(--ink-primary)", fontWeight: 700 }}>
                {formatCents(totals.taxCents)}
              </span>
            </div>
            {totals.paidCents > 0 ? (
              <div style={{ display: "flex", justifyContent: "space-between", color: "var(--status-profit)", fontWeight: 700 }}>
                <span>Less Deposits / Payments</span>
                <span className="tabular">-{formatCents(totals.paidCents)}</span>
              </div>
            ) : null}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                paddingTop: 10,
                marginTop: 4,
                borderTop: "1px solid var(--border-hairline)",
                fontSize: 16,
                fontWeight: 900
              }}
            >
              <span>Total Due</span>
              <span className="tabular">{formatCents(totals.balanceDueCents)}</span>
            </div>
          </section>

          {/* Zero-Fee Payment Strip + Mandatory External Account Disclaimer */}
          <section id="pay-options">
            <h2 className="section-title">Zero-Fee Payment Options</h2>
            <div className="pay-grid no-print">
              {venmoHandle ? (
                <a
                  href={`https://venmo.com/${encodeURIComponent(venmoHandle)}?txn=pay&amount=${dueDollars}&note=${encodeURIComponent(jobTitle)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="pay-btn"
                  style={{ background: "#0284c7", color: "#ffffff" }}
                >
                  Pay via Venmo
                </a>
              ) : null}

              {business.zelle ? (
                <button
                  type="button"
                  onClick={() => handleCopy("Zelle", business.zelle)}
                  className="pay-btn"
                  style={{ background: "#6d28d9", color: "#ffffff" }}
                >
                  Copy Zelle
                </button>
              ) : null}

              {cashTag ? (
                <a
                  href={`https://cash.app/$${encodeURIComponent(cashTag)}/${dueDollars}`}
                  target="_blank"
                  rel="noreferrer"
                  className="pay-btn"
                  style={{ background: "#047857", color: "#ffffff" }}
                >
                  Cash App
                </a>
              ) : null}

              <button
                type="button"
                onClick={() => handleCopy("Check Payable To", business.name)}
                className="pay-btn"
                style={{
                  background: "var(--bg-subtle)",
                  color: "var(--ink-primary)",
                  borderColor: "var(--border-hairline)"
                }}
              >
                Check / Cash
              </button>
            </div>

            {copiedNotice ? (
              <div
                style={{
                  marginTop: 10,
                  padding: "8px 12px",
                  borderRadius: 10,
                  background: "var(--accent-tint)",
                  color: "var(--accent-deep)",
                  fontSize: 12,
                  fontWeight: 700
                }}
              >
                {copiedNotice}
              </div>
            ) : null}

            {/* Mandatory Legal Payment Disclaimer */}
            <p
              style={{
                fontSize: 12,
                color: "var(--ink-secondary)",
                lineHeight: 1.55,
                margin: "12px 0 0"
              }}
            >
              Note: Tally only links to the contractor&apos;s external payment accounts and does not
              process or verify payments. Confirming account details and payment receipt remains
              solely between buyer and seller.
            </p>
          </section>

          {/* Optional Pro Custom Thank-You Note OR Free Subtle Footer */}
          {isPro && business.footerNote.trim() ? (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: 12,
                background: "var(--accent-tint)",
                color: "var(--accent-deep)",
                textAlign: "center",
                fontSize: 13,
                fontWeight: 700
              }}
            >
              {business.footerNote}
            </div>
          ) : !isPro ? (
            <footer
              style={{
                textAlign: "center",
                fontSize: 12,
                color: "var(--ink-secondary)",
                paddingTop: 4
              }}
            >
              Itemized in 30 seconds with{" "}
              <strong style={{ color: "var(--accent-primary)" }}>Tally</strong>
            </footer>
          ) : null}
        </div>
      </article>

      {/* Proof Modal (Store Receipt or Before/After Work Photos) */}
      {modalMode ? (
        <div
          className="proof-backdrop no-print"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalMode(null)}
        >
          <div className="proof-dialog" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0, fontSize: 15, fontWeight: 800 }}>
                {modalMode === "receipt"
                  ? `Verified Store Receipt — ${receiptSummary.vendor}`
                  : "Job Documentation — Before & After"}
              </h3>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                style={{
                  border: "1px solid var(--border-hairline)",
                  background: "var(--bg-subtle)",
                  color: "var(--ink-primary)",
                  borderRadius: 8,
                  padding: "5px 10px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer"
                }}
              >
                Close
              </button>
            </div>

            {modalMode === "receipt" ? (
              <div style={{ display: "grid", gap: 10 }}>
                <div className="receipt-slip">
                  <div style={{ textAlign: "center", fontWeight: 800 }}>
                    {receiptSummary.vendor.toUpperCase()}
                  </div>
                  <div
                    style={{
                      textAlign: "center",
                      color: "#64748b",
                      paddingBottom: 8,
                      marginBottom: 8,
                      borderBottom: "1px dashed #94a3b8"
                    }}
                  >
                    {receiptSummary.date}
                  </div>
                  {receiptSummary.rawLines.map((row) => (
                    <div
                      key={row.label}
                      className="tabular"
                      style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}
                    >
                      <span>{row.label}</span>
                      <span>{formatCents(row.amountCents)}</span>
                    </div>
                  ))}
                  <div
                    className="tabular"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      paddingTop: 8,
                      marginTop: 8,
                      borderTop: "1px dashed #94a3b8"
                    }}
                  >
                    <span>SUBTOTAL</span>
                    <span>{formatCents(receiptSummary.printedSubtotalCents)}</span>
                  </div>
                  <div className="tabular" style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>STORE TAX</span>
                    <span>{formatCents(receiptSummary.printedTaxCents)}</span>
                  </div>
                  <div
                    className="tabular"
                    style={{ display: "flex", justifyContent: "space-between", fontWeight: 800 }}
                  >
                    <span>TOTAL</span>
                    <span>{formatCents(receiptSummary.printedTotalCents)}</span>
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 12, color: "var(--ink-secondary)", lineHeight: 1.5 }}>
                  Items on your bill match exact store receipt prices; any contractor markup is
                  shown transparently as a separate Materials Markup Fee.
                </p>
              </div>
            ) : (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                {workPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    style={{
                      borderRadius: 12,
                      padding: 14,
                      background: photo.tag === "AFTER" ? "#0f766e" : "#1e293b",
                      color: "#ffffff"
                    }}
                  >
                    <div style={{ fontSize: 11, fontWeight: 800 }}>{photo.tag}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, marginTop: 8 }}>{photo.caption}</div>
                    <div style={{ fontSize: 12, opacity: 0.85, marginTop: 4 }}>{photo.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </main>
  );
}
