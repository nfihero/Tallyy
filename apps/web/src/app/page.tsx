import Link from "next/link";

export default function HomePage() {
  return (
    <main style={{ maxWidth: 640, margin: "64px auto", padding: "0 20px" }}>
      <h1 style={{ fontSize: 28, marginBottom: 8 }}>Tally Web Bill Viewer</h1>
      <p style={{ color: "#475569", lineHeight: 1.6 }}>
        Zero-login mobile-friendly client bill viewer &amp; API backend for the Tally mobile app.
      </p>
      <p style={{ marginTop: 20 }}>
        <Link href="/b/demo-miller-deck" style={{ color: "#d97706", fontWeight: 600 }}>
          Preview Sample Client Bill (/b/demo-miller-deck) →
        </Link>
      </p>
    </main>
  );
}
