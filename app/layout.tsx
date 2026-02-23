import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "AIOD Learning MVP",
  description: "AI overdependence guardrail learning app"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        <header className="border-b bg-white">
          <nav className="mx-auto flex max-w-6xl gap-6 p-4 text-sm font-medium">
            <Link href="/">홈</Link>
            <Link href="/learn">학습</Link>
            <Link href="/dashboard">대시보드</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-6xl p-4">{children}</main>
      </body>
    </html>
  );
}
