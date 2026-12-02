// Start-Ticket: Der Server signiert den Startzeitpunkt der Umfrage, damit die Ausfülldauer
// nicht vom Browser behauptet, sondern serverseitig gemessen wird. Enthält nur einen Zeitstempel.
import crypto from "node:crypto";

const SECRET = () => process.env.IP_SALT ?? "parteienlandschaft-dev-salt";
const sign = (ts: string) => crypto.createHmac("sha256", SECRET()).update(`ticket:${ts}`).digest("hex").slice(0, 32);

export function issueTicket(now = Date.now()): string {
  const ts = String(now);
  return `${ts}.${sign(ts)}`;
}

/** Alter des Tickets in ms – oder null, wenn es fehlt, gefälscht ist oder aus der Zukunft stammt */
export function ticketAge(ticket: string | null | undefined, now = Date.now()): number | null {
  const m = ticket?.match(/^(\d{1,15})\.([0-9a-f]{32})$/);
  if (!m) return null;
  const expected = Buffer.from(sign(m[1]));
  if (!crypto.timingSafeEqual(expected, Buffer.from(m[2]))) return null;
  const age = now - Number(m[1]);
  return age >= 0 ? age : null;
}
