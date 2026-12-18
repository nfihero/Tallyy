import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tally — Clear, Itemized Bills for Real-World Work",
  description:
    "Zero-login itemized web bills with transparent markup disclosure and verifiable work documentation."
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
