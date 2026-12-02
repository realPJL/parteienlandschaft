"use client";

import { AXES, AXIS_MAX, AXIS_MIN } from "@/config/axes";

export type CompassMarker = {
  id: string;
  label: string;
  color: string;
  econ: number;
  social: number;
  sdEcon?: number | null;
  sdSocial?: number | null;
  n?: number;
  points?: [number, number][];
  dimmed?: boolean;
  /** z.B. eigene Einordnung: wird als Ring gezeichnet, mit Linie zum Durchschnitt */
  compareTo?: { econ: number; social: number };
};

type Props = {
  markers: CompassMarker[];
  showPoints?: boolean;
  showSpread?: boolean;
  size?: number;
  compact?: boolean;
  onHover?: (id: string | null) => void;
  highlight?: string | null;
  /** z.B. "Beispieldaten": groß und blass quer über den Kompass (auch auf Screenshots sichtbar) */
  watermark?: string;
};

const SPAN = AXIS_MAX - AXIS_MIN;

/** Rand um die Kompassfläche (in viewBox-Einheiten) – auch für die Klick-Umrechnung im CompassPicker */
export const compassPad = (compact = false) => (compact ? 8 : 34);

export default function Compass({
  markers,
  showPoints = false,
  showSpread = false,
  size = 500,
  compact = false,
  onHover,
  highlight,
  watermark,
}: Props) {
  const pad = compassPad(compact);
  const inner = size - pad * 2;
  // x: Wirtschaft links→rechts, y: oben konservativ, unten progressiv
  const x = (v: number) => pad + ((v - AXIS_MIN) / SPAN) * inner;
  const y = (v: number) => pad + ((AXIS_MAX - v) / SPAN) * inner;
  const scale = inner / SPAN;
  const grid = Array.from({ length: SPAN / 2 + 1 }, (_, i) => AXIS_MIN + i * 2);

  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="h-auto w-full select-none" role="img" aria-label="Politischer Kompass">
      {/* Quadranten */}
      <rect x={pad} y={pad} width={inner / 2} height={inner / 2} className="fill-q-lk" />
      <rect x={pad + inner / 2} y={pad} width={inner / 2} height={inner / 2} className="fill-q-rk" />
      <rect x={pad} y={pad + inner / 2} width={inner / 2} height={inner / 2} className="fill-q-lp" />
      <rect x={pad + inner / 2} y={pad + inner / 2} width={inner / 2} height={inner / 2} className="fill-q-rp" />
      {grid.map((g) => (
        <g key={g} className="stroke-grid" strokeWidth={1}>
          <line x1={x(g)} x2={x(g)} y1={pad} y2={pad + inner} />
          <line y1={y(g)} y2={y(g)} x1={pad} x2={pad + inner} />
        </g>
      ))}
      <line x1={x(0)} x2={x(0)} y1={pad} y2={pad + inner} className="stroke-axis" strokeWidth={1.5} />
      <line y1={y(0)} y2={y(0)} x1={pad} x2={pad + inner} className="stroke-axis" strokeWidth={1.5} />

      {!compact && (
        <g className="fill-muted text-[12px]" style={{ fontSize: 12 }}>
          <text x={pad} y={size / 2 - 6}>{AXES.econ.min}</text>
          <text x={pad + inner} y={size / 2 - 6} textAnchor="end">{AXES.econ.max}</text>
          <text x={size / 2 + 6} y={pad - 10}>{AXES.social.max}</text>
          <text x={size / 2 + 6} y={size - pad + 22}>{AXES.social.min}</text>
        </g>
      )}

      {watermark && (
        <text
          x={size / 2}
          y={size / 2}
          textAnchor="middle"
          dominantBaseline="middle"
          transform={`rotate(-30 ${size / 2} ${size / 2})`}
          className="fill-foreground font-bold uppercase"
          style={{ fontSize: size / 11, letterSpacing: size / 120, opacity: 0.07, pointerEvents: "none" }}
        >
          {watermark}
        </text>
      )}

      {/* Streuung */}
      {showSpread &&
        markers.map(
          (m) =>
            m.sdEcon != null &&
            m.sdSocial != null && (
              <ellipse
                key={`sd-${m.id}`}
                cx={x(m.econ)}
                cy={y(m.social)}
                rx={Math.max(2, m.sdEcon * scale)}
                ry={Math.max(2, m.sdSocial * scale)}
                fill={m.color}
                fillOpacity={highlight && highlight !== m.id ? 0.02 : 0.1}
                stroke={m.color}
                strokeOpacity={highlight && highlight !== m.id ? 0.1 : 0.45}
                strokeDasharray="4 3"
              />
            )
        )}

      {/* Einzelpunkte */}
      {showPoints &&
        markers.map((m) =>
          m.points?.map(([e, s], i) => (
            <circle
              key={`p-${m.id}-${i}`}
              cx={x(e)}
              cy={y(s)}
              r={2.5}
              fill={m.color}
              opacity={highlight && highlight !== m.id ? 0.04 : 0.3}
            />
          ))
        )}

      {/* Vergleichslinien */}
      {markers.map(
        (m) =>
          m.compareTo && (
            <line
              key={`c-${m.id}`}
              x1={x(m.compareTo.econ)}
              y1={y(m.compareTo.social)}
              x2={x(m.econ)}
              y2={y(m.social)}
              stroke={m.color}
              strokeWidth={1.5}
              strokeDasharray="2 3"
              opacity={highlight && highlight !== m.id ? 0.15 : 0.8}
            />
          )
      )}

      {/* Marker */}
      {markers.map((m) => {
        const faded = m.dimmed || (highlight != null && highlight !== m.id);
        const ring = !!m.compareTo;
        return (
          <g
            key={m.id}
            opacity={faded ? 0.25 : 1}
            onMouseEnter={() => onHover?.(m.id)}
            onMouseLeave={() => onHover?.(null)}
            style={{ transition: "opacity 150ms", cursor: onHover ? "pointer" : undefined }}
          >
            <title>
              {`${m.label}: Wirtschaft ${m.econ.toFixed(1)}, Gesellschaft ${m.social.toFixed(1)}${m.n != null ? ` (n=${m.n})` : ""}`}
            </title>
            <circle
              cx={x(m.econ)}
              cy={y(m.social)}
              r={compact ? 7 : ring ? 6 : 8}
              fill={ring ? "var(--background)" : m.color}
              stroke={ring ? m.color : "var(--background)"}
              strokeWidth={ring ? 3 : 2}
            />
            {!compact && !ring && (
              <text
                x={x(m.econ) + 11}
                y={y(m.social) + 4}
                className="fill-foreground font-semibold"
                style={{ fontSize: 12, paintOrder: "stroke", stroke: "var(--background)", strokeWidth: 3 }}
              >
                {m.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
