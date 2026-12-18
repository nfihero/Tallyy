import Link from "next/link";

export default function PrivacyPolicyPage() {
  return (
    <main className="bill-shell">
      <article className="bill-sheet">
        <div className="section-wrap" style={{ lineHeight: 1.65, fontSize: 14 }}>
          <Link href="/" style={{ fontSize: 13, fontWeight: 700, color: "var(--accent-primary)" }}>
            ← Back to Tally
          </Link>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Privacy Policy</h1>
          <p style={{ margin: 0, color: "var(--ink-secondary)", fontSize: 12 }}>
            Effective Date: December 2026
          </p>
          <p style={{ margin: 0 }}>
            Tally collects only the data necessary to turn your receipts, voice logs, and job photos
            into itemized client bills: your account identity (Apple, Google, or email), business
            profile details you enter, and job evidence you choose to upload.
          </p>
          <p style={{ margin: 0 }}>
            <strong>AI Processing:</strong> Receipt photos and voice memos are transmitted securely
            to our AI extraction pipeline solely to parse line items for your bill. We never sell
            your receipts, client contacts, or pricing data.
          </p>
          <p style={{ margin: 0 }}>
            <strong>Payment Links:</strong> Tally does not process, hold, or verify payments. Links
            open third-party payment apps (Venmo, Zelle, Cash App) directly between buyer and seller.
          </p>
          <p style={{ margin: 0 }}>
            <strong>Account Deletion:</strong> You can permanently delete your account and all
            stored jobs, receipts, and photos at any time inside the mobile app under{" "}
            <strong>Account → Delete Account</strong>.
          </p>
        </div>
      </article>
    </main>
  );
}
