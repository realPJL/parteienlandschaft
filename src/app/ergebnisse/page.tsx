import type { Metadata } from "next";
import { Suspense } from "react";
import Results from "./Results";

export const metadata: Metadata = { title: "Ergebnisse – Parteienlandschaft" };

export default function Page() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted">Lade…</div>}>
      <Results />
    </Suspense>
  );
}
