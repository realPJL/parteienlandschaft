"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Slider from "@/components/Slider";
import { type CompassMarker } from "@/components/Compass";
import CompassPicker from "@/components/CompassPicker";
import { AXES, EXTRA_AXES, type ExtraAxis } from "@/config/axes";
import { PARTIES, partyById, type Party } from "@/config/parties";
import { MINE_KEY, type Mine } from "@/lib/filters";
import { track } from "@/lib/track";
import {
  AGE_GROUPS,
  AREAS,
  GENDERS,
  INTEREST,
  STATES,
  VOTES,
  type Option,
} from "@/config/profile";

type Pos = { econ: number; social: number };
/** Entwurf: Achsen sind null, solange der Regler nicht bewegt wurde */
type Draft = { econ: number | null; social: number | null };
const EMPTY: Draft = { econ: null, social: null };
const isComplete = (d: Draft): d is Pos => d.econ !== null && d.social !== null;

type ExtraDraft = Record<ExtraAxis, number | null>;
const EMPTY_EXTRA: ExtraDraft = {
  climate: null,
  europe: null,
  migration: null,
};
const anySet = (d: ExtraDraft) => EXTRA_AXES.some((a) => d[a] !== null);

type Profile = Record<
  "age_group" | "state" | "area" | "gender" | "last_vote" | "interest",
  string
>;
const EMPTY_PROFILE: Profile = {
  age_group: "",
  state: "",
  area: "",
  gender: "",
  last_vote: "",
  interest: "",
};

/**
 * Ablauf:
 *  1. Grundrunde: alle Parteien auf Wirtschaft/Gesellschaft → eigene Position → Angaben zur Person → Absenden
 *  2. Auswahl: Ergebnisse ansehen oder "Ergebnis verschärfen"
 *  3. Zusatzrunde: Klima/Europa/Migration für die eingeordneten Parteien → eigene Position → Ergänzung absenden
 */
type Stage = "party" | "self" | "profile" | "choice" | "xparty" | "xself";

function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

function saveMine(mine: Mine) {
  try {
    localStorage.setItem(MINE_KEY, JSON.stringify(mine));
  } catch {}
}

export default function Survey() {
  const router = useRouter();
  const [order, setOrder] = useState<string[] | null>(null);
  const [stage, setStage] = useState<Stage>("party");
  const [idx, setIdx] = useState(0);

  // Grundrunde
  const [ratings, setRatings] = useState<Record<string, Pos | null>>({});
  const [current, setCurrent] = useState<Draft>(EMPTY);
  const [self, setSelf] = useState<Draft>(EMPTY);
  const [selfSkip, setSelfSkip] = useState(false);
  const [profile, setProfile] = useState<Profile>(EMPTY_PROFILE);
  const [honeypot, setHoneypot] = useState("");

  // Zusatzrunde
  const [token, setToken] = useState<string | null>(null);
  const [mine, setMine] = useState<Mine | null>(null);
  const [xratings, setXratings] = useState<Record<string, ExtraDraft | null>>(
    {},
  );
  const [xcurrent, setXcurrent] = useState<ExtraDraft>(EMPTY_EXTRA);
  const [xself, setXself] = useState<ExtraDraft>(EMPTY_EXTRA);
  const [xselfSkip, setXselfSkip] = useState(false);

  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [already, setAlready] = useState(false);
  // Signierter Startzeitpunkt (Plausibilitätsprüfung der Ausfülldauer, siehe /methodik)
  const [ticket, setTicket] = useState<string | null>(null);

  // Zufällige Reihenfolge erst im Browser (vermeidet Hydration-Mismatch)
  useEffect(() => {
    setOrder(shuffle(PARTIES.map((p) => p.id)));
    try {
      setAlready(!!localStorage.getItem(MINE_KEY));
    } catch {}
  }, []);

  // Start-Ticket holen; bei Netzwerkfehlern mit wachsenden Abständen erneut versuchen
  // (1, 2, 4, 8, 16 s) und zusätzlich bei jedem Weiterklicken. Beim Absenden selbst wird
  // NICHT mehr geholt: Ein frisches Ticket wäre wenige Millisekunden alt und damit "zu schnell".
  const ticketRef = useRef<string | null>(null);
  const loading = useRef(false);
  const loadTicket = useCallback((attempt = 0) => {
    if (ticketRef.current || loading.current) return;
    loading.current = true;
    fetch("/api/start", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d: { ticket?: string }) => {
        if (!d.ticket) throw new Error();
        ticketRef.current = d.ticket;
        setTicket(d.ticket);
      })
      .catch(() => {
        if (attempt < 5) setTimeout(() => loadTicket(attempt + 1), 1000 * 2 ** attempt);
      })
      .finally(() => (loading.current = false));
  }, []);
  useEffect(() => loadTicket(), [loadTicket]);

  const ratedIds = useMemo(
    () => (order ?? []).filter((id) => ratings[id]),
    [order, ratings],
  );
  const party = order && stage === "party" ? partyById(order[idx]) : null;
  const xparty = stage === "xparty" ? partyById(ratedIds[idx]) : null;

  // Beim Wechsel zu einer Partei: vorherige Eingabe wiederherstellen
  useEffect(() => {
    if (party) setCurrent(ratings[party.id] ?? EMPTY);
    if (xparty) setXcurrent(xratings[xparty.id] ?? EMPTY_EXTRA);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage, idx, order]);

  const go = (s: Stage, i = 0) => {
    loadTicket(); // falls der Start-Abruf bisher fehlgeschlagen ist
    setStage(s);
    setIdx(i);
    setError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Statistik: Meilensteine nur einmal pro Durchgang zählen (für den Abbruch-Trichter, ohne Inhalte)
  const milestones = useRef(new Set<string>());
  const trackOnce = (name: string, data?: Record<string, number>) => {
    if (milestones.current.has(name)) return;
    milestones.current.add(name);
    track(name, data);
  };

  function answerParty(value: Pos | null) {
    if (!party || !order) return;
    setRatings((r) => ({ ...r, [party.id]: value }));
    if ([1, 5, 10].includes(idx + 1)) trackOnce(`Umfrage: ${idx + 1}. Partei`);
    if (idx + 1 < order.length) go("party", idx + 1);
    else {
      trackOnce("Umfrage: alle Parteien");
      go("self");
    }
  }

  function answerExtra(value: ExtraDraft | null) {
    if (!xparty) return;
    setXratings((r) => ({ ...r, [xparty.id]: value }));
    if (idx + 1 < ratedIds.length) go("xparty", idx + 1);
    else go("xself");
  }

  async function post(url: string, body: unknown) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error ?? "Absenden fehlgeschlagen.");
    return data;
  }

  async function submitBase() {
    setSending(true);
    setError(null);
    const list = ratedIds.map((party) => ({ party, ...ratings[party]! }));
    const payload = {
      ratings: list,
      self: selfSkip || !isComplete(self) ? null : self,
      profile: {
        age_group: profile.age_group || null,
        state: profile.state || null,
        area: profile.area || null,
        gender: profile.gender || null,
        last_vote: profile.last_vote || null,
        interest: profile.interest ? Number(profile.interest) : null,
      },
      website: honeypot,
      ticket,
    };
    try {
      const data = await post("/api/submit", payload);
      const m: Mine = { ratings: list, self: payload.self, at: Date.now() };
      saveMine(m);
      setMine(m);
      setToken(data.token ?? null);
      trackOnce("Umfrage: abgeschickt", { parteien: list.length });
      go("choice");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Absenden fehlgeschlagen.");
    } finally {
      setSending(false);
    }
  }

  /** Schickt die Zusatzrunde ab – auch wenn sie vorzeitig beendet wird */
  async function submitExtra(includeSelf: boolean) {
    if (!token || !mine) return router.push("/ergebnisse?mine=1");
    setSending(true);
    setError(null);
    const list = Object.entries(xratings)
      .filter(([, v]) => v && anySet(v))
      .map(([party, v]) => ({ party, ...v! }));
    const selfExtra = includeSelf && !xselfSkip && anySet(xself) ? xself : null;
    try {
      await post("/api/extend", { token, ratings: list, self: selfExtra });
      saveMine({
        ...mine,
        ratings: mine.ratings.map((r) => ({
          ...r,
          ...(xratings[r.party] ?? {}),
        })),
        self: mine.self ? { ...mine.self, ...(selfExtra ?? {}) } : null,
      });
      trackOnce("Zusatzrunde: abgeschickt");
      router.push("/ergebnisse?mine=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Absenden fehlgeschlagen.");
      setSending(false);
    }
  }

  /** Bereits eingeordnete Parteien als blasse Orientierungspunkte */
  const markersFor = (ids: string[]): CompassMarker[] =>
    ids.flatMap((id) => {
      const p = partyById(id)!;
      const r = ratings[id];
      return r ? [{ id, label: p.short, color: p.color, ...r }] : [];
    });

  if (!order) return <div className="py-20 text-center text-muted">Lade…</div>;

  // Fortschritt
  const extraPhase = stage === "xparty" || stage === "xself";
  const progress = extraPhase
    ? {
        label:
          stage === "xparty"
            ? `Zusatzfragen: Partei ${idx + 1} von ${ratedIds.length}`
            : "Zusatzfragen: Und du?",
        value:
          (stage === "xparty" ? idx : ratedIds.length) / (ratedIds.length + 1),
      }
    : stage === "party"
      ? {
          label: `Partei ${idx + 1} von ${order.length}`,
          value: idx / (order.length + 2),
        }
      : stage === "self"
        ? { label: "Und du?", value: order.length / (order.length + 2) }
        : stage === "profile"
          ? {
              label: "Über dich",
              value: (order.length + 1) / (order.length + 2),
            }
          : { label: "Geschafft!", value: 1 };

  return (
    <div className="mx-auto max-w-2xl py-6">
      {already && stage === "party" && idx === 0 && (
        <p className="mb-4 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          Du hast schon mal mitgemacht – gerne nochmal, aber bitte nicht spammen
          🙂
        </p>
      )}

      <div className="mb-6">
        <div className="mb-2 flex justify-between text-xs text-muted">
          <span>{progress.label}</span>
          <span>{ratedIds.length} eingeordnet</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-grid">
          <div
            className="h-full bg-accent transition-all"
            style={{ width: `${progress.value * 100}%` }}
          />
        </div>
      </div>

      {/* ---------- Grundrunde: Partei ---------- */}
      {party && (
        <div className="card" key={party.id}>
          <PartyHeader party={party} />
          <div className="mx-auto mt-4 max-w-md">
            <CompassPicker
              value={current}
              onChange={setCurrent}
              label={party.short}
              color={party.color}
              name={`Position von ${party.acc}`}
              prompt={`Wo siehst du ${party.acc}? Tippe in den Kompass.`}
              others={markersFor(ratedIds.filter((id) => id !== party.id))}
            />
          </div>
          <SliderAlternative>
            <AxisSlider
              axis="econ"
              value={current.econ}
              onChange={(econ) => setCurrent((c) => ({ ...c, econ }))}
              color={party.color}
            />
            <AxisSlider
              axis="social"
              value={current.social}
              onChange={(social) => setCurrent((c) => ({ ...c, social }))}
              color={party.color}
            />
          </SliderAlternative>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              className="btn-ghost"
              onClick={() => go("party", idx - 1)}
              disabled={idx === 0}
            >
              Zurück
            </button>
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={() => answerParty(null)}>
                Kenne ich nicht
              </button>
              <button
                className="btn-primary"
                onClick={() => isComplete(current) && answerParty(current)}
                disabled={!isComplete(current)}
              >
                Weiter
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ---------- Grundrunde: eigene Position ---------- */}
      {stage === "self" && (
        <div className="card">
          <h2 className="text-2xl font-bold">Und wo stehst du selbst?</h2>
          <p className="mt-1 text-sm text-muted">
            Damit man später filtern kann, wie z.B. Linke die Parteien sehen.
          </p>
          <div className={selfSkip ? "pointer-events-none opacity-40" : ""} aria-disabled={selfSkip}>
            <div className="mx-auto mt-4 max-w-md">
              <CompassPicker
                value={self}
                onChange={setSelf}
                label="Du"
                color="var(--accent)"
                name="Deine eigene Position"
                prompt="Wo stehst du selbst? Tippe in den Kompass."
                others={markersFor(ratedIds)}
              />
            </div>
            <SliderAlternative>
              <AxisSlider
                axis="econ"
                hints={false}
                value={self.econ}
                onChange={(econ) => setSelf((c) => ({ ...c, econ }))}
              />
              <AxisSlider
                axis="social"
                hints={false}
                value={self.social}
                onChange={(social) => setSelf((c) => ({ ...c, social }))}
              />
            </SliderAlternative>
          </div>
          <SkipBox checked={selfSkip} onChange={setSelfSkip} />
          <div className="mt-8 flex justify-between">
            <button
              className="btn-ghost"
              onClick={() => go("party", order.length - 1)}
            >
              Zurück
            </button>
            <button
              className="btn-primary"
              onClick={() => go("profile")}
              disabled={!selfSkip && !isComplete(self)}
            >
              Weiter
            </button>
          </div>
        </div>
      )}

      {/* ---------- Grundrunde: Angaben zur Person + Absenden ---------- */}
      {stage === "profile" && (
        <div className="card">
          <h2 className="text-2xl font-bold">Ein bisschen über dich</h2>
          <p className="mt-1 text-sm text-muted">
            Alles freiwillig. Wird nur zum Filtern der Ergebnisse genutzt.
          </p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field
              label="Alter"
              options={AGE_GROUPS}
              value={profile.age_group}
              onChange={(v) => setProfile({ ...profile, age_group: v })}
            />
            <Field
              label="Bundesland"
              options={STATES}
              value={profile.state}
              onChange={(v) => setProfile({ ...profile, state: v })}
            />
            <Field
              label="Wohnort"
              options={AREAS}
              value={profile.area}
              onChange={(v) => setProfile({ ...profile, area: v })}
            />
            <Field
              label="Geschlecht"
              options={GENDERS}
              value={profile.gender}
              onChange={(v) => setProfile({ ...profile, gender: v })}
            />
            <Field
              label="Zuletzt gewählt (Bundestag)"
              options={VOTES}
              value={profile.last_vote}
              onChange={(v) => setProfile({ ...profile, last_vote: v })}
            />
            <Field
              label="Interesse an Politik"
              options={INTEREST}
              value={profile.interest}
              onChange={(v) => setProfile({ ...profile, interest: v })}
            />
          </div>
          {/* Honeypot für Bots */}
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            className="absolute -left-[9999px] h-0 w-0 opacity-0"
            aria-hidden
          />
          {ratedIds.length === 0 && (
            <p className="mt-6 text-sm text-red-600">
              Du hast noch keine Partei eingeordnet – geh zurück und ordne
              mindestens eine ein.
            </p>
          )}
          {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
          <Consent />
          <div className="mt-4 flex justify-between">
            <button className="btn-ghost" onClick={() => go("self")}>
              Zurück
            </button>
            <button
              className="btn-primary"
              onClick={submitBase}
              disabled={sending || ratedIds.length === 0}
            >
              {sending ? "Sende…" : "Abschicken"}
            </button>
          </div>
        </div>
      )}

      {/* ---------- Auswahl ---------- */}
      {stage === "choice" && (
        <div className="card">
          <p className="text-sm font-semibold text-accent">
            ✓ Gespeichert – danke fürs Mitmachen!
          </p>
          <h2 className="mt-2 text-2xl font-bold">Wie geht&apos;s weiter?</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <button
              onClick={() => router.push("/ergebnisse?mine=1")}
              className="rounded-2xl border border-border p-5 text-left transition hover:border-accent"
            >
              <div className="text-lg font-semibold">Ergebnisse ansehen</div>
              <p className="mt-1 text-sm text-muted">
                Sieh dir an, wie alle anderen die Parteien einordnen – und wie
                nah du an der Crowd liegst.
              </p>
            </button>
            <button
              onClick={() =>
                token ? (trackOnce("Zusatzrunde: gestartet"), go("xparty")) : router.push("/ergebnisse?mine=1")
              }
              className="rounded-2xl border-2 border-accent p-5 text-left transition hover:bg-surface"
            >
              <div className="text-lg font-semibold">
                Ergebnis verschärfen →
              </div>
              <p className="mt-1 text-sm text-muted">
                Ordne die {ratedIds.length}{" "}
                {ratedIds.length === 1 ? "Partei" : "Parteien"}, die du kennst,
                noch bei <b>Klima</b>, <b>Europa</b> und <b>Migration</b> ein.
                Dauert ca.{" "}
                {Math.max(1, Math.round((ratedIds.length * 12) / 60))}{" "}
                {Math.round((ratedIds.length * 12) / 60) > 1
                  ? "Minuten"
                  : "Minute"}{" "}
                und macht dein persönliches Ergebnis genauer.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* ---------- Zusatzrunde: Partei ---------- */}
      {xparty && (
        <div className="card" key={`x-${xparty.id}`}>
          <PartyHeader party={xparty} />
          <div className="mt-6 space-y-6">
            {EXTRA_AXES.map((a) => (
              <AxisSlider
                key={a}
                axis={a}
                value={xcurrent[a]}
                onChange={(v) => setXcurrent((c) => ({ ...c, [a]: v }))}
                color={xparty.color}
              />
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">
            {anySet(xcurrent)
              ? "Nicht gesetzte Themen zählen als „weiß ich nicht“."
              : "Tipp die Regler an, bei denen du eine Meinung hast."}
          </p>
          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button
              className="btn-ghost"
              onClick={() => (idx === 0 ? go("choice") : go("xparty", idx - 1))}
            >
              Zurück
            </button>
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={() => answerExtra(null)}>
                Überspringen
              </button>
              <button
                className="btn-primary"
                onClick={() => answerExtra(xcurrent)}
                disabled={!anySet(xcurrent)}
              >
                Weiter
              </button>
            </div>
          </div>
          <FinishEarly sending={sending} onClick={() => submitExtra(false)} />
        </div>
      )}

      {/* ---------- Zusatzrunde: eigene Position + Absenden ---------- */}
      {stage === "xself" && (
        <div className="card">
          <h2 className="text-2xl font-bold">
            Und wo stehst du bei diesen Themen?
          </h2>
          <p className="mt-1 text-sm text-muted">
            Freiwillig – macht den Vergleich „Wer steht dir am nächsten?“
            genauer.
          </p>
          <div
            className={`mt-6 space-y-6 ${xselfSkip ? "pointer-events-none opacity-40" : ""}`}
          >
            {EXTRA_AXES.map((a) => (
              <AxisSlider
                key={a}
                axis={a}
                hints={false}
                value={xself[a]}
                onChange={(v) => setXself((c) => ({ ...c, [a]: v }))}
              />
            ))}
          </div>
          <SkipBox checked={xselfSkip} onChange={setXselfSkip} />
          {error && <p className="mt-4 text-sm text-red-600">{error}</p>}
          <div className="mt-8 flex justify-between">
            <button
              className="btn-ghost"
              onClick={() => go("xparty", Math.max(0, ratedIds.length - 1))}
            >
              Zurück
            </button>
            <button
              className="btn-primary"
              onClick={() => submitExtra(true)}
              disabled={sending || (!xselfSkip && !anySet(xself))}
            >
              {sending ? "Sende…" : "Abschicken & Ergebnisse sehen"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PartyHeader({ party }: { party: Party }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <span
          className="h-4 w-4 rounded-full"
          style={{ background: party.color }}
        />
        <h2 className="text-2xl font-bold">{party.short}</h2>
      </div>
      <p className="mt-1 text-sm text-muted">{party.name}</p>
    </>
  );
}

/** Regler als genaue / barrierefreie Alternative zum Zieh-Kompass (gleicher State, immer synchron) */
function SliderAlternative({ children }: { children: React.ReactNode }) {
  return (
    <details className="mt-4 rounded-xl border border-border px-4 py-3">
      <summary className="cursor-pointer text-sm text-muted">Lieber mit Schiebereglern einstellen</summary>
      <div className="mt-4 space-y-6">{children}</div>
    </details>
  );
}

function AxisSlider({
  axis,
  value,
  onChange,
  color,
  hints = true,
}: {
  axis: keyof typeof AXES;
  value: number | null;
  onChange: (v: number) => void;
  color?: string;
  hints?: boolean;
}) {
  const a = AXES[axis];
  return (
    <Slider
      label={a.question}
      min={a.min}
      max={a.max}
      minHint={hints ? a.minHint : undefined}
      maxHint={hints ? a.maxHint : undefined}
      value={value}
      onChange={onChange}
      color={color}
    />
  );
}

function SkipBox({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="mt-6 flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      Möchte ich nicht angeben
    </label>
  );
}

function FinishEarly({
  sending,
  onClick,
}: {
  sending: boolean;
  onClick: () => void;
}) {
  return (
    <p className="mt-6 border-t border-border pt-4 text-center text-sm text-muted">
      Keine Lust mehr?{" "}
      <button
        className="text-accent hover:underline disabled:opacity-40"
        onClick={onClick}
        disabled={sending}
      >
        Bisherige Antworten senden & Ergebnisse ansehen
      </button>
    </p>
  );
}

function Consent() {
  return (
    <p className="mt-6 text-xs text-muted">
      Mit dem Absenden willigst du ein, dass deine Antworten anonym gespeichert
      und als Statistik angezeigt werden. Details in der{" "}
      <Link href="/datenschutz" target="_blank" className="underline">
        Datenschutzerklärung
      </Link>
      .
    </p>
  );
}

function Field({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <select
        className="select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">keine Angabe</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
