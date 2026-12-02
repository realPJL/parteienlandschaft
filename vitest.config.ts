import { defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Jede Testdatei bekommt eine eigene, frische SQLite-DB
    setupFiles: ["tests/setup.ts"],
  },
});
