// Füllt die DB mit zufälligen Test-Abgaben:  npm run seed [-- 200]
import { getDb } from "../src/lib/db";
import { PARTIES } from "../src/config/parties";
import { ENUMS } from "../src/config/profile";

// grobe "Wahrnehmungs"-Zentren, nur für Testdaten
const CENTER: Record<string, [number, number]> = {
  cdu: [4, 3], csu: [4, 5], spd: [-2, -1], gruene: [-3, -6], fdp: [7, -3], afd: [5, 8], linke: [-7, -4],
  bsw: [-5, 4], fw: [3, 3], volt: [0, -7], partei: [-3, -5], oedp: [-1, 1], piraten: [-1, -6], tierschutz: [-3, -3],
};

// Klima / Europa / Migration
const EXTRA: Record<string, [number, number, number]> = {
  cdu: [3, -2, 4], csu: [4, 1, 6], spd: [-2, -4, -1], gruene: [-8, -7, -6], fdp: [6, -3, 2], afd: [8, 9, 9],
  linke: [-5, -1, -5], bsw: [3, 5, 6], fw: [4, 2, 4], volt: [-6, -9, -5], partei: [-3, -3, -4], oedp: [-7, -2, 0],
  piraten: [-4, -5, -5], tierschutz: [-8, -3, -3],
};

const n = Number(process.argv[2] ?? 200);
const rnd = (a: readonly string[]) => (Math.random() < 0.15 ? null : a[Math.floor(Math.random() * a.length)]);
const noise = () => (Math.random() + Math.random() + Math.random() - 1.5) * 5;
const clamp = (v: number) => Math.round(Math.max(-10, Math.min(10, v)) * 2) / 2;

const db = getDb();
const sub = db.prepare(
  `INSERT INTO submissions (created_at, self_econ, self_social, age_group, state, area, gender, last_vote, interest, ip_hash)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'seed')`
);
const rat = db.prepare(
  "INSERT INTO ratings (submission_id, party_id, econ, social, climate, europe, migration) VALUES (?, ?, ?, ?, ?, ?, ?)"
);
const ext = db.prepare(
  "UPDATE submissions SET extended_at = ?, self_climate = ?, self_europe = ?, self_migration = ? WHERE id = ?"
);

db.transaction(() => {
  for (let i = 0; i < n; i++) {
    const vote = rnd(ENUMS.last_vote);
    const age = rnd(ENUMS.age_group);
    const extended = Math.random() < 0.5; // die Hälfte macht die Zusatzfragen
    const base = vote && CENTER[vote] ? CENTER[vote] : [noise(), noise()];
    const id = sub.run(
      Date.now() - Math.floor(Math.random() * 30 * 86400_000),
      clamp(base[0] + noise() / 2),
      clamp(base[1] + noise() / 2),
      age, rnd(ENUMS.state), rnd(ENUMS.area), rnd(ENUMS.gender), vote,
      Math.random() < 0.15 ? null : 1 + Math.floor(Math.random() * 5)
    ).lastInsertRowid;
    for (const p of PARTIES) {
      if (Math.random() < 0.2) continue;
      let [e, s] = CENTER[p.id];
      if (vote === p.id) {
        // Eigene Partei wird gemäßigter wahrgenommen
        e *= 0.6;
        s *= 0.6;
      } else if (vote && CENTER[vote]) {
        // Kontrasteffekt: andere Parteien wirken weiter weg von der eigenen Position
        e += (e - base[0]) * 0.25;
        s += (s - base[1]) * 0.25;
      }
      if (age === "18-24" && (p.id === "cdu" || p.id === "csu")) s += 1.5; // Junge sehen die Union konservativer
      let x: (number | null)[] = [null, null, null];
      if (extended) {
        x = EXTRA[p.id].map((v) => (Math.random() < 0.1 ? null : clamp(v + noise())));
        // AfD-Wählende sehen die Grünen bei Migration noch offener
        if (vote === "afd" && p.id === "gruene" && x[2] != null) x[2] = clamp(x[2] - 2);
      }
      rat.run(id, p.id, clamp(e + noise()), clamp(s + noise()), ...x);
    }
    if (extended) {
      const sx = vote && EXTRA[vote] ? EXTRA[vote] : [noise(), noise(), noise()];
      ext.run(Date.now(), clamp(sx[0] + noise() / 2), clamp(sx[1] + noise() / 2), clamp(sx[2] + noise() / 2), id);
    }
  }
})();
console.log(`${n} Test-Abgaben angelegt.`);
