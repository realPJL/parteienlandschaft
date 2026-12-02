"use client";

import { useEffect, useState } from "react";
import { OPT_OUT_KEY } from "@/lib/analytics";

/** Schalter, um die Besucherstatistik im eigenen Browser abzuschalten (Umami prüft den Eintrag selbst) */
export default function StatsOptOut() {
  const [off, setOff] = useState<boolean | null>(null);
  useEffect(() => {
    try {
      setOff(!!localStorage.getItem(OPT_OUT_KEY));
    } catch {
      setOff(false);
    }
  }, []);
  if (off === null) return null;

  function toggle() {
    try {
      if (off) localStorage.removeItem(OPT_OUT_KEY);
      else localStorage.setItem(OPT_OUT_KEY, "1");
      setOff(!off);
    } catch {}
  }

  return (
    <p>
      <button className="btn-ghost text-sm" onClick={toggle}>
        {off ? "Statistik für mich wieder erlauben" : "Statistik für mich abschalten"}
      </button>{" "}
      <span className="text-sm text-muted">
        {off ? "Abgeschaltet – dieser Browser wird nicht gezählt." : "Gilt für diesen Browser."}
      </span>
    </p>
  );
}
