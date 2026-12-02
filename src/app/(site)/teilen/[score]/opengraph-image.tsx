import { ImageResponse } from "next/og";
import { verdict } from "@/lib/compare";
import { OG_COLORS, OG_SIZE, OgBrand, OgFooter, OgFrame } from "@/lib/og";
import { parseScore } from "./score";

export const alt = "Mein Ergebnis bei der Parteienlandschaft";
export const size = OG_SIZE;
export const contentType = "image/png";

type Params = { score: string };

export default async function Image({ params }: { params: Promise<Params> | Params }) {
  const score = parseScore((await params).score);
  return new ImageResponse(
    (
      <OgFrame>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%" }}>
          <OgBrand />
          {score === null ? (
            <div style={{ display: "flex", fontSize: 64 }}>Wo steht die Partei – deiner Meinung nach?</div>
          ) : (
            <div style={{ display: "flex", alignItems: "center" }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 330,
                  height: 330,
                  borderRadius: 165,
                  border: `18px solid ${OG_COLORS.accent}`,
                  fontSize: 104,
                  color: OG_COLORS.accent,
                  letterSpacing: -3,
                }}
              >
                {`${score} %`}
              </div>
              <div style={{ display: "flex", flexDirection: "column", marginLeft: 56, width: 640 }}>
                <div style={{ fontSize: 52, lineHeight: 1.15, letterSpacing: -1 }}>
                  Übereinstimmung mit der Crowd
                </div>
                <div style={{ display: "flex", marginTop: 18, fontSize: 32, color: OG_COLORS.muted, lineHeight: 1.3 }}>
                  {`${verdict(score)} Wie nah liegst du bei der Einordnung der Parteien an allen anderen?`}
                </div>
              </div>
            </div>
          )}
          <OgFooter />
        </div>
      </OgFrame>
    ),
    size
  );
}
