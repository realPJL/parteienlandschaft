import fs from "node:fs";
import os from "node:os";
import path from "node:path";

// Frische Datenbank pro Testdatei (Module + globalThis sind pro Datei isoliert)
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pl-test-"));
process.env.DB_PATH = path.join(dir, "test.db");
process.env.IP_SALT = "test-salt";
