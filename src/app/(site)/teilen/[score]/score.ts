/** Gültiger Übereinstimmungswert aus der URL (0–100) oder null */
export function parseScore(raw: string): number | null {
  if (!/^\d{1,3}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 0 && n <= 100 ? n : null;
}
