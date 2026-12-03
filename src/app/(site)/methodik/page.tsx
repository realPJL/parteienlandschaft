import type { Metadata } from "next";
import Link from "next/link";
import Prose from "@/components/Prose";
import { AXES, ALL_AXES, AXIS_MAX, AXIS_MIN, EXTRA_AXES } from "@/config/axes";
import { PARTIES } from "@/config/parties";
import { GIT_COMMIT, SITE } from "@/config/site";
import { DESCRIBE_THRESHOLD, MIN_COMPARE_N, TENDENCY_THRESHOLD } from "@/lib/compare";
import { IP_HASH_TTL_MS } from "@/lib/db";
import {
  CACHE_MS,
  DIVERSITY,
  EXTRA_SLOTS,
  getInsights,
  INSIGHT_ALPHA,
  INSIGHT_MIN_DIFF,
  INSIGHT_MIN_N,
  MAX_AXES_PER_INSIGHT,
  MAX_INSIGHTS,
} from "@/lib/insights";
import { fmt1 } from "@/lib/labels";
import { getSelfImage } from "@/lib/selfimage";
import { DEMO_SIZE, DEMO_UNTIL } from "@/lib/demo";
import { getFlagStats } from "@/lib/flagstats";
import {
  DUPLICATE_MIN_PARTIES,
  DUPLICATE_WINDOW_MS,
  EXTREME_MIN_PARTIES,
  EXTREME_SHARE,
  MIN_BASE_MS,
  MIN_PER_PARTY_MS,
  SAME_MIN_PARTIES,
} from "@/lib/plausibility";
import { RATE_LIMIT } from "@/lib/limits";
import { getTotalSubmissionsCached, MIN_N, POINTS_PER_PARTY } from "@/lib/results";

export const metadata: Metadata = {
  title: "Methodik – Parteienlandschaft",
  description: "Wie die Parteienlandschaft rechnet: Durchschnitte, Filter, persönliches Ergebnis und Auffälligkeiten.",
};
export const dynamic = "force-dynamic";

/** Typografisch korrektes Vorzeichen (− statt -) */
const signed = (v: number) => (v < 0 ? `−${-v}` : `+${v}`);

/** Link auf eine Datei im Repo – in genau der Version, die gerade läuft */
function Src({ path, children }: { path: string; children?: React.ReactNode }) {
  const ref = /^[0-9a-f]{40}$/.test(GIT_COMMIT) ? GIT_COMMIT : "main";
  return <a href={`${SITE.repo}/blob/${ref}/${path}`}>{children ?? <code>{path}</code>}</a>;
}

const TOC = [
  ["kurz", "Kurz gesagt"],
  ["fragen", "Was gefragt wird"],
  ["durchschnitt", "Durchschnitt und Streuung"],
  ["filter", "Filter und Vergleiche"],
  ["ergebnis", "Dein persönliches Ergebnis"],
  ["auffaelligkeiten", "Auffälligkeiten"],
  ["eigenbild", "Eigenbild und Fremdbild"],
  ["beispieldaten", "Beispieldaten in der Startphase"],
  ["manipulation", "Schutz vor Manipulation"],
  ["plausibilitaet", "Plausibilitätsprüfung"],
  ["grenzen", "Grenzen"],
] as const;

export default function Page() {
  const insights = getInsights();
  const selfImage = getSelfImage();
  const flagStats = getFlagStats();
  const total = getTotalSubmissionsCached();
  const pThreshold = INSIGHT_ALPHA / Math.max(1, insights.tests);
  const ttlMin = Math.round(IP_HASH_TTL_MS / 60_000);

  return (
    <Prose>
      <h1>Methodik</h1>
      <p>
        Hier steht, wie die Seite rechnet – ohne Vereinfachungen. Alle Zahlen auf dieser Seite (Mindestanzahlen,
        Schwellen, Grenzen) kommen direkt aus dem Code, der gerade läuft. Zu jedem Abschnitt gibt es einen Link auf die
        entsprechende Datei im{" "}
        <a href={SITE.repo}>öffentlichen Repository</a>
        {/^[0-9a-f]{40}$/.test(GIT_COMMIT) && (
          <>
            , in genau dieser Version (<code>{GIT_COMMIT.slice(0, 7)}</code>)
          </>
        )}
        .
      </p>
      <nav className="mb-6 rounded-xl border border-border p-4 text-sm">
        <ol>
          {TOC.map(([id, label]) => (
            <li key={id}>
              <a href={`#${id}`}>{label}</a>
            </li>
          ))}
        </ol>
      </nav>

      <h2 id="kurz">Kurz gesagt</h2>
      <ul>
        <li>Die Seite zeigt, wie die Teilnehmenden die Parteien <b>wahrnehmen</b> – nicht, wo die Parteien „wirklich“ stehen.</li>
        <li>Alle Werte sind einfache Durchschnitte. Niemand wird gewichtet, nichts wird nachträglich angepasst.</li>
        <li>
          Gruppen werden erst ab einer Mindestzahl an Antworten gezeigt, „Auffälligkeiten“ nur, wenn sie statistisch
          sehr unwahrscheinlich Zufall sind.
        </li>
        <li>Die Teilnehmenden sind keine repräsentative Stichprobe der Bevölkerung.</li>
      </ul>

      <h2 id="fragen">Was gefragt wird</h2>
      <p>
        Jede Partei wird auf einer Skala von <code>{signed(AXIS_MIN)}</code> bis <code>{signed(AXIS_MAX)}</code> (in
        0,5er-Schritten) eingeordnet:
      </p>
      <ul>
        {ALL_AXES.map((a) => (
          <li key={a}>
            <b>{AXES[a].label}</b>: {AXES[a].min} ({signed(AXIS_MIN)}) bis {AXES[a].max} ({signed(AXIS_MAX)})
            {(EXTRA_AXES as readonly string[]).includes(a) && " – optional"}
          </li>
        ))}
      </ul>
      <ul>
        <li>
          Die {PARTIES.length} Parteien kommen in <b>zufälliger Reihenfolge</b>, damit nicht immer dieselben Parteien
          am Anfang (mit mehr Aufmerksamkeit) oder am Ende (mit mehr Ermüdung) stehen.
        </li>
        <li>
          Wirtschaft und Gesellschaft werden durch <b>Tippen oder Ziehen auf einem Kompass</b> eingeordnet (beide
          Achsen auf einmal); wer mag, nutzt stattdessen zwei Schieberegler oder die Pfeiltasten – alle Wege liefern
          dieselben Werte. Die Zusatzthemen werden mit Reglern beantwortet.
        </li>
        <li>
          Es gibt <b>keinen Startwert</b>. Weiter geht es erst, wenn eine Position gesetzt ist – sonst würde schnelles
          Durchklicken alle Parteien in die Mitte ziehen. „Kenne ich nicht“ überspringt eine Partei.
        </li>
        <li>
          Auf dem Kompass werden die <b>bereits eingeordneten Parteien blass angezeigt</b>. Das erleichtert, Parteien
          relativ zueinander einzuordnen („etwas links von …“), kann die Antworten aber auch beeinflussen. Ältere
          Abgaben (vor Dezember 2026) entstanden nur mit Schiebereglern und ohne diese Orientierungspunkte.
        </li>
        <li>
          Danach: die eigene Position auf denselben Achsen und freiwillige Angaben (Alter, Bundesland, Wohnort,
          Geschlecht, zuletzt gewählte Partei, Interesse an Politik). Alles optional.
        </li>
        <li>
          Die Grundrunde wird sofort gespeichert. Wer möchte, ordnet danach in einer Zusatzrunde dieselben Parteien
          noch bei {EXTRA_AXES.map((a) => AXES[a].label).join(", ")} ein. Nicht berührte Regler zählen dort als „weiß
          ich nicht“. Deshalb haben die Zusatzthemen eigene, meist kleinere Fallzahlen.
        </li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/config/axes.ts" />, <Src path="src/app/(site)/umfrage/Survey.tsx" />,{" "}
        <Src path="src/lib/schema.ts" /> (was der Server akzeptiert)
      </p>

      <h2 id="durchschnitt">Durchschnitt und Streuung</h2>
      <ul>
        <li>
          Der <b>Punkt</b> einer Partei ist der arithmetische Mittelwert aller Einordnungen, getrennt pro Achse.
        </li>
        <li>
          Die <b>gestrichelte Ellipse</b> zeigt ±1 Standardabweichung, getrennt pro Achse (achsenparallel). Grob: Etwa
          zwei Drittel der Einordnungen liegen innerhalb. Eine große Ellipse heißt: Die Leute sind sich uneinig.
        </li>
        <li>
          „Einzelne Antworten“ zeigt eine zufällige Stichprobe von höchstens {POINTS_PER_PARTY} Einordnungen pro
          Partei – bei jedem Laden neu gezogen.
        </li>
        <li>
          Bei den Zusatzthemen ist der Balken ebenfalls ±1 Standardabweichung. Gezählt werden nur die Antworten, die
          zum jeweiligen Thema tatsächlich gegeben wurden.
        </li>
        <li>Deine eigene Abgabe ist in den Durchschnitten enthalten.</li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/results.ts" />
      </p>

      <h2 id="filter">Filter und Vergleiche</h2>
      <ul>
        <li>
          Filter wählen Abgaben aus, deren Angabe genau passt. Wer „keine Angabe“ gewählt hat, fällt bei diesem Filter
          heraus.
        </li>
        <li>
          <b>Selbstbild</b> wird aus der eigenen Position berechnet: z.B. „links-progressiv“ = Wirtschaft &lt; 0{" "}
          <i>und</i> Gesellschaft &lt; 0. Wer auf einer Achse genau 0 angibt, gehört zu keinem Quadranten.
        </li>
        <li>
          Sobald ein Filter aktiv ist, werden Parteien mit weniger als <b>{MIN_N} Antworten</b> ausgeblendet – zum
          Schutz einzelner Personen und weil ein Durchschnitt aus 2–3 Antworten nichts aussagt.
        </li>
        <li>
          Beim <Link href="/vergleich">Gruppenvergleich</Link> bedeutet „alle außer Gruppe A“ wirklich alle übrigen
          Abgaben – auch die ohne Angabe. Die Spalte „Abst.“ ist der Abstand der beiden Gruppen-Durchschnitte auf dem
          Kompass: √(ΔWirtschaft² + ΔGesellschaft²).
        </li>
        <li>
          Der <b>einbettbare Kompass</b> (für andere Websites) zeigt immer nur echte, geprüfte Teilnahmen – nie
          Beispieldaten – und Parteien erst ab {MIN_N} Antworten, auch ohne Filter. Fallzahl, Datum und der Hinweis
          „nicht repräsentativ“ stehen immer dabei.
        </li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/results.ts" /> (<code>whereClause</code>), <Src path="src/app/(site)/vergleich/Compare.tsx" />,{" "}
        <Src path="src/app/embed/kompass/page.tsx" />
      </p>

      <h2 id="ergebnis">Dein persönliches Ergebnis</h2>
      <p>
        Nach dem Abschicken wird deine Einordnung mit dem Durchschnitt <b>aller</b> Teilnehmenden verglichen
        (unabhängig von gesetzten Filtern). Deine Antworten dafür liegen nur in deinem Browser.
      </p>
      <ol>
        <li>
          Pro Partei: Abweichung <code>d</code> auf jeder Achse, die du beantwortet hast und für die es mindestens{" "}
          {MIN_COMPARE_N} Crowd-Antworten gibt.
        </li>
        <li>
          Abstand pro Partei: <code>√(Mittelwert von d²) · √2</code>. Bei zwei Achsen ist das genau der Abstand auf
          dem Kompass; mit Zusatzthemen bleibt die Skala dadurch vergleichbar.
        </li>
        <li>
          <b>Übereinstimmung</b> = <code>100 % · (1 − mittlerer Abstand / {fmt1(Math.hypot(10, 10))})</code>, mindestens
          0 %. {fmt1(Math.hypot(10, 10))} ist der Abstand von der Mitte in eine Ecke des Kompasses.
        </li>
        <li>
          „Größte Abweichung“ und „Volltreffer“ sind die Parteien mit dem größten bzw. kleinsten Abstand. Eine Richtung
          wird ab {fmt1(DESCRIBE_THRESHOLD)} Punkten genannt.
        </li>
        <li>
          „Deine Tendenz“: Mittelwert deiner Abweichungen über alle Parteien. Ab {fmt1(TENDENCY_THRESHOLD)} Punkten gilt
          sie als systematisch.
        </li>
        <li>„Dir am nächsten“: die Partei, deren Crowd-Durchschnitt am nächsten an deiner eigenen Position liegt.</li>
      </ol>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/compare.ts" />
      </p>

      <h2 id="auffaelligkeiten">Auffälligkeiten</h2>
      <p>Die Seite sucht automatisch nach Gruppen, die eine Partei anders sehen als alle anderen:</p>
      <ol>
        <li>
          Für jede Gruppe (jeder Wert jedes Filters, z.B. „Frauen“, „Grünen-Wählende“, „Rechts-Konservative“), jede
          Partei und jede Achse werden die Einordnungen der Gruppe mit denen <b>aller anderen</b> verglichen.
        </li>
        <li>Geprüft wird nur, wenn beide Seiten mindestens {INSIGHT_MIN_N} Bewertungen haben.</li>
        <li>
          Test: Welch-t-Test (ungleiche Varianzen), wegen der Mindestgröße mit der Normalverteilung angenähert,
          zweiseitig.
        </li>
        <li>
          <b>Bonferroni-Korrektur</b>: Weil sehr viele Vergleiche gleichzeitig laufen, würden bei einer normalen
          Schwelle (p &lt; {INSIGHT_ALPHA}) allein durch Zufall viele „Treffer“ entstehen. Deshalb muss jeder einzelne
          Vergleich p &lt; {INSIGHT_ALPHA} / Anzahl der Vergleiche erreichen. Damit liegt die Wahrscheinlichkeit, dass
          auch nur ein reiner Zufallstreffer angezeigt wird, unter {Math.round(INSIGHT_ALPHA * 100)} %.
        </li>
        <li>
          Zusätzlich muss der Unterschied mindestens {fmt1(INSIGHT_MIN_DIFF)} Punkt betragen – bei vielen Antworten
          sind sonst auch winzige, bedeutungslose Unterschiede „signifikant“.
        </li>
      </ol>
      <div className="mb-4 rounded-xl border border-border p-4 text-sm">
        <b>Gerade jetzt</b> ({total.toLocaleString("de-DE")} Teilnahmen): {insights.tests.toLocaleString("de-DE")}{" "}
        Vergleiche → Schwelle p &lt; {pThreshold.toExponential(1).replace(".", ",")} →{" "}
        {insights.insights.length} {insights.insights.length === 1 ? "Auffälligkeit" : "Auffälligkeiten"}. Neu
        berechnet höchstens alle {Math.round(CACHE_MS / 1000)} Sekunden.
      </div>
      <h3>Auswahl und Formulierung</h3>
      <ul>
        <li>
          Sortiert nach Größe des Unterschieds; angezeigt werden höchstens {MAX_INSIGHTS}. Damit nicht eine Gruppe oder
          Partei alles dominiert: max. {DIVERSITY.perGroup} pro Gruppe, {DIVERSITY.perParty} pro Partei,{" "}
          {DIVERSITY.perDimension} pro Merkmal und {DIVERSITY.ownParty} der Art „Wählende sehen die eigene Partei …“.
        </li>
        <li>
          Bis zu {EXTRA_SLOTS} Plätze sind für Zusatzthemen reserviert – dort gibt es weniger Antworten, und die
          Effekte sind meist kleiner, sodass sie sonst nie auftauchen würden.
        </li>
        <li>Pro Satz werden höchstens {MAX_AXES_PER_INSIGHT} Achsen genannt; die Zahl in Klammern ist der Unterschied in Punkten.</li>
        <li>
          „weniger rechts“ statt „weiter links“ heißt: Beide Gruppen sehen die Partei rechts, die Gruppe nur weniger
          stark.
        </li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/insights.ts" />, <Src path="src/lib/stats.ts" />, Tests: <Src path="tests/insights.test.ts" /> (u.a.: bei reinen
        Zufallsdaten wird nichts gefunden)
      </p>

      <h2 id="eigenbild">Eigenbild und Fremdbild</h2>
      <p>
        Auf <Link href="/eigenbild">Eigenbild</Link> wird für jede Partei verglichen, wie ihre eigenen Wählenden sie
        einordnen und wie alle anderen sie einordnen:
      </p>
      <ul>
        <li>
          <b>Eigenbild</b> = Durchschnitt der Einordnungen von Teilnehmenden, die bei der letzten Wahl genau diese
          Partei angegeben haben. <b>Fremdbild</b> = Durchschnitt aller übrigen Einordnungen, auch von Teilnehmenden
          ohne Angabe zur Wahl.
        </li>
        <li>Eine Partei erscheint, sobald mindestens {MIN_N} ihrer Wählenden sie eingeordnet haben.</li>
        <li>
          „Deutlicher Unterschied“ nach denselben Regeln wie bei den Auffälligkeiten: beide Seiten mindestens{" "}
          {INSIGHT_MIN_N} Bewertungen, Unterschied mindestens {fmt1(INSIGHT_MIN_DIFF)} Punkt, Welch-Test mit
          Bonferroni-Korrektur – hier über die Vergleiche dieser Seite (gerade{" "}
          {selfImage.tests.toLocaleString("de-DE")}).
        </li>
        <li>
          „Abstand“ ist der Abstand von Eigen- und Fremdbild auf dem Kompass: √(ΔWirtschaft² + ΔGesellschaft²).
        </li>
        <li>
          „Näher an der Mitte“: Das Eigenbild liegt näher am Nullpunkt des Kompasses als das Fremdbild. „Näher an der
          eigenen Position“: Das Eigenbild liegt näher an der durchschnittlichen Selbsteinschätzung der Wählenden als
          das Fremdbild (nur, wenn mindestens {MIN_N} Wählende sich selbst eingeordnet haben).
        </li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/selfimage.ts" />, <Src path="src/lib/stats.ts" />, Tests:{" "}
        <Src path="tests/selfimage.test.ts" />
      </p>

      <h2 id="beispieldaten">Beispieldaten in der Startphase</h2>
      <p>
        Solange es weniger als <b>{DEMO_UNTIL} echte Teilnahmen</b> gibt (gerade: {total.toLocaleString("de-DE")}),
        zeigen Ergebnisse, Gruppenvergleich und Eigenbild standardmäßig eine Vorschau mit erfundenen Daten – damit die
        ersten Besucher:innen sehen, wie die Seite später aussieht.
      </p>
      <ul>
        <li>
          Die Vorschau ist immer markiert: Hinweis oben auf der Seite und „Beispieldaten“ quer über dem Kompass (auch
          auf Screenshots sichtbar). Mit einem Klick lassen sich stattdessen die echten Daten ansehen.
        </li>
        <li>
          Die {DEMO_SIZE.toLocaleString("de-DE")} erfundenen Abgaben werden beim Serverstart im Arbeitsspeicher
          erzeugt – nach festen, frei ausgedachten Ausgangspunkten pro Partei plus Zufall. Sie sind <b>keine</b>{" "}
          Messung und keine Expertenmeinung.
        </li>
        <li>
          Sie werden <b>nie</b> in der echten Datenbank gespeichert und nie mit echten Antworten gemischt. Dein
          persönliches Ergebnis wird immer nur mit echten Antworten verglichen, Startseite, Vorschaubilder und die
          Zahlen auf dieser Seite zählen ebenfalls nur echte Teilnahmen.
        </li>
        <li>Ab {DEMO_UNTIL} echten Teilnahmen verschwindet die Vorschau automatisch.</li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/demo.ts" />
      </p>

      <h2 id="manipulation">Schutz vor Manipulation</h2>
      <ul>
        <li>
          Pro IP-Adresse sind höchstens {RATE_LIMIT} Abgaben pro Stunde möglich. Dafür wird ein Hash der IP gespeichert
          und nach {ttlMin} Minuten gelöscht.
        </li>
        <li>Ein für Menschen unsichtbares Formularfeld fängt einfache Bots ab.</li>
        <li>
          Die Zusatzrunde kann nur die eigene, gerade abgeschickte Abgabe ergänzen (per Einmal-Code, max. {ttlMin}{" "}
          Minuten) – und nur für Parteien, die man vorher eingeordnet hat.
        </li>
        <li>
          Ehrlich gesagt: Wer gezielt mit vielen IP-Adressen abstimmt, kann die Ergebnisse trotzdem verzerren. Eine
          anonyme Umfrage ohne Anmeldung lässt sich nicht vollständig absichern.
        </li>
        <li>
          Der komplette Code ist öffentlich, und jeder Push wird automatisch getestet. Die Version, die gerade läuft,
          steht unten auf jeder Seite.
        </li>
      </ul>
      <p className="text-sm text-muted">
        Code: <Src path="src/app/api/submit/route.ts" />, <Src path="src/app/api/extend/route.ts" />, Tests:{" "}
        <Src path="tests/api.test.ts" />
      </p>

      <h2 id="plausibilitaet">Plausibilitätsprüfung</h2>
      <p>
        Jede Abgabe wird beim Absenden automatisch geprüft. Auffällige Abgaben werden <b>markiert, nicht gelöscht</b>{" "}
        – sie zählen in keiner Auswertung mit (auch nicht bei der Teilnehmerzahl), bleiben aber gespeichert, damit die
        Regeln später angepasst werden können. Markiert wird, wenn mindestens eine Regel greift:
      </p>
      <ul>
        <li>
          <b>Zu schnell</b>: weniger als {MIN_BASE_MS / 1000} Sekunden plus {fmt1(MIN_PER_PARTY_MS / 1000)} Sekunden
          pro eingeordneter Partei. Die Zeit misst der Server: Beim Start der Umfrage gibt er einen signierten
          Zeitstempel aus, der beim Absenden mitgeschickt wird. Scheitert der Abruf (z.B. Funkloch), versucht die
          Seite es im Hintergrund erneut.
        </li>
        <li>
          <b>Ohne gültigen Zeitstempel</b>: Die Abgabe kam nicht über die Umfrage, sondern direkt an die
          Schnittstelle (typisch für Skripte), oder der Zeitstempel wurde verändert.
        </li>
        <li>
          <b>Nur Extremwerte</b>: mindestens {EXTREME_MIN_PARTIES} Parteien und mindestens{" "}
          {Math.round(EXTREME_SHARE * 100)} % aller Werte ganz am Rand ({signed(AXIS_MIN)} oder {signed(AXIS_MAX)}).
        </li>
        <li>
          <b>Alles auf einem Punkt</b>: mindestens {SAME_MIN_PARTIES} Parteien, alle exakt gleich eingeordnet.
        </li>
        <li>
          <b>Doppelt</b>: exakt dieselben Einordnungen (mindestens {DUPLICATE_MIN_PARTIES} Parteien) wie eine andere
          Abgabe der letzten {Math.round(DUPLICATE_WINDOW_MS / 3600_000)} Stunden. Dafür wird ein Fingerabdruck der
          Einordnungen gespeichert, keine Daten über die Person.
        </li>
      </ul>
      <div className="mb-4 rounded-xl border border-border p-4 text-sm">
        <b>Gerade jetzt</b>: {flagStats.flagged.toLocaleString("de-DE")} von{" "}
        {flagStats.total.toLocaleString("de-DE")} Abgaben herausgerechnet
        {flagStats.flagged > 0 && (
          <>
            {" "}
            (zu schnell: {flagStats.byFlag.FAST}, ohne Zeitstempel: {flagStats.byFlag.NO_TICKET}, nur Extremwerte:{" "}
            {flagStats.byFlag.EXTREME}, ein Punkt: {flagStats.byFlag.SAME}, doppelt: {flagStats.byFlag.DUPLICATE};
            Mehrfachnennung möglich)
          </>
        )}
        .
      </div>
      <p>
        Wer markiert wurde, bekommt keinen Hinweis – sonst ließen sich die Regeln leicht austesten. Ehrliche
        Teilnahmen lösen sie praktisch nie aus, und dein persönliches Ergebnis funktioniert in jedem Fall. Die Regeln
        fangen plumpe Manipulation ab; gegen viele Menschen, die sich absprechen und normal ausfüllen, helfen sie
        nicht.
      </p>
      <p className="text-sm text-muted">
        Code: <Src path="src/lib/plausibility.ts" />, <Src path="src/lib/ticket.ts" />, Tests:{" "}
        <Src path="tests/plausibility.test.ts" />
      </p>

      <h2 id="grenzen">Grenzen</h2>
      <ul>
        <li>
          <b>Nicht repräsentativ:</b> Hier macht mit, wer die Seite findet und Lust hat. Das sind vermutlich eher
          jüngere und politisch interessierte Menschen. Es wird nicht gewichtet.
        </li>
        <li>
          <b>Wahrnehmung, nicht Wahrheit:</b> Die Seite misst, wo Leute eine Partei sehen – nicht, was im Programm steht.
        </li>
        <li>
          <b>Vereinfachung:</b> Zwei bis fünf Achsen bilden Politik nur grob ab. „Links/rechts“ und
          „progressiv/konservativ“ verstehen nicht alle gleich.
        </li>
        <li>
          <b>Selbstauskunft:</b> Alle Angaben zur Person sind freiwillig und ungeprüft.
        </li>
      </ul>
      <p>
        Fehler gefunden oder eine Idee? Der Code liegt auf <a href={SITE.repo}>GitHub</a>.
      </p>
    </Prose>
  );
}
