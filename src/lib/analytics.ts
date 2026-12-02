// Konfiguration und URL-Bereinigung für Umami (client- und serverseitig nutzbar)

export const UMAMI_URL = (process.env.NEXT_PUBLIC_UMAMI_URL ?? "").replace(/\/$/, "");
export const UMAMI_WEBSITE_ID = process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID ?? "";
/** Nur auf der echten Domain zählen (nicht lokal, nicht in der CI) */
export const UMAMI_DOMAINS = process.env.NEXT_PUBLIC_UMAMI_DOMAINS || "parteien.realpjl.dev";
/** Opt-out: Umami prüft diesen localStorage-Eintrag selbst */
export const OPT_OUT_KEY = "umami.disabled";

/**
 * Geteilte Kompass-Links enthalten die Einordnungen im Pfad (/sicht/<code>) –
 * die landen NIE in der Statistik, nur als "/sicht/[code]".
 */
export function sanitizeUrl(url: string): string {
  return url.replace(/^((?:https?:\/\/[^/]+)?\/sicht\/)[^/?#]+/, "$1[code]");
}
