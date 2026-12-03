import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MIN_COMPARE_N } from "@/lib/compare";
import { getResultsCached } from "@/lib/results";
import { decodeView, type Point } from "@/lib/viewcode";
import SharedView from "./SharedView";

type Props = { params: Promise<{ code: string }> };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const view = decodeView((await params).code);
  const title = view ? "So sehe ich die Parteien – Parteienlandschaft" : "Parteienlandschaft";
  const description = "Wo würdest du die Parteien einordnen? Ordne sie selbst ein und vergleiche.";
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const view = decodeView((await params).code);
  if (!view) notFound();

  // Vergleich nur mit ECHTEN Daten (nie Beispieldaten) und erst ab genug Antworten pro Partei
  const crowd: Record<string, Point> = {};
  for (const r of getResultsCached({}).parties) {
    if (r.econ != null && r.social != null && r.n >= MIN_COMPARE_N) crowd[r.party] = { econ: r.econ, social: r.social };
  }

  return (
    <div className="space-y-6 py-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-muted">Geteilter Kompass</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight">So sieht jemand die Parteien</h1>
        <p className="mt-1 max-w-2xl text-muted">
          {view.ratings.length} {view.ratings.length === 1 ? "Partei" : "Parteien"} eingeordnet. <b>Wie siehst du das?</b>
        </p>
      </div>
      <SharedView view={view} crowd={crowd} />
      <div className="flex flex-wrap gap-3">
        <Link href="/umfrage" className="btn-primary px-7 py-3 text-base">
          Selbst einordnen
        </Link>
        <Link href="/ergebnisse" className="btn-ghost px-7 py-3 text-base">
          Ergebnisse ansehen
        </Link>
      </div>
    </div>
  );
}
