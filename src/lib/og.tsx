// Bausteine für die Social-Media-Vorschaubilder (next/og, gerendert mit Satori).
// Satori kann nur einen Teil von CSS: jedes Element mit mehreren Kindern braucht display:flex.
import { AXES, AXIS_MAX, AXIS_MIN } from "@/config/axes";
import { SITE } from "@/config/site";

export const OG_SIZE = { width: 1200, height: 630 };

const C = {
  bg: "#fbfaf7",
  fg: "#1c1b19",
  muted: "#6b675f",
  accent: "#3b5bdb",
  border: "#e4e0d8",
  axis: "#b9b3a6",
  q: { lk: "#fdecec", rk: "#e9f0fd", lp: "#eaf7ea", rp: "#fbf6e2" },
};

export type OgDot = { label: string; color: string; econ: number; social: number };

export function OgFrame({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        background: C.bg,
        color: C.fg,
        padding: 56,
        fontFamily: "sans-serif",
      }}
    >
      {children}
    </div>
  );
}

export function OgBrand({ size = 34 }: { size?: number }) {
  return (
    <div style={{ display: "flex", fontSize: size, letterSpacing: -0.5 }}>
      <span>Parteien</span>
      <span style={{ color: C.accent }}>landschaft</span>
    </div>
  );
}

export function OgFooter({ text }: { text?: string }) {
  return (
    <div style={{ display: "flex", fontSize: 24, color: C.muted }}>
      {text ?? SITE.url.replace(/^https?:\/\//, "")}
    </div>
  );
}

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

const DOT = 22;
const FONT = 20;
const LABEL_H = 24;
/** grobe Textbreite für die Kollisionsprüfung (Noto Sans, 20px) */
const labelWidth = (s: string) => Math.ceil(s.length * FONT * 0.56) + 4;

/**
 * Platziert Beschriftungen ohne Überlappung: probiert rechts, links, oben, unten (und etwas versetzt)
 * und nimmt die erste Position, die weder andere Beschriftungen noch Punkte verdeckt.
 */
function placeLabels(points: { x: number; y: number; label: string }[], size: number) {
  const dots: Box[] = points.map((p) => ({ x: p.x - DOT / 2, y: p.y - DOT / 2, w: DOT, h: DOT }));
  const placed: Box[] = [];
  return points.map((p, i) => {
    const w = labelWidth(p.label);
    const r = DOT / 2 + 4;
    const candidates: Box[] = [
      { x: p.x + r, y: p.y - LABEL_H / 2, w, h: LABEL_H },
      { x: p.x - r - w, y: p.y - LABEL_H / 2, w, h: LABEL_H },
      { x: p.x - w / 2, y: p.y - r - LABEL_H, w, h: LABEL_H },
      { x: p.x - w / 2, y: p.y + r, w, h: LABEL_H },
      { x: p.x + r, y: p.y - LABEL_H - 4, w, h: LABEL_H },
      { x: p.x + r, y: p.y + 4, w, h: LABEL_H },
      { x: p.x - r - w, y: p.y - LABEL_H - 4, w, h: LABEL_H },
      { x: p.x - r - w, y: p.y + 4, w, h: LABEL_H },
    ];
    const inside = (b: Box) => b.x >= 4 && b.y >= 4 && b.x + b.w <= size - 4 && b.y + b.h <= size - 4;
    const free = (b: Box) =>
      inside(b) && !placed.some((o) => overlaps(o, b)) && !dots.some((d, j) => j !== i && overlaps(d, b));
    const box = candidates.find(free) ?? candidates.find(inside) ?? candidates[0];
    placed.push(box);
    return box;
  });
}

/** Politischer Kompass aus absolut positionierten Elementen */
export function OgCompass({ dots, size = 500 }: { dots: OgDot[]; size?: number }) {
  const half = size / 2;
  const pos = (v: number) => ((v - AXIS_MIN) / (AXIS_MAX - AXIS_MIN)) * size;
  const label = { position: "absolute" as const, fontSize: 18, color: C.muted };
  // Von außen nach innen platzieren: Punkte am Rand haben weniger Ausweichmöglichkeiten
  const points = dots
    .map((d) => ({ ...d, x: pos(d.econ), y: size - pos(d.social) }))
    .sort((a, b) => Math.hypot(b.x - size / 2, b.y - size / 2) - Math.hypot(a.x - size / 2, a.y - size / 2));
  const labels = placeLabels(points, size);
  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        display: "flex",
        borderRadius: 16,
        overflow: "hidden",
        border: `1px solid ${C.border}`,
      }}
    >
      <div style={{ position: "absolute", left: 0, top: 0, width: half, height: half, background: C.q.lk }} />
      <div style={{ position: "absolute", left: half, top: 0, width: half, height: half, background: C.q.rk }} />
      <div style={{ position: "absolute", left: 0, top: half, width: half, height: half, background: C.q.lp }} />
      <div style={{ position: "absolute", left: half, top: half, width: half, height: half, background: C.q.rp }} />
      <div style={{ position: "absolute", left: half - 1, top: 0, width: 2, height: size, background: C.axis }} />
      <div style={{ position: "absolute", left: 0, top: half - 1, width: size, height: 2, background: C.axis }} />
      <div style={{ ...label, left: 12, top: half + 8 }}>{AXES.econ.min}</div>
      <div style={{ ...label, right: 12, top: half + 8 }}>{AXES.econ.max}</div>
      <div style={{ ...label, left: half + 10, top: 10 }}>{AXES.social.max}</div>
      <div style={{ ...label, left: half + 10, bottom: 10 }}>{AXES.social.min}</div>
      {points.map((p) => (
        <div
          key={`dot-${p.label}`}
          style={{
            position: "absolute",
            left: p.x - DOT / 2,
            top: p.y - DOT / 2,
            width: DOT,
            height: DOT,
            borderRadius: DOT / 2,
            background: p.color,
            border: `3px solid ${C.bg}`,
          }}
        />
      ))}
      {points.map((p, i) => (
        <div
          key={`label-${p.label}`}
          style={{
            position: "absolute",
            left: labels[i].x,
            top: labels[i].y,
            height: LABEL_H,
            display: "flex",
            alignItems: "center",
            fontSize: FONT,
            color: C.fg,
          }}
        >
          {p.label}
        </div>
      ))}
    </div>
  );
}

export const OG_COLORS = C;
