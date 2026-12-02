"use client";

import { useEffect, useState } from "react";
import { PARTIES } from "@/config/parties";
import { filtersToParams, type Filters } from "@/lib/filters";
import { track } from "@/lib/track";

type Theme = "" | "light" | "dark";

/** Einbettungscode für den Crowd-Kompass – übernimmt Filter und ausgeblendete Parteien */
export default function EmbedCode({ filters, hidden }: { filters: Filters; hidden: Set<string> }) {
  const [theme, setTheme] = useState<Theme>("");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("");
  useEffect(() => setOrigin(window.location.origin), []);

  const q = filtersToParams(filters);
  if (hidden.size) q.set("parteien", PARTIES.filter((p) => !hidden.has(p.id)).map((p) => p.id).join(","));
  if (theme) q.set("theme", theme);
  const src = `${origin}/embed/kompass${q.size ? `?${q}` : ""}`;
  const code = `<iframe src="${src.replace(/&/g, "&amp;")}" title="Parteienlandschaft: Wie die Teilnehmenden die Parteien sehen" style="width:100%;max-width:560px;aspect-ratio:4/5;border:0" loading="lazy"></iframe>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      track("Einbettung: Code kopiert");
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  return (
    <details className="card">
      <summary className="cursor-pointer font-semibold">Diesen Kompass auf deiner Seite einbetten</summary>
      <p className="mt-2 text-sm text-muted">
        Für Blogs, Artikel oder Foren: Der Kompass übernimmt die aktuellen Filter und ausgeblendeten Parteien,
        aktualisiert sich automatisch und zeigt <b>immer nur echte Teilnahmen</b> (nie Beispieldaten), mit Fallzahl
        und Link hierher.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm">
            Farbschema
            <select className="select w-auto" value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
              <option value="">automatisch</option>
              <option value="light">hell</option>
              <option value="dark">dunkel</option>
            </select>
          </label>
          <textarea
            readOnly
            value={code}
            rows={5}
            onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-xl border border-border bg-surface p-3 font-mono text-xs"
            aria-label="Einbettungscode"
          />
          <button className="btn-primary" onClick={copy}>
            {copied ? "Kopiert!" : "Code kopieren"}
          </button>
        </div>
        {origin && (
          <iframe
            src={src}
            title="Vorschau der Einbettung"
            className="w-full rounded-xl border border-border"
            style={{ aspectRatio: "4 / 5" }}
            loading="lazy"
          />
        )}
      </div>
    </details>
  );
}
