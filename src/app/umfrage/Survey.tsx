"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Slider from "@/components/Slider";
import Compass from "@/components/Compass";
import { AXES } from "@/config/axes";
import { PARTIES, partyById } from "@/config/parties";
import { MINE_KEY } from "@/lib/filters";
import { AGE_GROUPS, AREAS, GENDERS, INTEREST, STATES, VOTES, type Option } from "@/config/profile";

type Pos = { econ: number; social: number };
/** Entwurf: Achsen sind null, solange der Regler nicht bewegt wurde */
type Draft = { econ: number | null; social: number | null };
const EMPTY: Draft = { econ: null, social: null };
const isComplete = (d: Draft): d is Pos => d.econ !== null && d.social !== null;
type Profile = {
  age_group: string;
  state: string;
  area: string;
  gender: string;
  last_vote: string;
  interest: string;
};


function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function Survey() {
  const router = useRouter();
  const [order, setOrder] = useState<string[] | null>(null);
  const [step, setStep] = useState(0);
  const [ratings, setRatings] = useState<Record<string, Pos | null>>({});
  const [current, setCurrent] = useState<Draft>(EMPTY);
  const [self, setSelf] = useState<Draft>(EMPTY);
  const [selfSkip, setSelfSkip] = useState(false);
  const [profile, setProfile] = useState<Profile>({ age_group: "", state: "", area: "", gender: "", last_vote: "", interest: "" });
  const [honeypot, setHoneypot] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [already, setAlready] = useState(false);

  // Zufällige Reihenfolge erst im Browser (vermeidet Hydration-Mismatch)
  useEffect(() => {
    setOrder(shuffle(PARTIES.map((p) => p.id)));
    try {
      setAlready(!!localStorage.getItem(MINE_KEY));
    } catch {}
  }, []);

  const partyCount = PARTIES.length;
  const selfStep = partyCount;
  const profileStep = partyCount + 1;
  const totalSteps = partyCount + 2;
  const party = order && step < partyCount ? partyById(order[step])! : null;

  // Beim Wechsel zu einer Partei: vorherige Eingabe wiederherstellen
  useEffect(() => {
    if (party) setCurrent(ratings[party.id] ?? EMPTY);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, order]);

  const rated = useMemo(() => Object.values(ratings).filter(Boolean).length, [ratings]);

  function answerParty(value: Pos | null) {
    if (!party) return;
    setRatings((r) => ({ ...r, [party.id]: value }));
    setStep((s) => s + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submit() {
    setSending(true);
    setError(null);
    const list = Object.entries(ratings)
      .filter(([, v]) => v)
      .map(([party, v]) => ({ party, econ: v!.econ, social: v!.social }));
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
    };
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Absenden fehlgeschlagen.");
      try {
        localStorage.setItem(MINE_KEY, JSON.stringify({ ratings: list, self: payload.self, at: Date.now() }));
      } catch {}
      router.push("/ergebnisse?mine=1");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Absenden fehlgeschlagen.");
      setSending(false);
    }
  }

  if (!order) return <div className="py-20 text-center text-muted">Lade…</div>;

  return (
    <div className="mx-auto max-w-2xl py-6">
      {already && step === 0 && (
        <p className="mb-4 rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
          Du hast schon mal mitgemacht – gerne nochmal, aber bitte nicht spammen 🙂
        </p>
      )}

      {/* Fortschritt */}
      <div className="mb-6">
        <div className="mb-2 flex justify-between text-xs text-muted">
          <span>
            {step < partyCount ? `Partei ${step + 1} von ${partyCount}` : step === selfStep ? "Und du?" : "Über dich"}
          </span>
          <span>{rated} eingeordnet</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-grid">
          <div className="h-full bg-accent transition-all" style={{ width: `${(step / totalSteps) * 100}%` }} />
        </div>
      </div>

      {party && (
        <div className="card" key={party.id}>
          <div className="flex items-center gap-3">
            <span className="h-4 w-4 rounded-full" style={{ background: party.color }} />
            <h2 className="text-2xl font-bold">{party.short}</h2>
          </div>
          <p className="mt-1 text-sm text-muted">{party.name}</p>

          <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_180px] sm:items-center">
            <div className="space-y-6">
              <Slider
                label={AXES.econ.question}
                min={AXES.econ.min}
                max={AXES.econ.max}
                minHint={AXES.econ.minHint}
                maxHint={AXES.econ.maxHint}
                value={current.econ}
                onChange={(econ) => setCurrent((c) => ({ ...c, econ }))}
                color={party.color}
              />
              <Slider
                label={AXES.social.question}
                min={AXES.social.min}
                max={AXES.social.max}
                minHint={AXES.social.minHint}
                maxHint={AXES.social.maxHint}
                value={current.social}
                onChange={(social) => setCurrent((c) => ({ ...c, social }))}
                color={party.color}
              />
            </div>
            <div className="mx-auto w-40 sm:w-full">
              <Compass
                compact
                size={180}
                markers={isComplete(current) ? [{ id: party.id, label: party.short, color: party.color, ...current }] : []}
              />
            </div>
          </div>

          {!isComplete(current) && (
            <p className="mt-6 text-sm text-muted">Tipp beide Regler an – oder wähle „Kenne ich nicht“.</p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <button className="btn-ghost" onClick={() => setStep((s) => s - 1)} disabled={step === 0}>
              Zurück
            </button>
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={() => answerParty(null)}>Kenne ich nicht</button>
              <button
                className="btn-primary"
                onClick={() => isComplete(current) && answerParty(current)}
                disabled={!isComplete(current)}
                title={isComplete(current) ? undefined : "Bitte beide Regler setzen"}
              >
                Weiter
              </button>
            </div>
          </div>
        </div>
      )}

      {step === selfStep && (
        <div className="card">
          <h2 className="text-2xl font-bold">Und wo stehst du selbst?</h2>
          <p className="mt-1 text-sm text-muted">Damit man später filtern kann, wie z.B. Linke die Parteien sehen.</p>
          <div className={`mt-6 grid gap-6 sm:grid-cols-[1fr_180px] sm:items-center ${selfSkip ? "pointer-events-none opacity-40" : ""}`}>
            <div className="space-y-6">
              <Slider
                label={AXES.econ.question}
                min={AXES.econ.min}
                max={AXES.econ.max}
                value={self.econ}
                onChange={(econ) => setSelf((c) => ({ ...c, econ }))}
              />
              <Slider
                label={AXES.social.question}
                min={AXES.social.min}
                max={AXES.social.max}
                value={self.social}
                onChange={(social) => setSelf((c) => ({ ...c, social }))}
              />
            </div>
            <div className="mx-auto w-40 sm:w-full">
              <Compass
                compact
                size={180}
                markers={isComplete(self) ? [{ id: "self", label: "Du", color: "var(--accent)", ...self }] : []}
              />
            </div>
          </div>
          <label className="mt-6 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={selfSkip} onChange={(e) => setSelfSkip(e.target.checked)} />
            Möchte ich nicht angeben
          </label>
          <div className="mt-8 flex justify-between">
            <button className="btn-ghost" onClick={() => setStep((s) => s - 1)}>Zurück</button>
            <button
              className="btn-primary"
              onClick={() => setStep(profileStep)}
              disabled={!selfSkip && !isComplete(self)}
              title={selfSkip || isComplete(self) ? undefined : "Beide Regler setzen oder „Möchte ich nicht angeben“ wählen"}
            >
              Weiter
            </button>
          </div>
        </div>
      )}

      {step === profileStep && (
        <div className="card">
          <h2 className="text-2xl font-bold">Ein bisschen über dich</h2>
          <p className="mt-1 text-sm text-muted">Alles freiwillig. Wird nur zum Filtern der Ergebnisse genutzt.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Alter" options={AGE_GROUPS} value={profile.age_group} onChange={(v) => setProfile({ ...profile, age_group: v })} />
            <Field label="Bundesland" options={STATES} value={profile.state} onChange={(v) => setProfile({ ...profile, state: v })} />
            <Field label="Wohnort" options={AREAS} value={profile.area} onChange={(v) => setProfile({ ...profile, area: v })} />
            <Field label="Geschlecht" options={GENDERS} value={profile.gender} onChange={(v) => setProfile({ ...profile, gender: v })} />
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
          {rated === 0 && (
            <p className="mt-6 text-sm text-red-600">Du hast noch keine Partei eingeordnet – geh zurück und ordne mindestens eine ein.</p>
          )}
          {error && <p className="mt-6 text-sm text-red-600">{error}</p>}
          <p className="mt-6 text-xs text-muted">
            Mit dem Absenden willigst du ein, dass deine Antworten anonym gespeichert und als Statistik angezeigt
            werden. Details in der{" "}
            <Link href="/datenschutz" target="_blank" className="underline">
              Datenschutzerklärung
            </Link>
            .
          </p>
          <div className="mt-4 flex justify-between">
            <button className="btn-ghost" onClick={() => setStep((s) => s - 1)}>Zurück</button>
            <button className="btn-primary" onClick={submit} disabled={sending || rated === 0}>
              {sending ? "Sende…" : "Abschicken & Ergebnisse sehen"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, options, value, onChange }: { label: string; options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium">{label}</span>
      <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">keine Angabe</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>{o.label}</option>
        ))}
      </select>
    </label>
  );
}
