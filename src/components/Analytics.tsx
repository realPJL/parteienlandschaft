import { sanitizeUrl, UMAMI_DOMAINS, UMAMI_URL, UMAMI_WEBSITE_ID } from "@/lib/analytics";

/**
 * Umami-Tracking (cookie-frei, selbst gehostet). Nur aktiv, wenn UMAMI_URL und UMAMI_WEBSITE_ID
 * beim Build gesetzt sind, und nur auf der echten Domain. Nicht auf der Einbettung (/embed).
 */
export default function Analytics() {
  if (!UMAMI_URL || !UMAMI_WEBSITE_ID) return null;
  // Läuft vor dem Senden jedes Ereignisses: Einordnungen aus geteilten Links entfernen
  const beforeSend = `window.plBeforeSend=function(type,p){var s=(${sanitizeUrl.toString()});if(p&&p.url)p.url=s(p.url);if(p&&p.referrer)p.referrer=s(p.referrer);return p;};`;
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: beforeSend }} />
      <script
        defer
        src={`${UMAMI_URL}/script.js`}
        data-website-id={UMAMI_WEBSITE_ID}
        data-domains={UMAMI_DOMAINS}
        data-exclude-search="true"
        data-exclude-hash="true"
        data-before-send="plBeforeSend"
      />
    </>
  );
}
