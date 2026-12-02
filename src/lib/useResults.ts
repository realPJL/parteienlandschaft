"use client";

import { useEffect, useState } from "react";
import { filtersToParams, type Filters, type ResultsResponse } from "./filters";

/** Lädt /api/results für einen Filtersatz; invert = "alle außer diesen", real = echte Daten statt Vorschau */
export function useResults(filters: Filters | null, invert = false, real = false) {
  const [data, setData] = useState<ResultsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const q = filters ? filtersToParams(filters) : null;
  if (q && invert) q.set("invert", "1");
  if (q && real) q.set("echt", "1");
  const query = q?.toString() ?? null;

  useEffect(() => {
    if (query === null) return;
    let cancelled = false;
    setLoading(true);
    fetch(`/api/results?${query}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: ResultsResponse) => {
        if (!cancelled) {
          setData(d);
          setError(false);
        }
      })
      .catch(() => !cancelled && setError(true))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [query]);

  return { data, loading, error };
}
