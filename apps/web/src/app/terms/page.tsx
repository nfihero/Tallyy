import Link from "next/link";

export default function TermsOfServicePage() {
  return (
    <main className="bill-shell">
      <article className="bill-sheet">
        <div className="section-wrap" style={{ lineHeight: 1.65, fontSize: 14 }}>
          <Link href="/" style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-primary)" }}>
            ← Back to Tally
          </Link>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Terms of Service</h1>
          <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 12 }}>
            Effective Date: December 2026
          </p>
          <p style={{ margin: 0 }}>
            <strong>Itemization Tool Only:</strong> Tally is a billing and itemization tool for
            independent service providers. You are solely responsible for reviewing all extracted
            line items, tax rates, and totals before sending a bill to a client.
          </p>
          <p style={{ margin: 0 }}>
            <strong>No Warranties on Contractor Work:</strong> Tally does not provide, endorse, or
            guarantee any craftsmanship, labor, or materials listed on user-generated bills.
          </p>
          <p style={{ margin: 0 }}>
            <strong>External Payment Disclaimer:</strong> Tally only links to the contractor&apos;s
            external payment accounts and does not process, escrow, or verify payments. Confirming
            account details and payment receipt remains solely between buyer and seller.
          </p>
          <p style={{ margin: 0 }}>
            <strong>5-Day Free Pro Trial:</strong> New accounts receive 5 days of Pro features with
            no credit card required, automatically reverting to the Free tier with no charges unless
            you subscribe through the Apple App Store or Google Play.
          </p>
        </div>
      </article>
    </main>
  );
}
