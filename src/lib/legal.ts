// Nur serverseitig verwenden. Persönliche Angaben kommen aus der Umgebung (.env),
// damit sie nicht im öffentlichen Repository stehen.
export function getLegal() {
  const e = (k: string) => process.env[k]?.trim() || "";
  const legal = {
    name: e("LEGAL_NAME"),
    street: e("LEGAL_STREET"),
    city: e("LEGAL_CITY"),
    email: e("LEGAL_EMAIL"),
    hoster: e("LEGAL_HOSTER"),
  };
  return { ...legal, complete: !!(legal.name && legal.street && legal.city && legal.email) };
}
