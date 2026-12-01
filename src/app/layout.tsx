import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Parteienlandschaft",
  description: "Wo stehen die Parteien – nach Meinung aller? Ordne Parteien ein und sieh, wie andere sie sehen.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Parteien<span className="text-accent">landschaft</span>
          </Link>
          <nav className="flex gap-4 text-sm font-medium text-muted">
            <Link href="/umfrage" className="hover:text-foreground">Mitmachen</Link>
            <Link href="/ergebnisse" className="hover:text-foreground">Ergebnisse</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-16">{children}</main>
      </body>
    </html>
  );
}
