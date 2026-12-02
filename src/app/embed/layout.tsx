import type { Metadata } from "next";

export const metadata: Metadata = { robots: { index: false } };

/** Einbettungen (iframe auf fremden Seiten): ohne Kopf- und Fußzeile der Website */
export default function EmbedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
