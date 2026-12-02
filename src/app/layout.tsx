import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SITE } from "@/config/site";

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
        {children}
      </body>
    </html>
  );
}
