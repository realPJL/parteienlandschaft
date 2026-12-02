// Web-Statistik (Umami, selbst gehostet, ohne Cookies). Alles optional: Ohne Konfiguration
// oder mit Werbeblocker passiert einfach nichts. Nie personenbezogene oder politische Angaben senden!
declare global {
  interface Window {
    umami?: { track: (name: string, data?: Record<string, string | number | boolean>) => void };
  }
}

export function track(name: string, data?: Record<string, string | number | boolean>) {
  try {
    window.umami?.track(name, data);
  } catch {}
}
