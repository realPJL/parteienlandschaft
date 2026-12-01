export const SITE = {
  name: "Parteienlandschaft",
  url: "https://parteien.realpjl.dev",
  repo: "https://github.com/realPJL/parteienlandschaft",
};

/** Commit, aus dem diese Version gebaut wurde (wird in next.config.ts zur Build-Zeit gesetzt). */
export const GIT_COMMIT = process.env.NEXT_PUBLIC_GIT_COMMIT || "unbekannt";
