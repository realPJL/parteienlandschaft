// Mini-Testanwendung für die Einbettung: simuliert eine FREMDE Website (eigener Port = eigene Origin).
//
//   npm run embed-test                                   → testet https://parteien.realpjl.dev
//   npm run embed-test -- http://localhost:3000          → testet den lokalen Dev-Server
//
// Öffnet http://localhost:5055 mit:
//  - automatischen Header-Checks (serverseitig abgefragt, daher ohne CORS-Probleme)
//  - mehreren eingebetteten Varianten (Standard, dunkel, Parteiauswahl, Filter)
//  - der Gegenprobe: die normale Startseite DARF NICHT im iframe erscheinen
// Ohne Abhängigkeiten, nur Node ≥ 18.
import http from "node:http";

const BASE = (process.argv[2] ?? "https://parteien.realpjl.dev").replace(/\/$/, "");
const PORT = Number(process.env.PORT ?? 5055);

const VARIANTS = [
  ["Standard (automatisches Farbschema)", "/embed/kompass"],
  ["Dunkel", "/embed/kompass?theme=dark"],
  ["Hell, nur CDU, SPD, Grüne", "/embed/kompass?theme=light&parteien=cdu,spd,gruene"],
  ["Filter: SPD-Wählende", "/embed/kompass?last_vote=spd"],
];

/** Erwartete Rahmen-Header je Pfad */
const CHECKS = [
  { path: "/embed/kompass", label: "Einbettung erlaubt", ok: (h) => /frame-ancestors \*/.test(h.csp ?? "") && !h.xfo },
  {
    path: "/",
    label: "Startseite gesperrt",
    ok: (h) => /sameorigin/i.test(h.xfo ?? "") && /frame-ancestors 'self'/.test(h.csp ?? ""),
  },
  {
    path: "/ergebnisse",
    label: "Ergebnisse gesperrt",
    ok: (h) => /sameorigin/i.test(h.xfo ?? "") && /frame-ancestors 'self'/.test(h.csp ?? ""),
  },
];

async function runChecks() {
  return Promise.all(
    CHECKS.map(async (c) => {
      try {
        const res = await fetch(BASE + c.path, { redirect: "manual" });
        const h = { status: res.status, csp: res.headers.get("content-security-policy"), xfo: res.headers.get("x-frame-options") };
        return { ...c, ok: res.status === 200 && c.ok(h), h };
      } catch (e) {
        return { ...c, ok: false, h: { error: String(e) } };
      }
    })
  );
}

const esc = (s) => String(s ?? "–").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);

function page(results) {
  const allOk = results.every((r) => r.ok);
  const rows = results
    .map(
      (r) => `<tr><td>${r.ok ? "✅" : "❌"}</td><td>${esc(r.label)}</td><td><code>${esc(r.path)}</code></td>
        <td><code>${esc(r.h.status ?? r.h.error)}</code></td><td><code>${esc(r.h.csp)}</code></td><td><code>${esc(r.h.xfo)}</code></td></tr>`
    )
    .join("");
  const frames = VARIANTS.map(
    ([title, path]) => `<figure><figcaption>${esc(title)}<br><code>${esc(path)}</code></figcaption>
      <iframe src="${esc(BASE + path)}" title="${esc(title)}" style="width:100%;max-width:560px;aspect-ratio:4/5;border:0" loading="lazy"></iframe></figure>`
  ).join("");
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Einbettungs-Test</title>
<style>
  body{font:15px/1.5 system-ui,sans-serif;margin:2rem;background:#f3f1ec;color:#1c1b19}
  h1{margin:0 0 .25rem} .muted{color:#6b675f} code{font-size:12px}
  table{border-collapse:collapse;margin:1rem 0;background:#fff} td,th{border:1px solid #ddd;padding:.35rem .6rem;text-align:left;vertical-align:top}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:1.5rem}
  figure{margin:0;background:#fff;padding:.75rem;border-radius:12px} figcaption{font-weight:600;margin-bottom:.5rem}
  .neg{border:3px dashed #c0392b;width:100%;height:220px}
  .banner{padding:.75rem 1rem;border-radius:10px;font-weight:600;background:${allOk ? "#dff3e2" : "#fbe0dd"}}
</style></head><body>
<h1>Einbettungs-Test</h1>
<p class="muted">Diese Seite läuft auf <code>http://localhost:${PORT}</code> und zählt damit als fremde Website.
Getestet wird: <code>${esc(BASE)}</code></p>
<p class="banner">${allOk ? "Alle Header-Checks bestanden" : "Mindestens ein Header-Check fehlgeschlagen"}</p>
<h2>1. Header-Checks (automatisch)</h2>
<table><tr><th></th><th>Erwartung</th><th>Pfad</th><th>Status</th><th>Content-Security-Policy</th><th>X-Frame-Options</th></tr>${rows}</table>
<h2>2. Eingebettete Varianten (Sichtprüfung)</h2>
<p class="muted">Erwartet: Kompass ohne Kopf-/Fußzeile, Fallzahl + „nicht repräsentativ“, Links öffnen in neuem Tab.</p>
<div class="grid">${frames}</div>
<h2>3. Gegenprobe (Sichtprüfung)</h2>
<p class="muted">Erwartet: Der Rahmen bleibt <b>leer bzw. zeigt eine Browser-Fehlermeldung</b> – die normale Seite darf nicht eingebettet werden.</p>
<iframe class="neg" src="${esc(BASE)}/" title="Gegenprobe: Startseite"></iframe>
</body></html>`;
}

http
  .createServer(async (_req, res) => {
    const results = await runChecks();
    res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    res.end(page(results));
  })
  .listen(PORT, () => {
    console.log(`Einbettungs-Test für ${BASE}`);
    console.log(`→ http://localhost:${PORT} im Browser öffnen (Strg+C beendet)`);
  });
