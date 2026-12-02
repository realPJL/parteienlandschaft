import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { verdict } from "@/lib/compare";
import { parseScore } from "./score";

type Props = { params: Promise<{ score: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const score = parseScore((await params).score);
  const title = score === null ? "Parteienlandschaft" : `${score} % Übereinstimmung mit der Crowd – Parteienlandschaft`;
  const description = "Ordne die Parteien selbst ein und finde heraus, wie nah du an allen anderen liegst.";
  return { title, description, openGraph: { title, description }, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const score = parseScore((await params).score);
  if (score === null) notFound();
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-muted">Geteiltes Ergebnis</p>
      <div className="mt-4 text-7xl font-bold tabular-nums text-accent">{score} %</div>
      <p className="mt-2 text-lg">Übereinstimmung mit der Crowd</p>
      <p className="mt-1 text-muted">{verdict(score)}</p>
      <p className="mt-8 text-lg">
        So nah liegt jemand mit der Einordnung der Parteien an allen anderen Teilnehmenden. <b>Und du?</b>
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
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
