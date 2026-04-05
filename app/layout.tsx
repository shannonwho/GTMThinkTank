import type { Metadata } from "next";
import Link from "next/link";

import "./globals.css";

export const metadata: Metadata = {
  title: "GTM Think Tank",
  description: "Private learning-first GTM intelligence app built on the Lenny archive."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <header className="site-header">
            <Link className="site-brand" href="/">
              <span className="brand-badge">GTM</span>
              <div>
                <strong>Think Tank</strong>
                <span>Private learning system for the Lenny archive</span>
              </div>
            </Link>
            <nav className="site-nav">
              <Link href="/">Dashboard</Link>
              <Link href="/paths">Learning paths</Link>
              <Link href="/topics">Topics</Link>
              <Link href="/search">Search</Link>
            </nav>
          </header>
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}
