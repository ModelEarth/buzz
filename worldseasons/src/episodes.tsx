import { React } from "./react";
import { addCreatorStyle, creatorFace, showCreator, type Creators } from "./creators";
import type { Tools } from "./tools";
import type { SharedKeys } from "./keys";

// WorldSeasons Spring's episodes: the six Project Goals worlds (Heritage Grove first), built by build-world.mjs from worlds-plugin's build-goals.mjs
// sources. Each is a page of its own in an iframe in place of the garden, under WorldSeasons' controls. In each page, before
// the episode's own scripts, run spring/bridge.js (which moves the episode's controls clear of WorldSeasons') and goals/nav.js
// (the Episodes tab, travel between them, the tour, keys and tools).

/** icon: its goal's icon, an <svg> in white. line, where it has one, is its second line in the menu, in place of its goal. The menu shows each title in full. */
export type Episode = Readonly<{ title: string; /** Its name in the episode lists (world/episodes.js), where it isn't its story's */ label?: string; line?: string; /** Its avatar's selector, put in the upper-right column (src/slots.ts). */ avatar?: string; goal: number; name: string; color: string; key: string; icon: string }>;
import type { WorldPanels } from "./home-nav";
export type Spring = Readonly<{
  /** The episodes' ids (their goal's story), in world/episodes.js's order. */
  order: readonly string[];
  episodes: Readonly<Record<string, Episode>>;
  /** The garden itself, the first episode (world/episodes.js's intro): Home Garden, its line, color and icon. */
  home?: Readonly<{ story: string; title: string; line?: string; color: string; icon: string }>;
  /** Each page's html between its scripts, the scripts, and which ring script it loads. */
  worlds: Readonly<Record<string, Readonly<{ chunks: readonly string[]; scripts: readonly string[]; ring?: string }>>>;
  rings: Readonly<Record<string, string>>;
  nav: string;
  bridge: string;
  /** The scenes' creators (build-world.mjs's CREATORS), and which is each episode's: their logos and cards. */
  creators?: Creators;
  /** Every goal in world.csv's order, for the garden's Goals tab: its number, name, folder (key), color, a shorter name to
   *  show where its own is long, its episode if it has one, and its icon (an <svg> in currentColor). */
  goals: readonly Readonly<{ num: number; goal: string; key: string; color: string; short?: string; story?: string; icon: string }>[];
  /** world-goals.css, which draws the goals' squares and the tabs */
  goalsCss: string;
  /** Where a goal without an episode opens, in a new tab */
  site: string;
  /** What the garden's shared panel fetches (src/home-nav.ts), by its path under the goals' BASE */
  homeFiles?: Readonly<Record<string, string>>;
  /** The episodes' shared navigation, bundled in by build-world.mjs for the garden (src/home-nav.ts) */
  shared?: Readonly<{ worldPanels: WorldPanels; css: string; talkCss?: string; /** The keys the episodes share (src/keys.ts) */ keys?: SharedKeys }>;
}>;
/** Which episode is open, the one before it (for the iris and card on arriving), and whether the tour goes on there. */
export type Trip = Readonly<{ world: string; from: string | null; tour: boolean }>;
/** The episode's fly-through controls (#flyThru): in view, closed with their X, or neither (loading, cinematic mode). */
export type Fly = "shown" | "closed" | "none";

const SAVED = "worldseasons-spring.episode";

/** The episode in the address, as #scene=kelp (with &tour=1 to tour them from there), or null for the garden. */
export function hashTrip(spring: Spring): Trip | null {
  try {
    const h = new URLSearchParams(location.hash.slice(1)), id = h.get("scene");
    return id && spring.worlds[id] ? { world: id, from: null, tour: h.get("tour") === "1" } : null;
  } catch {
    return null;
  }
}

/** Puts the open episode in the address (#scene=...), or takes it out in the garden, without adding to the history. */
export function setHashTrip(trip: Trip | null) {
  try {
    const h = new URLSearchParams(location.hash.slice(1));
    if (trip) h.set("scene", trip.world); else h.delete("scene");
    if (trip?.tour) h.set("tour", "1"); else h.delete("tour");
    const hash = h.toString().replace(/%2C/g, ",");
    if (hash !== location.hash.slice(1)) history.replaceState(history.state, "", hash ? `#${hash}` : location.pathname + location.search);
  } catch {
    /* an address that can't change (in Buzz, perhaps) */
  }
}

/** The episode last open, or the first. */
export function lastEpisode(spring: Spring): string {
  try {
    const w = localStorage.getItem(SAVED);
    if (w && spring.worlds[w]) return w;
  } catch {
    /* no storage */
  }
  return spring.order[0];
}

/** Where WorldSeasons' controls are, as lengths in the episode's page (px): spring/bridge.js puts them in --ws-* there. */
function measure(frame: HTMLElement): Record<string, number> | null {
  const root = frame.closest(".ws-root");
  if (!root) return null;
  const f = frame.getBoundingClientRect();
  const box = (sel: string) => {
    const el = root.querySelector<HTMLElement>(sel);
    return el && el.getClientRects().length ? el.getBoundingClientRect() : null;
  };
  // The tabs row is as wide as the stage: its buttons end where the last one does.
  const tabEls = [...root.querySelectorAll<HTMLElement>(".ws-tabs > *")].filter((el) => el.getClientRects().length);
  const tabs = tabEls.length ? tabEls.map((el) => el.getBoundingClientRect()).reduce((u, r) => new DOMRect(u.left, Math.min(u.top, r.top), Math.max(u.right, r.right) - u.left, Math.max(u.bottom, r.bottom) - Math.min(u.top, r.top))) : null;
  const agents = box(".ws-agents"), hello = box(".ws-hello"), talk = box(".ws-talk"), top = box(".ws-top"), chat = box(".ws-chat");
  const v: Record<string, number> = {};
  // Its Episodes, Hotspots and Assets icons (44px circles in 54px buttons, spring/episode.css): 8px right of the tabs row, on its
  // middle line. Where the three would reach the buttons on the right (a narrow window), a row lower, right of the agents
  // column. Its panel opens below them.
  if (tabs) {
    v["icons-left"] = tabs.right - f.left + 8 - 5; v["icons-top"] = tabs.top - f.top + tabs.height / 2 - 27;
    const pills = [...root.querySelectorAll<HTMLElement>(".ws-top > .ws-pill, .ws-top > .ws-settings-wrap")].filter((el) => el.getClientRects().length).map((el) => el.getBoundingClientRect().left);
    if (pills.length && tabs.right + 8 + 3 * 54 - 10 > Math.min(...pills) - 8) {
      v["icons-left"] = (agents ? agents.right - f.left : 16) + 8 - 5;
      v["icons-top"] = agents ? agents.top - f.top - 5 : tabs.bottom - f.top + 8 - 5;
    }
  }
  // The panel stops short of the conversation column.
  if (chat) v["right"] = chat.left - f.left - 16;
  // Its menu (in the three scenes), right of the agents column.
  v["side-left"] = agents ? agents.right - f.left + 16 : 16;
  // What's in its lower left: right of the Good Evening panel, level with its bottom.
  if (hello) { v["bl-left"] = hello.right - f.left + 12; v["bl-bottom"] = f.bottom - hello.bottom; }
  // Its ring and found card, low in the middle: at the bottom of the scene, or above what's showing there (the idea buttons,
  // which are put away at first, and the Talk to panel, where they reach within 110px of its middle: the ring's half width,
  // and a little)
  const shown = (el: Element) => el.getClientRects().length > 0 && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const mid = f.left + f.width / 2, middle = (r: DOMRect) => r.width > 0 && r.left < mid + 110 && r.right > mid - 110;
  const low = [...root.querySelectorAll(".ws-suggest button, .ws-talk")].filter(shown).map((el) => el.getBoundingClientRect()).filter(middle);
  v["dock-b"] = low.length ? f.bottom - Math.min(...low.map((r) => r.top)) + 10 : 12;
  // The fly-through: where the conversation is, just above the Talk to panel, at its right edge.
  if (talk) { v["fly-b"] = f.bottom - talk.top + 12; v["fly-r"] = f.right - talk.right; }
  // Its upper right: under the header's buttons.
  if (top) v["top-b"] = top.bottom - f.top + 8;
  for (const k in v) v[k] = Math.round(v[k]);
  return v;
}

/** The open episode, in an iframe filling the stage. */
/** onHome hears the Home row bridge.js adds to the episode's Episodes tab. onFly and onPanel hear what spring/bridge.js tells: whether the fly-through controls show, and whether its panel is open. */
export function EpisodeLayer({ spring, trip, onTrip, onHome, onFly, onPanel, flyAsk }: { spring: Spring; trip: Trip; onTrip(t: Trip): void; onHome(): void; onFly(f: Fly): void; onPanel(open: boolean): void; flyAsk: number }) {
  const frame = React.useRef<HTMLIFrameElement>(null);
  const home = React.useRef(onHome);
  home.current = onHome;
  const [src, setSrc] = React.useState<{ world: string; html: string } | null>(null);
  React.useEffect(() => {
    const urls: string[] = [];
    const url = (text: string) => { const u = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); urls.push(u); return u; };
    const tag = (u: string) => `<script src="${u}"></script>`;
    const w = spring.worlds[trip.world];
    // First in the page: where its ring script is and which episode this is (for nav.js), then the bridge and nav.js.
    const boot = (w.ring ? `window.RING_URL=${JSON.stringify(url(spring.rings[w.ring]))};` : "") + `window.GOALS_BOOT=${JSON.stringify(trip)};` + (spring.creators ? `window.WS_CREATORS=${JSON.stringify(spring.creators)};` : "") + (spring.episodes[trip.world]?.avatar ? `window.WS_AVATAR=${JSON.stringify(spring.episodes[trip.world].avatar)};` : "");
    let html = w.chunks[0] + tag(url(boot)) + tag(url(spring.bridge)) + tag(url(spring.nav));
    w.scripts.forEach((s, i) => { html += tag(url(s)) + w.chunks[i + 1]; });
    setSrc({ world: trip.world, html });
    onFly("none");
    onPanel(false);
    try { localStorage.setItem(SAVED, trip.world); } catch { /* no storage */ }
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [trip]);

  // Tells the page where WorldSeasons' controls are: when it's ready, and whenever they move.
  const sent = React.useRef("");
  const post = React.useCallback((force = false) => {
    const el = frame.current;
    const v = el && measure(el);
    if (!el || !v) return;
    const json = JSON.stringify(v);
    if (!force && json === sent.current) return;
    sent.current = json;
    el.contentWindow?.postMessage({ wsLayout: v }, "*");
  }, []);
  React.useLayoutEffect(() => {
    const el = frame.current;
    const root = el?.closest(".ws-root");
    if (!el || !root) return;
    const ro = new ResizeObserver(() => post());
    for (const sel of [".ws-root", ".ws-tabs", ".ws-agents", ".ws-hello", ".ws-talk", ".ws-suggest", ".ws-top", ".ws-chat"]) {
      const target = sel === ".ws-root" ? root : root.querySelector(sel);
      if (target) ro.observe(target);
    }
    const t = setInterval(() => post(), 1000); // moves that don't resize anything, as when the agents column changes
    return () => { ro.disconnect(); clearInterval(t); };
  }, [src]);

  React.useEffect(() => {
    const on = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const d = (e.data ?? {}) as { buzzWorld?: string; goalsFrom?: string; goalsTour?: boolean; wsFly?: Fly; wsPanel?: boolean; wsReady?: boolean; wsHome?: boolean; wsCreator?: string };
      if (d.wsReady) post(true);
      // a creator's logo, pressed in the episode: its card, here, over everything (src/creators.ts)
      const maker = d.wsCreator ? spring.creators?.creators[d.wsCreator] : undefined;
      if (maker && frame.current) { showCreator(maker, frame.current.closest<HTMLElement>(".ws-root") ?? document.body, frame.current); return; }
      if (d.wsHome || (d.buzzWorld && d.buzzWorld === spring.home?.story)) { home.current(); return; }
      if (d.wsFly) onFly(d.wsFly);
      if (typeof d.wsPanel === "boolean") onPanel(d.wsPanel);
      if (d.buzzWorld && spring.worlds[d.buzzWorld]) onTrip({ world: d.buzzWorld, from: d.goalsFrom && spring.worlds[d.goalsFrom] ? d.goalsFrom : null, tour: !!d.goalsTour });
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);

  // The button in the conversation's row asks for the fly-through controls again.
  React.useEffect(() => { if (flyAsk) frame.current?.contentWindow?.postMessage({ wsFlyShow: true }, "*"); }, [flyAsk]);

  if (!src) return null;
  return (
    <iframe
      ref={frame}
      key={src.world}
      className="ws-episode"
      srcDoc={src.html}
      title={spring.episodes[src.world]?.title ?? "Episode"}
      allow="fullscreen; autoplay; gamepad"
      onLoad={() => { post(true); frame.current?.focus(); }}
    />
  );
}

/** The garden's Episodes menu (WorldSeasons Spring), with the tabs each episode's panel has (project/goals/world/panels.js):
 *  Episodes, the seven as the Episodes tab in each episode lists them (picking one opens it in place of the garden, and "Tour
 *  all episodes" starts at the first and goes on through them); Interaction, the garden's own tools, which Claude and the
 *  crew run too; and Goals, every goal's square as js/world-goals.js draws them in the episodes. */
const TABS = { episodes: "Episodes", interaction: "Interaction", goals: "Goals" } as const;
type Tab = keyof typeof TABS;
const TAB_SAVED = "worldseasons-spring.episodes-tab";

export function EpisodesMenu({ spring, tools, at, onPick, onHome, onClose }: { spring: Spring; tools: Tools; at: { left: number; top: number }; onPick(t: Trip): void; onHome(): void; onClose(): void }) {
  const box = React.useRef<HTMLDivElement>(null);
  const [tab, setTabState] = React.useState<Tab>(() => {
    try { const t = sessionStorage.getItem(TAB_SAVED); if (t && t in TABS) return t as Tab; } catch { /* no storage */ }
    return "episodes";
  });
  const setTab = (t: Tab) => { setTabState(t); try { sessionStorage.setItem(TAB_SAVED, t); } catch { /* no storage */ } };
  React.useEffect(() => {
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !(e.target as Element).closest?.(".ws-episodes-btn")) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    box.current?.querySelector<HTMLElement>("[role=tab][aria-selected=true]")?.focus();
    if (box.current) addCreatorStyle(box.current);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, []);
  // The tabs as a tablist: the arrow keys, Home and End move between them
  const keys = (e: React.KeyboardEvent) => {
    const ids = Object.keys(TABS) as Tab[], i = ids.indexOf(tab);
    const to = e.key === "ArrowRight" ? ids[(i + 1) % ids.length] : e.key === "ArrowLeft" ? ids[(i + ids.length - 1) % ids.length] : e.key === "Home" ? ids[0] : e.key === "End" ? ids[ids.length - 1] : null;
    if (!to) return;
    e.preventDefault();
    setTab(to);
    box.current?.querySelector<HTMLElement>(`#ws-tab-${to}`)?.focus();
  };
  return (
    <div ref={box} id="ws-episodes" className="ws-episodes" data-tab={tab} role="dialog" aria-labelledby="ws-episodes-title" style={{ left: at.left, top: at.top }}>
      <header className="ws-episodes-head">
        <h2 id="ws-episodes-title" className="ws-sr">Episodes, interaction and goals</h2>
        <div className="goals-tabs">
          <div className="goals-tabs-list" role="tablist" aria-label="Episodes, interaction and goals" onKeyDown={keys}>
            {(Object.entries(TABS) as [Tab, string][]).map(([id, label]) => (
              <button key={id} type="button" role="tab" id={`ws-tab-${id}`} data-tab={id} aria-controls="ws-episodes-side" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} onClick={() => setTab(id)}>{label}</button>
            ))}
          </div>
        </div>
        <button type="button" className="ws-episodes-x" title="Close" aria-label="Close" onClick={onClose}>
          <svg viewBox="0 0 12 12" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M1.5 1.5l9 9M10.5 1.5l-9 9" /></svg>
        </button>
      </header>
      <div id="ws-episodes-side" className="ws-episodes-side" role="tabpanel" aria-labelledby={`ws-tab-${tab}`}>
        {tab === "episodes" && <EpisodeList spring={spring} onPick={onPick} onHome={onHome} />}
        {tab === "interaction" && <Commands tools={tools} />}
        {tab === "goals" && <Goals spring={spring} onPick={onPick} />}
      </div>
    </div>
  );
}

/** An episode's name in the lists, as world/panels.js shows it everywhere: its label, or its story's name. */
const epLabel = (id: string, e: Episode) => e.label ?? id.charAt(0).toUpperCase() + id.slice(1);

function EpisodeList({ spring, onPick, onHome }: { spring: Spring; onPick(t: Trip): void; onHome(): void }) {
  return (
    <>
      <p className="ws-episodes-hint">Each episode is a world for one of the goals. Pick one to go there.</p>
      <ol>
        {/* Home first: the garden, where this menu is (so it just closes the menu) */}
        <li>
          <button type="button" className="ws-episode-pick" aria-current="true" onClick={onHome}>
            <span className="ws-episode-num">1</span>
            {spring.home
              ? <span className="ws-episode-icon" style={{ background: spring.home.color }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: spring.home.icon }} />
              : <span className="ws-episode-icon ws-episode-home" aria-hidden="true">🏡</span>}
            <span><b>{spring.home?.title ?? "Home Garden"}</b><small>{spring.home?.line ?? "Visit your virtual garden"}</small></span>
            <em className="ws-episode-here">You're here</em>
          </button>
        </li>
        {spring.order.map((id, i) => {
          const e = spring.episodes[id], maker = spring.creators?.creators[spring.creators.by[id]];
          return (
            <li key={id}>
              <button type="button" className="ws-episode-pick" onClick={() => onPick({ world: id, from: null, tour: false })}>
                <span className="ws-episode-num">{i + 2}</span>
                <span className="ws-episode-icon" style={{ background: e.color }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: e.icon }} />
                <span><b>{epLabel(id, e)}</b><small>{e.line ?? `Goal ${e.goal} · ${e.name}`}</small></span>
              </button>
              {maker && (
                <button type="button" className="wsc-logo-btn wsc-small" title={`${maker.name}: who made this scene`} aria-label={`${maker.name}: who made this scene`}
                  onClick={(ev) => showCreator(maker, ev.currentTarget.closest<HTMLElement>(".ws-root") ?? document.body, ev.currentTarget)}
                  dangerouslySetInnerHTML={{ __html: creatorFace(maker) }} />
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="ws-chip ws-episodes-tour" onClick={() => onPick({ world: spring.order[0], from: null, tour: true })}>▶ Tour all episodes</button>
    </>
  );
}

// ---- Interaction: the garden's tools, each with controls from its inputSchema, as panels.js shows an episode's
type Prop = { type?: string; enum?: readonly unknown[]; minimum?: number; maximum?: number; default?: number };
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const nice = (v: unknown) => cap(String(v).replace(/[-_]/g, " "));

function Commands({ tools }: { tools: Tools }) {
  return (
    <>
      <p className="ws-episodes-hint">Claude and the crew can run these too: ask by voice, or type it to the crew.</p>
      {tools.defs.map((t) => <Command key={t.name} tools={tools} def={t} />)}
    </>
  );
}

function Command({ tools, def }: { tools: Tools; def: Tools["defs"][number] }) {
  const [out, setOut] = React.useState<{ text: string; bad: boolean } | null>(null);
  const run = async (input: Record<string, unknown>) => {
    try { setOut({ text: await tools.run(def.name, input, "me"), bad: false }); } catch (e) { setOut({ text: e instanceof Error ? e.message : String(e), bad: true }); }
  };
  const schema = def.inputSchema as { properties?: Record<string, Prop>; required?: readonly string[] };
  return (
    <article className="ws-command">
      <h3><span aria-hidden="true">{def.icon}</span> {def.title} <code>{def.name}</code></h3>
      <div className="ws-command-run"><Controls schema={schema} run={run} /></div>
      {out && <p className={out.bad ? "ws-command-out bad" : "ws-command-out"} role="status">{out.text}</p>}
      <details><summary>About</summary><p>{def.description}</p></details>
    </article>
  );
}

/** One choice, a switch or a number runs as it's changed; anything else is fields and Run. */
function Controls({ schema, run }: { schema: { properties?: Record<string, Prop>; required?: readonly string[] }; run(input: Record<string, unknown>): void }) {
  const props = Object.entries(schema.properties ?? {}), need = schema.required ?? [];
  const [vals, setVals] = React.useState<Record<string, string>>({});
  const [range, setRange] = React.useState<string>(() => {
    const p = props[0]?.[1];
    return p && p.type === "number" && p.minimum != null && p.maximum != null ? String(p.default ?? (p.minimum + p.maximum) / 2) : "";
  });
  if (props.length === 1) {
    const [k, p] = props[0];
    if (p.enum && p.enum.length <= 12) return <>{p.enum.map((x) => <button key={String(x)} type="button" onClick={() => run({ [k]: x })}>{nice(x)}</button>)}</>;
    if (p.type === "boolean") return <><button type="button" onClick={() => run({ [k]: true })}>On</button><button type="button" onClick={() => run({ [k]: false })}>Off</button></>;
    if (p.type === "number" && p.minimum != null && p.maximum != null) {
      return (
        <>
          <input type="range" aria-label={k} min={p.minimum} max={p.maximum} step={p.maximum - p.minimum > 20 ? 1 : 0.1} value={range} onChange={(e) => { setRange(e.target.value); run({ [k]: Number(e.target.value) }); }} />
          <output>{range}</output>
        </>
      );
    }
  }
  // a required choice starts at its first
  const first = (k: string, p: Prop) => { const c = p.enum ?? (p.type === "boolean" ? ["On", "Off"] : null); return c && need.includes(k) ? String(c[0]) : ""; };
  const go = () => {
    const input: Record<string, unknown> = {};
    for (const [k, p] of props) { const v = vals[k] ?? first(k, p); if (v !== "") input[k] = p.type === "number" ? Number(v) : p.type === "boolean" ? v === "On" : v; }
    run(input);
  };
  return (
    <>
      {props.map(([k, p]) => {
        const choices = p.enum ?? (p.type === "boolean" ? ["On", "Off"] : null);
        const set = (v: string) => setVals((o) => ({ ...o, [k]: v }));
        return (
          <label key={k}>
            {nice(k)}{" "}
            {choices ? (
              <select value={vals[k] ?? first(k, p)} onChange={(e) => set(e.target.value)}>
                {!need.includes(k) && <option value="" />}
                {choices.map((x) => <option key={String(x)} value={String(x)}>{String(x)}</option>)}
              </select>
            ) : (
              <input type={p.type === "number" ? "number" : "text"} min={p.minimum} max={p.maximum} step={p.type === "number" ? "any" : undefined} value={vals[k] ?? ""} onChange={(e) => set(e.target.value)} />
            )}
          </label>
        );
      })}
      <button type="button" onClick={go}>Run</button>
    </>
  );
}

// ---- Goals: world-goals.js's squares, in its markup so world-goals.css (in the page with spring) draws them, and kept
// under its names in this browser, so the style, the numbers and the checked goals are the episodes' too
const STYLES = { bladerunner: "Blade Runner", primaries: "Primaries", utopia: "Utopia", wilderness: "Wilderness", blueprint: "Blueprint", goldenhour: "Golden Hour", letterpress: "Letterpress" } as const;
const STYLE_KEY = "goals.world_style", NUMBERS_KEY = "goals.world_numbers", CHECKED_KEY = "goals.world_checked";
type Display = "" | "grid" | "row";
const DISPLAY: Record<Display, { label: string; title: string; next: Display }> = {
  "": { label: "All Goals", title: "Show all the goals", next: "grid" },
  grid: { label: "Grid", title: "Show all the goals in a row", next: "row" },
  row: { label: "Row", title: "Show only the goals you've checked", next: "" },
};
function stored<T>(key: string, fallback: T): T {
  try { const v = JSON.parse(localStorage.getItem(key) || "null"); return v ?? fallback; } catch { return fallback; }
}
function store(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
  document.dispatchEvent(new CustomEvent("goals-world:changed"));
}
const checkedGoals = (): string[] => { const list = stored<unknown>(CHECKED_KEY, []); return Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : []; };

function Goals({ spring, onPick }: { spring: Spring; onPick(t: Trip): void }) {
  const [display, setDisplay] = React.useState<Display>("grid"); // as an episode's Goals tab starts
  const [, redraw] = React.useState(0);
  React.useEffect(() => {
    const again = () => redraw((n) => n + 1);
    const other = (e: StorageEvent) => { if (e.key === null || [STYLE_KEY, NUMBERS_KEY, CHECKED_KEY].includes(e.key)) again(); };
    document.addEventListener("goals-world:changed", again);
    window.addEventListener("storage", other); // in an episode, or another tab of this browser
    return () => { document.removeEventListener("goals-world:changed", again); window.removeEventListener("storage", other); };
  }, []);
  const checked = checkedGoals(), drawn = stored<string>(STYLE_KEY, ""), num = !!stored(NUMBERS_KEY, false);
  const look = Object.hasOwn(STYLES, drawn) ? drawn : Object.keys(STYLES)[0];
  const shown = spring.goals.filter((g) => display || checked.includes(g.key));
  // "Visualize": the episode of the first checked goal with one, or else the first episode
  const visual = spring.goals.find((g) => g.story && checked.includes(g.key))?.story ?? spring.order[0];
  const open = (g: Spring["goals"][number]) => {
    if (g.story) onPick({ world: g.story, from: null, tour: false });
    else window.open(`${spring.site}/project/goals/world/${g.key}/`, "_blank", "noopener");
  };
  const check = (key: string, on: boolean) => { const others = checked.filter((n) => n !== key); store(CHECKED_KEY, on ? [...others, key] : others); };
  const cls = ["goals-world", display === "grid" && "goals-world-rows", !display && "goals-world-picked", num && "goals-world-numbers"].filter(Boolean).join(" ");
  return (
    <section className={cls} data-style={look} aria-label="World goals">
      <div className="goals-world-head">
        <label className="goals-world-style">
          <span className="goals-sr">Style</span>
          <select value={checked.length ? look : ""} onChange={(e) => { store(STYLE_KEY, e.target.value); if (!checked.length && !display) setDisplay("grid"); }}>
            <option value="" hidden>Choose your goals...</option>
            {Object.entries(STYLES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <button type="button" className="goals-view" aria-pressed={!!display} title={DISPLAY[display].title} onClick={() => setDisplay(DISPLAY[display].next)}>{DISPLAY[display].label}</button>
        <button type="button" className="goals-view" aria-pressed={num} onClick={() => store(NUMBERS_KEY, !num)}>Numbers</button>
        {checked.length > 0 && <a className="goals-view goals-world-go" href="#" onClick={(e) => { e.preventDefault(); onPick({ world: visual, from: null, tour: false }); }}>Visualize</a>}
      </div>
      {shown.length > 0 && (
        <div className="goals-world-tiles">
          {shown.map((g) => (
            <div key={g.key} className={g.story ? "goals-world-tile gn-tile" : "goals-world-tile"} data-story={g.story} style={{ "--goal-color": g.color } as React.CSSProperties}>
              <a className="goals-world-link" href={`${spring.site}/project/goals/world/${g.key}/`} target={g.story ? undefined : "_blank"} rel="noopener" title={g.story ? `Fly to ${spring.episodes[g.story]?.title ?? g.goal}` : g.goal} onClick={(e) => { e.preventDefault(); open(g); }}>
                <div className="goals-world-art" role="img" aria-label={g.goal} dangerouslySetInnerHTML={{ __html: g.icon }} />
                <span className="goals-world-name"><span className="goals-world-num">{g.num}. </span>{g.short ?? g.goal}</span>
              </a>
              <label className="goals-world-style goals-world-check" title={g.goal}>
                <span className="goals-sr">{g.goal}</span>
                <input type="checkbox" data-goal={g.key} checked={checked.includes(g.key)} onChange={(e) => check(g.key, e.target.checked)} />
              </label>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
