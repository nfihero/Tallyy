import Link from "next/link";

export default function SupportPage() {
  return (
    <main className="bill-shell">
      <article className="bill-sheet">
        <div className="section-wrap" style={{ lineHeight: 1.65, fontSize: 14 }}>
          <Link href="/" style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-primary)" }}>
            ← Back to Tally
          </Link>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Support</h1>
          <p style={{ margin: 0 }}>
            Need help with a bill, receipt scan, Pro subscription, or account deletion? Contact us
            anytime and we&apos;ll get right back to you.
          </p>
          <div className="group-card" style={{ padding: 14, fontSize: 13 }}>
            <strong>Email:</strong> support@tally.app
          </div>
        </div>
      </article>
    </main>
  );
}
