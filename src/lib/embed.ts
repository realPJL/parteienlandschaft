// Parameter der Einbettung /embed/kompass (rein, getestet in tests/embed.test.ts)
import { PARTY_IDS } from "@/config/parties";
import { parseFilters } from "./results";
import type { Filters } from "./filters";

export type EmbedTheme = "light" | "dark" | null;
export type EmbedParams = { filters: Filters; parties: string[] | null; theme: EmbedTheme };

export function parseEmbedParams(params: URLSearchParams): EmbedParams {
  const raw = params.get("parteien");
  const ids = raw
    ? [...new Set(raw.split(",").map((s) => s.trim()))].filter((id) => (PARTY_IDS as readonly string[]).includes(id))
    : [];
  const t = params.get("theme");
  return {
    filters: parseFilters(params),
    parties: ids.length ? ids : null, // null = alle
    theme: t === "light" || t === "dark" ? t : null,
  };
}
