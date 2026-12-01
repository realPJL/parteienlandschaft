import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

/** Liest den aktuellen Commit direkt aus .git (ohne git-Binary, funktioniert auch im Docker-Build). */
function gitCommit(): string {
  try {
    const gitDir = path.join(process.cwd(), ".git");
    const head = fs.readFileSync(path.join(gitDir, "HEAD"), "utf8").trim();
    if (!head.startsWith("ref: ")) return head; // detached HEAD
    const ref = head.slice(5);
    const loose = path.join(gitDir, ref);
    if (fs.existsSync(loose)) return fs.readFileSync(loose, "utf8").trim();
    const packed = fs.readFileSync(path.join(gitDir, "packed-refs"), "utf8");
    const line = packed.split("\n").find((l) => l.endsWith(" " + ref));
    return line ? line.split(" ")[0] : "";
  } catch {
    return "";
  }
}

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: ["better-sqlite3"],
  env: {
    NEXT_PUBLIC_GIT_COMMIT: process.env.GIT_COMMIT || gitCommit(),
  },
};

export default nextConfig;
