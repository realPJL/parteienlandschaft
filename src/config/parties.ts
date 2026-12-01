export type Party = {
  id: string;
  name: string;
  short: string;
  color: string;
  /** Akkusativ mit Artikel, z.B. "die Grünen", "das BSW" */
  acc: string;
  /** Bezeichnung der Wählenden, z.B. "Grünen-Wählende" */
  voters: string;
};

// Reihenfolge wird in der Umfrage zufällig gemischt.
export const PARTIES: Party[] = [
  { id: "cdu", short: "CDU", name: "Christlich Demokratische Union", color: "#1f1f1f", acc: "die CDU", voters: "CDU-Wählende" },
  { id: "csu", short: "CSU", name: "Christlich-Soziale Union", color: "#0570c9", acc: "die CSU", voters: "CSU-Wählende" },
  { id: "spd", short: "SPD", name: "Sozialdemokratische Partei Deutschlands", color: "#e3000f", acc: "die SPD", voters: "SPD-Wählende" },
  { id: "gruene", short: "Grüne", name: "Bündnis 90/Die Grünen", color: "#1aa037", acc: "die Grünen", voters: "Grünen-Wählende" },
  { id: "fdp", short: "FDP", name: "Freie Demokratische Partei", color: "#e5c100", acc: "die FDP", voters: "FDP-Wählende" },
  { id: "afd", short: "AfD", name: "Alternative für Deutschland", color: "#009ee0", acc: "die AfD", voters: "AfD-Wählende" },
  { id: "linke", short: "Linke", name: "Die Linke", color: "#be3075", acc: "die Linke", voters: "Linken-Wählende" },
  { id: "bsw", short: "BSW", name: "Bündnis Sahra Wagenknecht", color: "#792351", acc: "das BSW", voters: "BSW-Wählende" },
  { id: "fw", short: "FW", name: "Freie Wähler", color: "#f28f00", acc: "die Freien Wähler", voters: "FW-Wählende" },
  { id: "volt", short: "Volt", name: "Volt Deutschland", color: "#562883", acc: "Volt", voters: "Volt-Wählende" },
  { id: "partei", short: "PARTEI", name: "Die PARTEI", color: "#b5152b", acc: "Die PARTEI", voters: "PARTEI-Wählende" },
  { id: "oedp", short: "ÖDP", name: "Ökologisch-Demokratische Partei", color: "#ff6400", acc: "die ÖDP", voters: "ÖDP-Wählende" },
  { id: "piraten", short: "Piraten", name: "Piratenpartei Deutschland", color: "#ff8800", acc: "die Piraten", voters: "Piraten-Wählende" },
  { id: "tierschutz", short: "Tierschutz", name: "Partei Mensch Umwelt Tierschutz", color: "#006c86", acc: "die Tierschutzpartei", voters: "Tierschutzpartei-Wählende" },
];

export const PARTY_IDS = PARTIES.map((p) => p.id) as [string, ...string[]];
export const partyById = (id: string) => PARTIES.find((p) => p.id === id);
