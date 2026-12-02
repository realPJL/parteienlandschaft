import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { GIT_COMMIT, SITE } from "@/config/site";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const DESCRIPTION = "Wo stehen die Parteien – nach Meinung aller? Ordne Parteien ein und sieh, wie andere sie sehen.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: "Parteienlandschaft",
  description: DESCRIPTION,
  openGraph: { siteName: "Parteienlandschaft", locale: "de_DE", type: "website", description: DESCRIPTION },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="de">
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
          <Link href="/" className="text-lg font-bold tracking-tight">
            Parteien<span className="text-accent">landschaft</span>
          </Link>
          <nav className="flex flex-wrap justify-end gap-x-4 gap-y-1 text-sm font-medium text-muted">
            <Link href="/umfrage" className="hover:text-foreground">Mitmachen</Link>
            <Link href="/ergebnisse" className="hover:text-foreground">Ergebnisse</Link>
            <Link href="/vergleich" className="hover:text-foreground">Vergleichen</Link>
            <Link href="/eigenbild" className="hover:text-foreground">Eigenbild</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-4 pb-16">{children}</main>
        <footer className="border-t border-border">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm text-muted">
            <p>
              Open Source:{" "}
              <a href={SITE.repo} className="underline hover:text-foreground">Quellcode auf GitHub</a>
              {" · "}
              läuft auf Version{" "}
              {/^[0-9a-f]{40}$/.test(GIT_COMMIT) ? (
                <a href={`${SITE.repo}/commit/${GIT_COMMIT}`} className="font-mono underline hover:text-foreground">
                  {GIT_COMMIT.slice(0, 7)}
                </a>
              ) : (
                <span className="font-mono">{GIT_COMMIT}</span>
              )}
            </p>
            <nav className="flex gap-4">
              <Link href="/methodik" className="hover:text-foreground">Methodik</Link>
              <Link href="/impressum" className="hover:text-foreground">Impressum</Link>
              <Link href="/datenschutz" className="hover:text-foreground">Datenschutz</Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
