import { React } from "./react";
import { addCreatorStyle, showCreator, type Creators } from "./creators";

// WorldSeasons Spring's episodes: the six Project Goals worlds (Heritage Grove first), built by build-world.mjs from worlds-plugin's build-goals.mjs
// sources. Each is a page of its own in an iframe in place of the garden, under WorldSeasons' controls. In each page, before
// the episode's own scripts, run spring/bridge.js (which moves the episode's controls clear of WorldSeasons') and goals/nav.js
// (the Episodes tab, travel between them, the tour, keys and tools).

/** icon: its goal's icon, an <svg> in white. line, where it has one, is its second line in the menu, in place of its goal. The menu shows each title in full. */
export type Episode = Readonly<{ title: string; line?: string; /** Its avatar's selector, put in the upper-right column (src/slots.ts). */ avatar?: string; goal: number; name: string; color: string; key: string; icon: string }>;
export type Spring = Readonly<{
  /** The episodes' ids (their goal's story), in world/episodes.js's order. */
  order: readonly string[];
  episodes: Readonly<Record<string, Episode>>;
  /** Each page's html between its scripts, the scripts, and which ring script it loads. */
  worlds: Readonly<Record<string, Readonly<{ chunks: readonly string[]; scripts: readonly string[]; ring?: string }>>>;
  rings: Readonly<Record<string, string>>;
  nav: string;
  bridge: string;
  /** The scenes' creators (build-world.mjs's CREATORS), and which is each episode's: their logos and cards. */
  creators?: Creators;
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
  // Its Episodes, Hotspots and Assets icons: just right of the tabs row, centered on it. Its panel opens below them.
  if (tabs) { v["icons-left"] = tabs.right - f.left + 10; v["icons-top"] = tabs.top - f.top + (tabs.height - 40) / 2; }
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
      if (d.wsHome) { home.current(); return; }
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

/** The garden's Episodes menu (WorldSeasons Spring): the six, as the Episodes tab in each episode lists them. Picking one
 *  opens it in place of the garden; "Tour all episodes" starts at the first and goes on through them. */
export function EpisodesMenu({ spring, at, onPick, onHome, onClose }: { spring: Spring; at: { left: number; top: number }; onPick(t: Trip): void; onHome(): void; onClose(): void }) {
  const box = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !(e.target as Element).closest?.(".ws-episodes-btn")) onClose(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    box.current?.querySelector<HTMLElement>("button")?.focus();
    if (box.current) addCreatorStyle(box.current);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, []);
  return (
    <div ref={box} id="ws-episodes" className="ws-episodes" role="dialog" aria-label="Episodes" style={{ left: at.left, top: at.top }}>
      <h2>Episodes</h2>
      <p>Each episode is a world for one of the goals. Pick one to go there.</p>
      <ol>
        {/* Home first: the garden, where this menu is (so it just closes the menu) */}
        <li>
          <button type="button" className="ws-episode-pick" aria-current="true" onClick={onHome}>
            <span className="ws-episode-num" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5" /></svg>
            </span>
            <span className="ws-episode-icon ws-episode-home" aria-hidden="true">🏡</span>
            <span><b>Home</b><small>Visit your virtual garden</small></span>
            <em className="ws-episode-here">You're here</em>
          </button>
        </li>
        {spring.order.map((id, i) => {
          const e = spring.episodes[id], maker = spring.creators?.creators[spring.creators.by[id]];
          return (
            <li key={id}>
              <button type="button" className="ws-episode-pick" onClick={() => onPick({ world: id, from: null, tour: false })}>
                <span className="ws-episode-num">{i + 1}</span>
                <span className="ws-episode-icon" style={{ background: e.color }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: e.icon }} />
                <span><b>{e.title}</b><small>{e.line ?? `Goal ${e.goal} · ${e.name}`}</small></span>
              </button>
              {maker && (
                <button type="button" className="wsc-logo-btn wsc-small" title={`${maker.name}: who made this scene`} aria-label={`${maker.name}: who made this scene`}
                  onClick={(ev) => showCreator(maker, box.current?.closest<HTMLElement>(".ws-root") ?? document.body, ev.currentTarget)}>
                  <img src={maker.logo} alt="" />
                </button>
              )}
            </li>
          );
        })}
      </ol>
      <button type="button" className="ws-chip ws-episodes-tour" onClick={() => onPick({ world: spring.order[0], from: null, tour: true })}>▶ Tour all episodes</button>
    </div>
  );
}
