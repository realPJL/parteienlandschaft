export type Party = {
  id: string;
  name: string;
  short: string;
  color: string;
};

// Reihenfolge wird in der Umfrage zufällig gemischt.
export const PARTIES: Party[] = [
  { id: "cdu", short: "CDU", name: "Christlich Demokratische Union", color: "#1f1f1f" },
  { id: "csu", short: "CSU", name: "Christlich-Soziale Union", color: "#0570c9" },
  { id: "spd", short: "SPD", name: "Sozialdemokratische Partei Deutschlands", color: "#e3000f" },
  { id: "gruene", short: "Grüne", name: "Bündnis 90/Die Grünen", color: "#1aa037" },
  { id: "fdp", short: "FDP", name: "Freie Demokratische Partei", color: "#e5c100" },
  { id: "afd", short: "AfD", name: "Alternative für Deutschland", color: "#009ee0" },
  { id: "linke", short: "Linke", name: "Die Linke", color: "#be3075" },
  { id: "bsw", short: "BSW", name: "Bündnis Sahra Wagenknecht", color: "#792351" },
  { id: "fw", short: "FW", name: "Freie Wähler", color: "#f28f00" },
  { id: "volt", short: "Volt", name: "Volt Deutschland", color: "#562883" },
  { id: "partei", short: "PARTEI", name: "Die PARTEI", color: "#b5152b" },
  { id: "oedp", short: "ÖDP", name: "Ökologisch-Demokratische Partei", color: "#ff6400" },
  { id: "piraten", short: "Piraten", name: "Piratenpartei Deutschland", color: "#ff8800" },
  { id: "tierschutz", short: "Tierschutz", name: "Partei Mensch Umwelt Tierschutz", color: "#006c86" },
];

export const PARTY_IDS = PARTIES.map((p) => p.id) as [string, ...string[]];
export const partyById = (id: string) => PARTIES.find((p) => p.id === id);
