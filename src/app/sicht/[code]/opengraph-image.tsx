import { ImageResponse } from "next/og";
import { partyById } from "@/config/parties";
import { OG_COLORS, OG_SIZE, OgBrand, OgCompass, OgFooter, OgFrame, type OgDot } from "@/lib/og";
import { decodeView } from "@/lib/viewcode";

export const alt = "So sehe ich die Parteien – mein Kompass bei der Parteienlandschaft";
export const size = OG_SIZE;
export const contentType = "image/png";

type Params = { code: string };

export default async function Image({ params }: { params: Promise<Params> | Params }) {
  const view = decodeView((await params).code);
  const dots: OgDot[] = (view?.ratings ?? []).map((r) => {
    const p = partyById(r.party)!;
    return { label: p.short, color: p.color, econ: r.econ, social: r.social };
  });
  if (view?.self) dots.push({ label: "Ich", color: OG_COLORS.accent, ...view.self });

  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, paddingRight: 40 }}>
          <OgBrand />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 56, lineHeight: 1.12, letterSpacing: -1.2 }}>{"So sehe ich"}</div>
            <div style={{ fontSize: 56, lineHeight: 1.12, letterSpacing: -1.2 }}>{"die Parteien."}</div>
            <div style={{ fontSize: 56, lineHeight: 1.12, letterSpacing: -1.2, color: OG_COLORS.accent }}>
              {"Und du?"}
            </div>
            <div style={{ marginTop: 24, fontSize: 28, color: OG_COLORS.muted, lineHeight: 1.35 }}>
              {"Ordne die Parteien selbst ein und vergleiche mit allen anderen."}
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
