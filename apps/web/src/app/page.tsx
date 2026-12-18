import Link from "next/link";

export default function HomePage() {
  return (
    <main className="bill-shell" style={{ marginTop: 48 }}>
      <div className="bill-sheet">
        <div className="pro-banner">
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                background: "rgba(255,255,255,0.18)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: 20
              }}
            >
              T
            </div>
            <div>
              <h1 style={{ margin: 0, fontSize: 22, fontWeight: 900 }}>Tally Web Bill Viewer</h1>
              <p style={{ margin: "2px 0 0", fontSize: 13, color: "var(--on-accent-muted)" }}>
                Zero-login itemized bills for independent tradespeople
              </p>
            </div>
          </div>
        </div>

        <div className="section-wrap">
          <div style={{ display: "grid", gap: 10 }}>
            <Link
              href="/b/miller-deck"
              className="pay-btn"
              style={{ background: "var(--accent-primary)", color: "#ffffff" }}
            >
              Preview Pro Studio Client Bill (/b/miller-deck)
            </Link>
            <Link
              href="/b/miller-deck?tier=free"
              className="pay-btn"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--ink-primary)",
                borderColor: "var(--border-hairline)"
              }}
            >
              Preview Free Utility Client Bill (?tier=free)
            </Link>
            <Link
              href="/b/miller-deck?locked=1"
              className="pay-btn"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--ink-primary)",
                borderColor: "var(--border-hairline)"
              }}
            >
              Preview Hidden Store Slip Mode (?locked=1)
            </Link>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "center",
              gap: 18,
              fontSize: 12,
              fontWeight: 700,
              color: "var(--ink-secondary)",
              paddingTop: 8,
              borderTop: "1px solid var(--border-hairline)"
            }}
          >
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/support">Support</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
