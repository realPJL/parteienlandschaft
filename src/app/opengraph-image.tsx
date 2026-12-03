import { ImageResponse } from "next/og";
import { partyById } from "@/config/parties";
import { getResultsCached } from "@/lib/results";
import { OG_COLORS, OG_SIZE, OgBrand, OgCompass, OgFooter, OgFrame, type OgDot } from "@/lib/og";

export const alt = "Parteienlandschaft – der aktuelle Kompass: Wo die Teilnehmenden die Parteien sehen";
export const size = OG_SIZE;
export const contentType = "image/png";
export const dynamic = "force-dynamic";

/** Mindestanzahl Antworten, damit eine Partei auf dem Vorschaubild erscheint */
const MIN_FOR_PREVIEW = 5;

export default function Image() {
  const data = getResultsCached({});
  const dots: OgDot[] = data.parties
    .filter((p) => p.econ != null && p.social != null && p.n >= MIN_FOR_PREVIEW)
    .map((p) => ({ label: partyById(p.party)!.short, color: partyById(p.party)!.color, econ: p.econ!, social: p.social! }));

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, paddingRight: 40 }}>
          <OgBrand />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 52, lineHeight: 1.12, letterSpacing: -1.2 }}>{"Wo steht die Partei\u00a0–"}</div>
            <div style={{ fontSize: 52, lineHeight: 1.12, letterSpacing: -1.2, color: OG_COLORS.accent }}>
              {"deiner Meinung nach?"}
            </div>
            <div style={{ marginTop: 24, fontSize: 28, color: OG_COLORS.muted, lineHeight: 1.35 }}>
              {dots.length
                ? `So sehen ${data.total.toLocaleString("de-DE")} Teilnehmende die Parteien. Ordne sie selbst ein!`
                : "Ordne die Parteien selbst ein und sieh, wie alle anderen sie sehen."}
            </div>
          </div>
          <OgFooter />
        </div>
        <OgCompass dots={dots} size={518} />
      </OgFrame>
    ),
    size
  );
}
