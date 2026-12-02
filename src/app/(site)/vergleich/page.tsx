import type { Metadata } from "next";
import { Suspense } from "react";
import Compare from "./Compare";

export const metadata: Metadata = { title: "Gruppen vergleichen – Parteienlandschaft" };

export default function Page() {
  return (
    <Suspense fallback={<div className="py-20 text-center text-muted">Lade…</div>}>
      <Compare />
    </Suspense>
  );
}
