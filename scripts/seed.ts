// Füllt die (lokale) DB mit zufälligen Test-Abgaben:  npm run seed [-- 200]
import { getDb } from "../src/lib/db";
import { generateFakeSubmissions } from "../src/lib/demo";

const n = Number(process.argv[2] ?? 200);
generateFakeSubmissions(getDb(), n);
console.log(`${n} Test-Abgaben angelegt.`);
