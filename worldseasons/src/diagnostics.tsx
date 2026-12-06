import { React } from "./react";
import { bridgeOnline } from "./brain";
import type { CardProps } from "./deps";
import { clock, describeError, diag, type DiagEntry } from "./diag";
import { canSpeak, recognitionInfo, talkPath, testMicrophone, testRecognition, testSpeaking } from "./voice";

type Tone = "good" | "warn" | "bad";
type Row = Readonly<{ label: string; value: string; tone?: Tone }>;

/** What this page can do for talking and listening, checked fresh each time. */
async function runChecks(d: CardProps["d"]): Promise<Row[]> {
  const rows: Row[] = [];
  const add = (label: string, value: string, tone?: Tone) => rows.push({ label, value, tone });

  add("Version", `WorldSeasons ${__WS_VERSION__}`);
  add("Page", `${location.protocol}//${location.host}${isSecureContext ? " (secure)" : " (not secure: no microphone)"}`, isSecureContext ? undefined : "bad");
  add("Browser", navigator.userAgent);

  const bridge = d.net ? await bridgeOnline(d.net).catch(() => false) : false;
  add("Claude bridge", bridge ? "Answering (localhost:3703)" : "Not reachable from here", bridge ? "good" : "warn");

  const rec = recognitionInfo();
  add("Speech recognition", rec.name ? (rec.refused ? `${rec.name}, but this app refused it` : `${rec.name} available`) : "None in this app", rec.name && !rec.refused ? "good" : "warn");
  const path = talkPath(bridge);
  add("Talk button uses", path === "recognition" ? "Speech recognition" : path === "record" ? "Recording, sent to the bridge's speech to text" : "The system's Dictation into the message box", path === "dictation" ? "warn" : "good");

  // Is the talk button there, enabled, and the thing a tap at its center lands on?
  const mic = [...document.querySelectorAll<HTMLButtonElement>(".ws-mic, .ws-talk-mic")].find((b) => b.getClientRects().length > 0) ?? null;
  if (!mic) add("Talk button", "Not on the page", "bad");
  else {
    const r = mic.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const covered = top && !mic.contains(top);
    const name = (el: Element) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ""}${typeof el.className === "string" && el.className ? `.${el.className.trim().split(/\s+/).join(".")}` : ""}`;
    add("Talk button", mic.disabled ? "Disabled" : covered ? `Covered by ${name(top)}` : r.width ? "Enabled, and taps reach it" : "Not visible", mic.disabled || covered || !r.width ? "bad" : "good");
  }

  const gum = typeof navigator.mediaDevices?.getUserMedia === "function";
  add("Microphone API", gum ? "getUserMedia available" : "Missing", gum ? "good" : "bad");
  try {
    const p = await navigator.permissions.query({ name: "microphone" as PermissionName });
    add("Microphone permission", p.state, p.state === "granted" ? "good" : p.state === "denied" ? "bad" : "warn");
  } catch {
    add("Microphone permission", "This app can't say until it's asked");
  }
  try {
    const inputs = (await navigator.mediaDevices.enumerateDevices()).filter((x) => x.kind === "audioinput");
    add("Microphones", inputs.length ? `${inputs.length} found${inputs[0].label ? `: ${inputs.map((x) => x.label).join(", ")}` : ""}` : "None found", inputs.length ? "good" : "bad");
  } catch (e) {
    add("Microphones", `Couldn't list: ${describeError(e)}`, "warn");
  }

  add("Spoken replies", canSpeak() ? `${speechSynthesis.getVoices().length} voices${d.store.get().settings.speak ? "" : " (turned off in the kiosk)"}` : "No speech output here", canSpeak() ? "good" : "warn");
  const live = d.store.live();
  add("Buzz agents", live.buzzTools ? `Tools added; ${live.buzzAgents.length} agents listed` : "Not on this device", live.buzzTools ? "good" : undefined);
  add("Screen", `${innerWidth}×${innerHeight} at ${devicePixelRatio}×; 3D world ${d.scene.current ? "running" : "off"}`);
  return rows;
}

function report(rows: readonly Row[], results: Record<string, string>, entries: readonly DiagEntry[]) {
  return [
    `WorldSeasons diagnostics, ${new Date().toString()}`,
    "",
    ...rows.map((r) => `${r.label}: ${r.value}`),
    "",
    ...Object.entries(results).map(([k, v]) => `Test ${k}: ${v}`),
    "",
    ...entries.map((e) => `${clock(e.at)} [${e.area}] ${e.level === "info" ? "" : `${e.level.toUpperCase()} `}${e.text}`),
  ].join("\n");
}

const TESTS = [
  { id: "microphone", label: "🎤 Microphone" },
  { id: "recognition", label: "🗣️ Speech recognition" },
  { id: "speaking", label: "🔊 Speaking" },
] as const;

export function DiagnosticsCard({ d }: CardProps) {
  const entries = React.useSyncExternalStore(diag.subscribe, diag.entries);
  const [rows, setRows] = React.useState<Row[]>([]);
  const [checking, setChecking] = React.useState(false);
  const [running, setRunning] = React.useState<string | null>(null);
  const [results, setResults] = React.useState<Record<string, string>>({});
  const [level, setLevel] = React.useState(0);
  const [copied, setCopied] = React.useState("");
  const area = React.useRef<HTMLTextAreaElement>(null);

  const check = async () => {
    setChecking(true);
    const r = await runChecks(d);
    setRows(r);
    setChecking(false);
    diag.log("checks", `ran ${r.length} checks; ${r.filter((x) => x.tone === "bad").length} problems, ${r.filter((x) => x.tone === "warn").length} warnings`);
  };
  React.useEffect(() => { void check(); }, []);

  const run = async (id: (typeof TESTS)[number]["id"]) => {
    setRunning(id);
    const result = id === "microphone" ? await testMicrophone(setLevel) : id === "recognition" ? await testRecognition() : await testSpeaking();
    setResults((r) => ({ ...r, [id]: result }));
    setRunning(null);
    void check();
  };

  const text = report(rows, results, entries);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied("Copied");
    } catch (e) {
      diag.log("checks", `copy failed (${describeError(e)}); select the report text instead`, "warn");
      area.current?.focus();
      area.current?.select();
      setCopied("Selected: press ⌘C");
    }
    setTimeout(() => setCopied(""), 3000);
  };

  return (
    <>
      <p className="ws-muted" style={{ marginTop: 0 }}>Created by Loren Heyns at <a href="https://DreamStudio.com" target="_blank" rel="noopener noreferrer">DreamStudio</a> for Buzz App by Block.</p>
      <dl className="ws-diag-grid">
        {rows.map((r) => (
          <React.Fragment key={r.label}>
            <dt>{r.label}</dt>
            <dd data-tone={r.tone}>{r.tone === "bad" ? "✕ " : r.tone === "warn" ? "! " : r.tone === "good" ? "✓ " : ""}{r.value}</dd>
          </React.Fragment>
        ))}
      </dl>
      <button type="button" className="ws-chip" onClick={() => void check()} disabled={checking}>{checking ? "Checking…" : "🔁 Check again"}</button>

      <div className="ws-sub">Tests</div>
      <p className="ws-muted" style={{ marginTop: 0 }}>Each one tries a single part on its own. Speak when a test is listening.</p>
      <div className="ws-diag-tests">
        {TESTS.map((t) => (
          <button key={t.id} type="button" className="ws-chip" aria-pressed={running === t.id} disabled={!!running} onClick={() => void run(t.id)}>
            {running === t.id ? "Running…" : t.label}
          </button>
        ))}
      </div>
      {running === "microphone" && <div className="ws-diag-level" aria-label="Microphone level"><i style={{ width: `${Math.round(level * 100)}%` }} /></div>}
      {Object.keys(results).length > 0 && (
        <dl className="ws-diag-grid">
          {Object.entries(results).map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}
        </dl>
      )}

      <div className="ws-sub" style={{ display: "flex", alignItems: "center", gap: 8 }}>
        Log <span className="ws-muted">({entries.length}, newest first)</span>
        <span style={{ flex: 1 }} />
        <button type="button" className="ws-chip" onClick={() => void copy()}>{copied || "📋 Copy report"}</button>
        <button type="button" className="ws-chip" onClick={() => diag.clear()}>Clear</button>
      </div>
      <div className="ws-diag-log" role="log" aria-live="polite">
        {entries.length === 0 && <div className="ws-muted">Nothing yet. Tap the talk button, then look here.</div>}
        {[...entries].reverse().map((e) => (
          <div key={e.id} data-level={e.level}><span>{clock(e.at)}</span> <b>{e.area}</b> {e.text}</div>
        ))}
      </div>
      <details className="ws-diag-details">
        <summary>Report as text</summary>
        <textarea ref={area} className="ws-input ws-diag-report" readOnly value={text} />
      </details>
    </>
  );
}
