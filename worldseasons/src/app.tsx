import { React } from "./react";
import { ask, bridgeOnline } from "./brain";
import { CARDS, Card, MicIcon, SHORTCUTS, ShopPhoto } from "./cards";
import { CREW, GOALS, MODULES, agentById, moduleById, worldKind, type ModuleId, type WorldKind } from "./catalog";
import type { Deps } from "./deps";
import { SEASONS, THEMES, greeting, type Season } from "./seasons";
import { CONTRAST, uid, type ChatMsg, type Live, type State } from "./store";
import { diag } from "./diag";
import { canListen, canTranscribe, chime, createSpeaker, listen, talkPath } from "./voice";
import { WorldScene } from "./world";
import { PosDesk, moduleName, personaOf } from "./pos";
import { goRoom, mountHomeNav } from "./home-nav";
import { mountTalkCircle, talkAgent, talkOpen, talkReply, talkState, type TalkFace } from "./talk-circle";
import { EpisodeLayer, EpisodesMenu, hashTrip, lastEpisode, setHashTrip, type Fly, type Trip } from "./episodes";

const DRIFT: Record<Season, string[]> = {
  spring: ["🌸", "🌷", "🦋", "🌼", "🌸"],
  summer: ["✨", "🌻", "🫧", "✨", "🐝"],
  fall: ["🍁", "🍂", "🍃", "🍁", "🌰"],
  winter: ["❄️", "❅", "❆", "❄️", "✦"],
};

function useStore(d: Deps) {
  const s = React.useSyncExternalStore(d.store.subscribe, d.store.get, d.store.get);
  const live = React.useSyncExternalStore(d.store.subscribe, d.store.live, d.store.live);
  return { s, live };
}

// A component, not a constant: React is only there once apply(ctx) has run.
const Tick = () => <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10.5 8.2 14.5 16 6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function Check(props: { checked: boolean; onChange(): void; onOpen?(): void; icon: string; title: string; detail?: string; kbd?: string }) {
  if (props.onOpen) {
    // The box turns it on or off; the rest of the row opens it.
    return (
      <li>
        <div className="ws-check">
          {/* A button, not a label around a hidden input: a label's click reached the input but React's change was lost */}
          <button type="button" role="checkbox" aria-checked={props.checked} className="ws-check-box" aria-label={`${props.title} on`} onClick={props.onChange}>
            <span className="ws-box"><Tick /></span>
          </button>
          <button type="button" className="ws-check-open" onClick={props.onOpen} aria-label={`Open ${props.title}`}>
            <span className="ws-check-icon" aria-hidden="true">{props.icon}</span>
            <span className="ws-check-text"><b>{props.title}</b>{props.detail && <small>{props.detail}</small>}</span>
            {props.kbd ? <span className="ws-kbd" aria-hidden="true">{props.kbd}</span> : <span />}
          </button>
        </div>
      </li>
    );
  }
  return (
    <li>
      <button type="button" role="checkbox" aria-checked={props.checked} className="ws-check" onClick={props.onChange}>
        <span className="ws-box"><Tick /></span>
        <span className="ws-check-icon" aria-hidden="true">{props.icon}</span>
        <span className="ws-check-text"><b>{props.title}</b>{props.detail && <small>{props.detail}</small>}</span>
        {props.kbd ? <span className="ws-kbd" aria-hidden="true">{props.kbd}</span> : <span />}
      </button>
    </li>
  );
}

const systemDark = () => !!globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches;
const isDark = (mode: State["settings"]["mode"]) => mode === "dark" || (mode === "auto" && systemDark());

/** Whether dark mode is on: Night or Day when the person picked one, else the system's appearance, followed live. */
function useDark(mode: State["settings"]["mode"]) {
  const [system, setSystem] = React.useState(systemDark);
  React.useEffect(() => {
    const q = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
    if (!q) return;
    const on = () => setSystem(q.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return mode === "dark" || (mode === "auto" && system);
}

/** Lets a floating panel be dragged from any spot that isn't a button or link; it stays inside the screen. */
function useDrag() {
  const [pos, setPos] = React.useState<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as Element).closest("button, a, input, textarea, select, label")) return;
    const el = e.currentTarget;
    const box = el.offsetParent as HTMLElement | null;
    if (!box) return;
    const r = el.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    const dx = e.clientX - r.left;
    const dy = e.clientY - r.top;
    el.setPointerCapture(e.pointerId);
    el.dataset.dragging = "true";
    const move = (ev: PointerEvent) => setPos({
      x: Math.round(Math.min(Math.max(ev.clientX - dx - b.left, 0), b.width - r.width)),
      y: Math.round(Math.min(Math.max(ev.clientY - dy - b.top, 0), b.height - r.height)),
    });
    const up = () => {
      delete el.dataset.dragging;
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    e.preventDefault();
  };
  const style: React.CSSProperties | undefined = pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto", margin: 0 } : undefined;
  return { style, onPointerDown, reset: () => setPos(null) };
}

function WorldLayer({ d, s, live, dark, panelPing, onTrip }: { d: Deps; s: State; live: Live; dark: boolean; panelPing: number; onTrip?(t: Trip): void }) {
  const tripTo = React.useRef(onTrip);
  tripTo.current = onTrip;
  const host = React.useRef<HTMLDivElement>(null);
  const scene = React.useRef<WorldScene | null>(null);
  const [sel, setSel] = React.useState<{ id: string; kind: WorldKind } | null>(null);
  const [info, setInfo] = React.useState<{ id: string; kind: WorldKind } | null>(null);
  const about = info ? worldKind(info.kind)?.about : undefined;
  // The info card closes when the My Desktop panel opens, changes tab or is used.
  React.useEffect(() => { if (panelPing) setInfo(null); }, [panelPing]);
  const [shot, setShot] = React.useState<string | null>(null);
  React.useEffect(() => { setShot(info && about ? about.picture ?? scene.current?.closeUp(info.id) ?? null : null); }, [info?.id]);
  React.useEffect(() => {
    if (!info) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setInfo(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [info]);
  React.useEffect(() => { if (info && !s.world.some((o) => o.id === info.id)) setInfo(null); }, [s.world]);
  React.useEffect(() => {
    if (!sel) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") scene.current?.select(null); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [sel]);
  React.useEffect(() => {
    let sc: WorldScene;
    try {
      sc = new WorldScene(host.current!, (x, z, more) => {
        const k = d.store.live().placing;
        if (!k) return;
        d.tools.addObject(k, "me", { x, z });
        // One at a time: placing stops after each, unless Cmd (or Ctrl) was held to place more of the same.
        if (!more) d.store.setLive(() => ({ placing: null }));
        d.store.link("you", "world", `${worldKind(k)?.icon ?? ""} Placed`);
      });
    } catch {
      d.store.toast("🧊", "This screen can't show the 3D world, so the garden stays in 2D.", "warn");
      return;
    }
    scene.current = sc;
    sc.onSelect = (x) => { setSel(x); if (x) setInfo(null); };
    sc.onInfo = setInfo;
    sc.onStopPlacing = () => d.store.setLive(() => ({ placing: null }));
    sc.onMove = (id, patch) => d.store.update((st) => ({ world: st.world.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
    // The keys the episodes share (WorldSeasons Spring): the arrows, W A S D, Z, Q and E, Shift, and T for a fly-through.
    const keys = d.spring?.shared?.keys;
    if (keys) sc.useKeys(keys);
    d.scene.current = {
      snapshot: () => sc.snapshot(), focus: (x, z) => sc.focus(x, z), room: (k) => goRoom(sc, k)?.name ?? null,
      ...(keys ? { guide: () => { if (sc.guiding) sc.stopGuide(); else sc.startGuide(); return sc.guiding; } } : {}),
    };
    sc.setSeason(THEMES[d.store.get().season], true, dark);
    sc.sync(d.store.get().world);
    sc.tour = d.store.get().settings.tour;
    sc.setContrast(d.store.get().settings.contrast ?? CONTRAST);
    // The episodes' own icons and panel, with the garden's hotspots and floorplan (WorldSeasons Spring).
    const stageEl = host.current!.closest<HTMLElement>("#fullscreen");
    let unmountNav = () => {};
    if (d.spring?.shared && stageEl) {
      try { unmountNav = mountHomeNav(stageEl, sc, d.spring, d.tools, (t) => tripTo.current?.(t)); } catch (e) { console.warn("WorldSeasons: the shared navigation couldn't start", e); }
    }
    return () => {
      unmountNav();
      sc.dispose();
      scene.current = null;
      d.scene.current = null;
      d.store.setLive(() => ({ placing: null }));
    };
  }, []);
  React.useEffect(() => { scene.current?.setSeason(THEMES[s.season], false, dark); }, [s.season, dark]);
  React.useEffect(() => { scene.current?.sync(s.world); }, [s.world]);
  React.useEffect(() => { scene.current?.setPlacing(live.placing); }, [live.placing]);
  React.useEffect(() => { if (scene.current) scene.current.tour = s.settings.tour; }, [s.settings.tour]);
  React.useEffect(() => { scene.current?.setContrast(s.settings.contrast ?? CONTRAST); }, [s.settings.contrast]);
  const k = sel ? worldKind(sel.kind) : undefined;
  const turn = (step: number) => scene.current?.rotateSelected(step);
  // Delete takes two taps: the first asks "Delete it?" for a few seconds, the second removes the thing from the garden.
  const [sure, setSure] = React.useState(false);
  React.useEffect(() => setSure(false), [sel?.id]);
  React.useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 4000); return () => clearTimeout(t); }, [sure]);
  const remove = () => {
    if (!sel) return;
    if (!sure) return setSure(true);
    const id = sel.id;
    scene.current?.select(null);
    d.store.update((st) => ({ world: st.world.filter((o) => o.id !== id) }));
    d.store.toast(k?.icon ?? "🗑️", `Removed the ${k?.name.toLowerCase() ?? "item"} from your garden.`, "info");
  };
  return (
    <>
      <div className="ws-world" ref={host} />
      {live.placing && (
        <div className="ws-placing ws-glass" role="status">
          <span>{worldKind(live.placing)?.icon} Tap the ground to place the {worldKind(live.placing)?.name.toLowerCase()}. Hold ⌘ while tapping to place more than one.</span>
          <button type="button" className="ws-btn" data-variant="soft" onClick={() => d.store.setLive(() => ({ placing: null }))}>Done</button>
        </div>
      )}
      {info && about && !sel && (() => {
        const ik = worldKind(info.kind)!;
        return (
          <div className="ws-asset-pop ws-glass" role="dialog" aria-label={ik.name}>
            <button type="button" className="ws-x ws-card-x" onClick={() => setInfo(null)} aria-label="Close" title="Close">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></svg>
            </button>
            <div className="ws-asset-pop-head">
              <span aria-hidden="true">{ik.icon}</span>
              <div><b>{ik.name}</b><small>{about.heading}</small></div>
            </div>
            {about.text.map((t) => <p key={t}>{t}</p>)}
            {shot && <img className="ws-asset-pop-shot" src={shot} alt={`A close-up of the ${ik.name.toLowerCase()} in your garden`} />}
            <div className="ws-row" style={{ marginTop: 12 }}>
              {about.link && <a className="ws-chip" href={about.link.url} target="_blank" rel="noopener noreferrer">{about.link.label} ↗</a>}
              <button type="button" className="ws-chip" onClick={() => { scene.current?.select(info.id); setInfo(null); }}>✋ Move or turn it</button>
            </div>
          </div>
        );
      })()}
      {sel && (
        <div className="ws-move-bar ws-glass" role="toolbar" aria-label={`Move the ${k?.name.toLowerCase() ?? "item"}`}>
          <span className="ws-move-what"><span aria-hidden="true">{k?.icon}</span><span><b>{k?.name}</b><small>Drag it to move it. Turn it here.</small></span></span>
          <button type="button" className="ws-move-turn" onClick={() => turn(Math.PI / 12)} aria-label="Turn left" title="Turn left">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4v5h5" /><path d="M4.6 9A8 8 0 1 1 6 17.3" /></svg>
          </button>
          <button type="button" className="ws-move-turn" onClick={() => turn(-Math.PI / 12)} aria-label="Turn right" title="Turn right">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 4v5h-5" /><path d="M19.4 9A8 8 0 1 0 18 17.3" /></svg>
          </button>
          <button type="button" className="ws-btn ws-move-delete" data-size="sm" data-variant={sure ? "danger" : undefined} onClick={remove} aria-label={sure ? `Tap again to delete the ${k?.name.toLowerCase() ?? "item"}` : `Delete the ${k?.name.toLowerCase() ?? "item"}`}>
            {sure ? "Delete it?" : "🗑️ Delete"}
          </button>
          <button type="button" className="ws-btn" data-size="sm" onClick={() => scene.current?.select(null)}>Done</button>
        </div>
      )}
    </>
  );
}

/** A profile picture in an agent circle; if it doesn't load, the circle shows its emoji instead of a broken image. */
function FaceImg({ src, fallback }: { src: string; fallback: string }) {
  const [bad, setBad] = React.useState(false);
  React.useEffect(() => setBad(false), [src]);
  return bad ? <>{fallback}</> : <img src={src} alt="" onError={() => setBad(true)} />;
}

function Drift({ season }: { season: Season }) {
  const items = React.useMemo(() => Array.from({ length: 22 }, (_, i) => ({
    i, left: Math.random() * 100, dur: 9 + Math.random() * 12, delay: -Math.random() * 20, dx: (Math.random() - 0.3) * 200, size: 18 + Math.random() * 22, rot: (Math.random() - 0.5) * 720,
  })), [season]);
  return (
    <div className="ws-drift" aria-hidden="true">
      {items.map((p) => (
        <span key={`${season}${p.i}`} style={{ left: `${p.left}%`, animationDuration: `${p.dur}s`, animationDelay: `${p.delay}s`, fontSize: p.size, ["--dx" as string]: `${p.dx}px`, ["--rot" as string]: `${p.rot}deg` }}>
          {DRIFT[season][p.i % DRIFT[season].length]}
        </span>
      ))}
    </div>
  );
}

function Face({ id, size }: { id: string; size?: number }) {
  const a = agentById(id);
  return (
    <span className="ws-agent-face" style={{ ["--a" as string]: a?.color ?? "#d9a514", width: size, height: size }} aria-hidden="true">
      {a?.icon ?? (id === "me" ? "🙂" : "🐝")}
    </span>
  );
}

function Bubble({ m, old }: { m: ChatMsg; old: boolean }) {
  const me = m.from === "me";
  const a = agentById(m.from);
  const name = me ? "You" : a ? `${a.name} · ${a.role}` : m.from.startsWith("buzz:") ? `${m.from.slice(5)} · Buzz agent` : m.from;
  return (
    <div className="ws-bubble" data-me={me} data-old={old} style={{ ["--a" as string]: a?.color ?? "#b8860b" }}>
      <p>{!me && <Face id={m.from} />}<span><b>{name}</b>{m.text}</span></p>
    </div>
  );
}

export function createApp(d: Deps) {
  return function WorldSeasons() {
    const { s, live } = useStore(d);
    const stage = React.useRef<HTMLDivElement>(null);
    const [kiosk, setKiosk] = React.useState(false);
    const [setOpen, setSetOpen] = React.useState(false);
    const [keysOpen, setKeysOpen] = React.useState(false);
    const [goalsOpen, setGoalsOpen] = React.useState(false);
    /** My Desktop shows the plugin list; the Garden Store POS chip turns it into the register. */
    const [posOpen, setPosOpen] = React.useState(false);
    /** Big Keys lives in Settings, not in the tabs: K (or an agent opening it) shows Settings with the keys, and K again closes it. */
    const showKeys = () => {
      if (setOpenRef.current && keysOpenRef.current) { setSetOpen(false); return; }
      setKeysOpen(true);
      setSetOpen(true);
    };
    const setOpenRef = React.useRef(false);
    const keysOpenRef = React.useRef(false);
    setOpenRef.current = setOpen;
    keysOpenRef.current = keysOpen;
    const [seasonsOpen, setSeasonsOpen] = React.useState(false);
    const [moreOpen, setMoreOpen] = React.useState(false);
    // The Get Involved panel, opened from the ⋯ menu above the conversation; Escape closes it.
    const [involved, setInvolved] = React.useState(false);
    React.useEffect(() => {
      if (!involved) return;
      const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setInvolved(false); };
      document.addEventListener("keydown", esc);
      return () => document.removeEventListener("keydown", esc);
    }, [involved]);
    // It can be dragged around, and opens centered again each time.
    const involvedDrag = useDrag();
    React.useEffect(() => { if (!involved) involvedDrag.reset(); }, [involved]);
    const moreBox = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
      if (!moreOpen) return;
      const away = (e: PointerEvent) => { if (!moreBox.current?.contains(e.target as Node)) setMoreOpen(false); };
      const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setMoreOpen(false); };
      document.addEventListener("pointerdown", away);
      document.addEventListener("keydown", esc);
      return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
    }, [moreOpen]);
    // The narrow layout's More button in the tabs row, holding every tab but Caregiver.
    const [tabsMore, setTabsMore] = React.useState(false);
    const tabsMoreBox = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
      if (!tabsMore) return;
      const away = (e: PointerEvent) => { if (!tabsMoreBox.current?.contains(e.target as Node)) setTabsMore(false); };
      const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setTabsMore(false); };
      document.addEventListener("pointerdown", away);
      document.addEventListener("keydown", esc);
      return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
    }, [tabsMore]);
    const seasonBox = React.useRef<HTMLDivElement>(null);
    // Lays out the lower left: the greeting in the corner, the agents column and the idea buttons above it, the ideas
    // moved right of the column when it reaches them. Measured after each render and on resize; the narrow layout keeps its own places.
    const rootBox = React.useRef<HTMLDivElement>(null);
    React.useLayoutEffect(() => {
      const root = rootBox.current;
      if (!root) return;
      const place = () => {
        const sug = root.querySelector<HTMLElement>(".ws-suggest");
        const hello = root.querySelector<HTMLElement>(".ws-hello");
        const agents = root.querySelector<HTMLElement>(".ws-agents");
        const set = (name: string, px: number) => { if (root.style.getPropertyValue(name) !== `${px}px`) root.style.setProperty(name, `${px}px`); };
        // The conversation ends 12px above the Talk to panel, measured rather than estimated, at every width.
        const talk = root.querySelector<HTMLElement>(".ws-talk, .ws-talk-show");
        if (talk && talk.getClientRects().length) set("--ws-chat-b", Math.round(root.getBoundingClientRect().bottom - talk.getBoundingClientRect().top + 12));
        if (!sug || window.innerWidth <= 820) {
          for (const v of ["--ws-lower-shift", "--ws-face", "--ws-corner", "--ws-suggest-mb", "--ws-hello-h"]) root.style.removeProperty(v);
          return;
        }
        const box = root.getBoundingClientRect();
        // The greeting (or, closed, its season icon) holds the lower-left corner, 10px in. Above it: the agents column,
        // ending 10px over it, and the idea buttons, 10px over it.
        const helloH = hello && hello.getClientRects().length ? hello.offsetHeight : 0;
        const corner = helloH ? 10 + helloH + 10 : 16;
        set("--ws-corner", corner);
        set("--ws-hello-h", helloH || 60); // the info button is centered beside the greeting
        set("--ws-suggest-mb", Math.max(40, corner - 16));
        // The agents column's faces get as large as fits above the corner (56 to 88px), so every circle shows. Minimized to
        // one circle, the column keeps the size they had.
        const faces = agents?.querySelectorAll<HTMLElement>(".ws-agent-face");
        if (agents && faces?.length && agents.dataset.min !== "true") {
          const other = agents.scrollHeight - faces[0].offsetHeight * faces.length;
          set("--ws-face", Math.max(56, Math.min(88, Math.floor((box.height - 92 - corner - other) / faces.length))));
        }
        // The ideas move right of the agents column when it reaches down to them.
        const top = sug.getBoundingClientRect().top;
        const a = agents?.getBoundingClientRect();
        set("--ws-lower-shift", a && a.height && a.bottom + 10 > top ? Math.round(a.right - box.left + 12 - 16) : 0);
      };
      place();
      const ro = new ResizeObserver(place);
      ro.observe(root);
      const sug = root.querySelector(".ws-suggest");
      if (sug) ro.observe(sug);
      const talk = root.querySelector(".ws-talk, .ws-talk-show");
      if (talk) ro.observe(talk);
      return () => ro.disconnect();
    });
    React.useEffect(() => {
      if (!seasonsOpen) return;
      const away = (e: PointerEvent) => { if (!seasonBox.current?.contains(e.target as Node)) setSeasonsOpen(false); };
      const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setSeasonsOpen(false); };
      document.addEventListener("pointerdown", away);
      document.addEventListener("keydown", esc);
      return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
    }, [seasonsOpen]);
    const setBox = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => {
      if (!setOpen) return;
      const away = (e: PointerEvent) => { if (!setBox.current?.contains(e.target as Node)) setSetOpen(false); };
      const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setSetOpen(false); };
      document.addEventListener("pointerdown", away);
      document.addEventListener("keydown", esc);
      return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
    }, [setOpen]);
    const [now, setNow] = React.useState(() => new Date());
    const [text, setText] = React.useState("");
    const [chatOpen, setChatOpen] = React.useState(false);
    // WorldSeasons Spring: the episode open in place of the garden (null: the garden, the intro), and its fly-through
    // controls, which take the conversation's place while they show. flyAsk brings them back after their X.
    // The address can open one: #scene=cave, kelp, canopy, meridian or mars (and &tour=1). It follows along as you travel.
    const [trip, setTrip] = React.useState<Trip | null>(() => (d.spring ? hashTrip(d.spring) : null));
    React.useEffect(() => { if (d.spring) setHashTrip(trip); }, [trip]);
    React.useEffect(() => {
      if (!d.spring) return;
      const go = () => { const t = hashTrip(d.spring!); setTrip((now) => (now?.world === t?.world && now?.tour === t?.tour ? now : t)); };
      window.addEventListener("hashchange", go);
      return () => window.removeEventListener("hashchange", go);
    }, []);
    const [fly, setFly] = React.useState<Fly>("none");
    // and while its panel (Episodes, Hotspots or Assets) is open, the talk circle steps aside for it
    const [epPanel, setEpPanel] = React.useState(false);
    const [flyAsk, setFlyAsk] = React.useState(0);
    const episode = trip && d.spring ? d.spring.episodes[trip.world] : null;
    // In the garden, the Episodes button (where an episode's own icons are) opens a menu of the six, below it.
    const [epMenu, setEpMenu] = React.useState<{ left: number; top: number } | null>(null);
    React.useEffect(() => { if (trip) setEpMenu(null); }, [trip]);
    // Garden Layout (My Desktop) and View Garden (the Garden panel): back to the garden, and the panel closes.
    const viewGarden = () => { setTrip(null); setEpMenu(null); d.store.update((st) => ({ settings: { ...st.settings, panel: false } })); };
    d.garden.current = viewGarden;
    // Going into an episode (or on to another) clears the left side for it: My Desktop and any panel in its place, and the
    // tabs' More menu, close; the conversation is put away to its My Chats button, and History closes.
    React.useEffect(() => {
      if (!trip) return;
      setTabsMore(false);
      setChatOpen(false);
      const st = d.store.get().settings;
      if (st.panel || !st.chatHidden) d.store.update((x) => ({ settings: { ...x.settings, panel: false, chatHidden: true } }));
    }, [trip?.world]);
    const toggleEpMenu = (e: React.MouseEvent<HTMLElement>) => {
      if (epMenu) return setEpMenu(null);
      const b = e.currentTarget.getBoundingClientRect(), r = stage.current?.getBoundingClientRect();
      setEpMenu({ left: Math.round(b.left - (r?.left ?? 0)), top: Math.round(b.bottom - (r?.top ?? 0) + 8) });
    };
    const chatBox = React.useRef<HTMLDivElement>(null);
    const chatHead = React.useRef<HTMLDivElement>(null);
    React.useEffect(() => { const el = chatBox.current; if (el && chatOpen) el.scrollTop = el.scrollHeight; }, [chatOpen, s.chat.length]);
    // While History is closed, the conversation shows only the newest bubbles that fit whole: one that would be cut off at the top is hidden.
    React.useLayoutEffect(() => {
      const el = chatBox.current;
      if (!el) return;
      const fit = () => {
        const kids = [...el.children] as HTMLElement[];
        const box = el.getBoundingClientRect();
        kids.forEach((k) => (k.dataset.cut = String(!chatOpen && k.getBoundingClientRect().top < box.top - 1)));
        // The row above the conversation (⋯ and the X) sits just over its top bubble, or over the History box. With the
        // conversation closed or empty, it drops to the bottom of the column, just above the Talk to panel.
        const head = chatHead.current;
        const parent = head?.offsetParent;
        if (!head || !parent) return;
        const shown = kids.find((k) => k.dataset.cut !== "true");
        const hidden = d.store.get().settings.chatHidden;
        const at = hidden || (!chatOpen && !shown) ? "bottom" : "top";
        const y = at === "bottom" ? box.bottom - head.offsetHeight : (chatOpen ? box.top : shown!.getBoundingClientRect().top) - head.offsetHeight - 8;
        head.style.top = `${Math.round(y - parent.getBoundingClientRect().top)}px`;
        head.dataset.at = at;
        // The ⋯ menu opens downward unless that would run into the Talk to panel; then it opens upward.
        const dock = parent.querySelector<HTMLElement>(".ws-dock");
        const room = (dock ? dock.getBoundingClientRect().top : box.bottom) - (y + head.offsetHeight);
        head.dataset.menu = at === "bottom" || room < 220 ? "up" : "down";
      };
      fit();
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      return () => ro.disconnect();
    });
    // The left panel's tabs: the lists (season, plugins, goals) and one tab per open plugin.
    const [tab, setTab] = React.useState<"lists" | ModuleId>("lists");
    const showTab = (id: "lists" | ModuleId) => {
      if (id === "shortcuts") return showKeys();
      setTab(id);
      if (!d.store.get().settings.panel) d.store.update((st) => ({ settings: { ...st.settings, panel: true } }));
    };
    React.useEffect(() => { if (live.focus) showTab(live.focus); }, [live.focus]);
    const [wipe, setWipe] = React.useState<{ key: string; x: number; y: number } | null>(null);
    const [hotKey, setHotKey] = React.useState<string | null>(null);
    const listener = React.useRef<{ stop(): void } | null>(null);
    const input = React.useRef<HTMLInputElement>(null);
    // Dictation: where nothing here can turn speech into text, the talk button readies the message box for the
    // system's own dictation, and a pause in what it writes sends it.
    const [dictating, setDictatingState] = React.useState(false);
    const dictatingRef = React.useRef(false);
    const setDictating = (on: boolean) => { dictatingRef.current = on; setDictatingState(on); };
    const voiceTurn = React.useRef(false);
    const speaker = React.useMemo(() => createSpeaker((agent) => d.store.setLive(() => ({ speaking: agent }))), []);
    const theme = THEMES[s.season];
    const dark = useDark(s.settings.mode);

    React.useEffect(() => {
      const t = setInterval(() => setNow(new Date()), 15000);
      let stop = false;
      const check = async () => {
        if (!d.net || stop) return;
        const on = await bridgeOnline(d.net);
        if (!stop) d.store.setLive(() => ({ bridge: on ? "online" : "offline" }));
      };
      void check();
      // Each page load starts with the My Desktop panel closed; a tab or the ☰ button opens it.
      if (d.store.get().settings.panel) d.store.update((st) => ({ settings: { ...st.settings, panel: false } }));
      // In Spring, each page load starts with Garden Layout Planning on, so the 3D garden is what's behind the controls.
      if (d.spring && !d.store.get().active.includes("world")) d.store.update((st) => ({ active: ["world", ...st.active] }));
      const b = setInterval(() => { if (d.store.live().bridge !== "online") void check(); }, 45000);
      if (!d.store.get().chat.length) {
        d.store.update((st) => ({ chat: [{ id: uid("a"), from: "sage", text: `${greeting()}! It's ${THEMES[st.season].name.toLowerCase()} in your garden. Tap the microphone or type, and the crew will help.`, at: Date.now() }] }));
      }
      return () => { stop = true; clearInterval(t); clearInterval(b); speaker.stop(); listener.current?.stop(); };
    }, []);

    // ---------- talking ----------

    const push = (m: Omit<ChatMsg, "id" | "at">) => d.store.update((st) => ({ chat: [...st.chat.slice(-80), { ...m, id: uid("m"), at: Date.now() }] }));

    const send = async (raw: string, via: "voice" | "text") => {
      const said = raw.trim();
      if (!said) return;
      diag.log("talk", `sending by ${via} to ${d.store.get().settings.target}: "${said.slice(0, 80)}"`);
      setText("");
      voiceTurn.current = via === "voice";
      // With your own circle picked, what you say goes to the whole crew.
      const picked = d.store.get().settings.target;
      const target = picked === "me" ? "all" : picked;
      push({ from: "me", text: said, to: target, via });
      if (target.startsWith("buzz:")) {
        d.store.setLive(() => ({ thinking: [target] }));
        const r = (await d.buzz?.send(target.slice(5), said)) ?? "Buzz agents aren't on this device.";
        d.store.setLive(() => ({ thinking: [] }));
        const name = d.store.live().buzzAgents.find((a) => a.key === target.slice(5))?.name ?? "Buzz agent";
        push({ from: `buzz:${name}`, text: r, buzz: true });
        if (engineCircle) talkReply(r);
        return;
      }
      d.store.setLive(() => ({ thinking: target === "all" ? CREW.map((a) => a.id) : [target] }));
      const { replies } = await ask(d.net, d.store, d.tools, said, target);
      d.store.setLive(() => ({ thinking: [] }));
      const st = d.store.get();
      if (engineCircle && replies.length) talkReply(replies[replies.length - 1].text);
      for (const [i, r] of replies.entries()) {
        setTimeout(() => push({ from: r.agent, text: r.text }), i * 420);
        if (st.settings.speak) speaker.say(r.agent, r.text, st.settings.rate);
      }
      if (!st.settings.speak && voiceTurn.current && st.settings.handsFree) setTimeout(startListen, 900);
    };

    const startDictation = () => {
      diag.log("talk", "dictation: message box ready for the system's dictation");
      speaker.stop();
      setText("");
      setDictating(true);
      requestAnimationFrame(() => input.current?.focus());
    };
    const stopDictation = () => {
      diag.log("talk", "dictation: stopped");
      setDictating(false);
      input.current?.blur(); // leaving the box ends the system's dictation
    };

    React.useEffect(() => {
      if (!dictating || !text.trim()) return;
      diag.log("talk", `dictation: text in the box (${text.trim().length} characters); sends after a pause`);
      const t = setTimeout(() => { stopDictation(); void send(text, "voice"); }, 2400);
      return () => clearTimeout(t);
    }, [dictating, text]);

    const startListen = () => {
      const bridge = d.store.live().bridge;
      diag.log("talk", `talk: ${dictatingRef.current ? "stop dictation" : listener.current ? "stop listening" : `start, using ${talkPath(bridge === "online")} (bridge ${bridge})`}`);
      if (dictatingRef.current) return stopDictation();
      if (listener.current) {
        listener.current.stop();
        return;
      }
      if (!canTranscribe(bridge === "online")) return startDictation();
      speaker.stop();
      d.store.setLive(() => ({ listening: true, interim: "" }));
      listener.current = listen({
        onInterim: (t) => d.store.setLive(() => ({ interim: t })),
        onFinal: (t) => { d.store.setLive(() => ({ interim: "" })); void send(t, "voice"); },
        onLevel: (level) => d.store.setLive(() => ({ level })),
        onEnd: (err, refused) => {
          diag.log("talk", `listening ended${err ? `: ${err}` : ""}${refused ? " (refused; trying the next way)" : ""}`, err ? "error" : "info");
          listener.current = null;
          d.store.setLive(() => ({ listening: false, level: 0, interim: "" }));
          if (refused) return startListen(); // records for the bridge, or hands over to dictation
          if (err) d.store.toast("🎙️", err, "warn");
        },
      });
    };

    // ---------- the site's talk circle (WorldSeasons Spring), in place of the large microphone circle ----------
    const engineCircle = !!d.spring?.shared?.talkCss;
    const micSmall = s.settings.micSmall || engineCircle;
    const talkNow = React.useRef("idle");
    const circleAsk = React.useRef((_q: string) => {});
    circleAsk.current = (q: string) => {
      // A tap on the circle is a tap on the talk mic (.ws-talk-mic): it chimes and listens at once, and the circle says
      // "I'm listening…" (talkState); a tap while listening stops. The question goes into the conversation first, from
      // whoever you're talking to, unspoken, so the crew knows what you're answering. Where the mic can't listen, the
      // cursor goes in the typing box instead.
      const on = !!listener.current || dictatingRef.current;
      if (!on && !canListen()) { input.current?.focus(); return; }
      if (!on) {
        speaker.stop();
        const st = d.store.get();
        const by = CREW.some((a) => a.id === st.settings.target) ? st.settings.target : CREW[0].id;
        if (st.chat[st.chat.length - 1]?.text !== q) push({ from: by, text: q }); // Once, when it's tapped again
      }
      chime(on ? "stop" : "start");
      startListen();
    };
    React.useEffect(() => {
      if (!engineCircle || !stage.current) return;
      return mountTalkCircle(stage.current, {
        ask: (q) => circleAsk.current(q),
        get canListen() { return canListen(); },
        get state() { return talkNow.current; },
        focusInput: () => input.current?.focus(),
      });
    }, []);
    // What the voice is doing, for the circle's color and words.
    React.useEffect(() => {
      if (!engineCircle) return;
      const now = live.listening || dictating ? "listening" : live.thinking.length ? "thinking" : live.speaking ? "speaking" : "idle";
      if (now === talkNow.current) return;
      talkNow.current = now;
      talkState(now);
    }, [live.listening, dictating, live.thinking.length, live.speaking]);

    React.useEffect(() => {
      if (live.speaking === null && voiceTurn.current && s.settings.handsFree && !listener.current && !speaker.busy) {
        const t = setTimeout(() => { if (!listener.current && !speaker.busy) startListen(); }, 600);
        return () => clearTimeout(t);
      }
    }, [live.speaking]);

    // ---------- plugins, goals, seasons ----------

    /** open: show what's turned on in the panel. My Desktop's boxes turn things on and off without leaving the list. */
    const toggleModule = (id: ModuleId, open = true) => {
      if (id === "shortcuts") return showKeys();
      const on = !d.store.get().active.includes(id);
      d.store.update((st) => ({ active: on ? [...st.active, id] : st.active.filter((x) => x !== id) }));
      if (on && open) { d.store.setLive(() => ({ focus: id })); showTab(id); }
    };
    const toggleGoal = (id: string) => void d.tools.run("select_goal", { goal: id, on: !d.store.get().goals.includes(id) }, "me");
    const setSeason = (season: Season, e?: { clientX: number; clientY: number }) => {
      if (season === d.store.get().season) return;
      const r = stage.current?.getBoundingClientRect();
      setWipe({ key: uid("w"), x: e && r ? e.clientX - r.left : (r?.width ?? 0) / 2, y: e && r ? e.clientY - r.top : 120 });
      void d.tools.run("set_season", { season }, "me");
    };

    const toggleKiosk = () => {
      const el = stage.current;
      if (!kiosk) {
        setKiosk(true);
        el?.requestFullscreen?.().catch(() => {});
      } else {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
        setKiosk(false);
      }
    };
    React.useEffect(() => {
      const f = () => { if (!document.fullscreenElement) setKiosk(false); };
      document.addEventListener("fullscreenchange", f);
      return () => document.removeEventListener("fullscreenchange", f);
    }, []);

    // Big Keys: shortcuts anywhere outside a text box, each press counted.
    React.useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        const t = e.target as HTMLElement | null;
        if (e.metaKey || e.ctrlKey || e.altKey || t?.closest?.("input, textarea, select, [contenteditable='true']")) return;
        if (!stage.current?.isConnected) return;
        const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
        const count = (k: string) => { d.store.update((st) => ({ keys: { ...st.keys, [k]: (st.keys[k] ?? 0) + 1 } })); setHotKey(k); setTimeout(() => setHotKey(null), 450); };
        // The number keys open their tabs only while My Desktop's menu is open; otherwise they fly into the bungalow's rooms,
        // quietly: no toast with the room's name.
        if (/^[0-9]$/.test(key) && !s.settings.panel && !trip && d.scene.current?.room) {
          if (d.scene.current.room(key)) { count(key); return; }
        }
        // T, the garden's fly-through (Shift T, the tour of all the episodes, is the shared navigation's: src/home-nav.ts)
        if (key === "T" && !e.shiftKey && !trip && d.scene.current?.guide) { d.scene.current.guide(); count(key); return; }
        const m = MODULES.find((x) => x.key === key);
        if (m) { toggleModule(m.id); count(key); return; }
        // These letters stay clear of the keys every episode shares (project/goals/world/keymap.js): W A S D turn and tilt,
        // Q E, Z, T, F, P, G, O and M are theirs.
        if (key === "V") { startListen(); count(key); return; }
        if (key === "Y") { const i = SEASONS.indexOf(d.store.get().season); setSeason(SEASONS[(i + 1) % 4]); count(key); return; }
        if (key === "L") { d.store.update((st) => ({ settings: { ...st.settings, panel: !st.settings.panel } })); count(key); return; }
        if (key === "X") { toggleKiosk(); count(key); return; }
        if (key === "N") { d.store.update((st) => ({ settings: { ...st.settings, mode: isDark(st.settings.mode) ? "light" : "dark" } })); count(key); return; }
        if (key === "Escape") { d.store.setLive(() => ({ placing: null })); setChatOpen(false); if (dictatingRef.current) stopDictation(); }
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    });

    const tabNow = tab !== "shortcuts" && (tab === "lists" || s.active.includes(tab)) ? tab : "lists";
    // Opening the My Desktop panel, changing its tab or using anything in it closes the Get Involved panel and the world's info card.
    const [panelPing, setPanelPing] = React.useState(0);
    React.useEffect(() => { if (s.settings.panel) setPanelPing((n) => n + 1); }, [s.settings.panel, tabNow]);
    React.useEffect(() => { if (panelPing) { setInvolved(false); setEpMenu(null); } }, [panelPing]);
    /** A tap on the tab already showing closes the panel; any other tab is shown. */
    const pickTab = (id: "lists" | ModuleId) => {
      if (id === tabNow && s.settings.panel) d.store.update((st) => ({ settings: { ...st.settings, panel: false } }));
      else showTab(id);
    };
    // My Desktop's list closes with a click or tap anywhere off it (the tabs row has its own: a tap on its tab closes it).
    React.useEffect(() => {
      if (!(s.settings.panel && tabNow === "lists")) return;
      const away = (e: PointerEvent) => {
        const t = e.target as Element;
        if (t.closest?.(".ws-panel, .ws-tabs, [role=dialog]")) return;
        d.store.update((st) => ({ settings: { ...st.settings, panel: false } }));
      };
      document.addEventListener("pointerdown", away);
      return () => document.removeEventListener("pointerdown", away);
    }, [s.settings.panel, tabNow]);
    const suggestions = [...new Set(GOALS.filter((g) => s.goals.includes(g.id)).flatMap((g) => g.prompts))].slice(0, 6);
    const chat = s.chat.slice(chatOpen ? -40 : -8);
    // Your own circle ("me") shows your picture in the talk circle; you then talk to the whole crew, as with Everyone.
    const meShown = s.settings.target === "me" && !!live.me;
    const routed = s.settings.target === "me" ? "all" : s.settings.target;
    const targetName = routed === "all" ? "the crew" : agentById(routed)?.name ?? live.buzzAgents.find((a) => `buzz:${a.key}` === routed)?.name ?? "the crew";
    const targetBuzz = live.buzzAgents.find((a) => `buzz:${a.key}` === routed);
    const targetIcon = meShown ? (live.me?.picture ? <FaceImg src={live.me.picture} fallback="🙂" /> : "🙂") : routed === "all" ? null : agentById(routed)?.icon ?? (targetBuzz ? (targetBuzz.picture ? <FaceImg src={targetBuzz.picture} fallback="🐝" /> : "🐝") : null);
    const targetRole = routed === "all" ? "The whole crew" : agentById(routed)?.role ?? (live.buzzAgents.some((a) => `buzz:${a.key}` === routed) ? "Buzz agent" : "The whole crew");
    /** Picking someone in the agents column talks to them, and brings back the big talk circle if it was closed: the site's
     *  circle (WorldSeasons Spring) comes back from its corner too, with them in it (talkFace). */
    const setTarget = (target: string) => {
      d.store.update((st) => ({ settings: { ...st.settings, target, micSmall: false } }));
      if (engineCircle) talkOpen();
    };
    // Who's in the site's circle, as on the large microphone circle (targetIcon): you, the crew member or the Buzz agent
    // you're talking to, or no one for Everyone.
    const crewTarget = agentById(routed);
    const talkFace: TalkFace | null = meShown && live.me ? { key: "me", name: live.me.name, icon: "🙂", picture: live.me.picture || undefined, color: "var(--ws-accent-2)" }
      : crewTarget ? { key: crewTarget.id, name: crewTarget.name, icon: crewTarget.icon, color: crewTarget.color }
      : targetBuzz ? { key: `buzz:${targetBuzz.key}`, name: targetBuzz.name, icon: "🐝", picture: targetBuzz.picture || undefined, color: "#d9a514" }
      : null;
    React.useEffect(() => { if (engineCircle) talkAgent(talkFace); }, [engineCircle, talkFace?.key, talkFace?.picture, talkFace?.color]);
    const settings = (patch: Partial<State["settings"]>) => d.store.update((st) => ({ settings: { ...st.settings, ...patch } }));
    // While the idea buttons are out, the greeting closes down to its season icon.
    const ideasOut = !s.settings.ideasHidden, helloSmall = s.settings.helloHidden || ideasOut;
    const toggleIdeas = () => settings({ ideasHidden: ideasOut });
    const listView = s.settings.listView ?? "rows";
    const cornerIdeas = helloSmall && !seasonsOpen && !trip ? suggestions.slice(0, 2) : [];

    return (
      <div ref={rootBox} className={`ws-root ws-${s.season}`} data-mode={dark ? "dark" : "light"} data-mic={micSmall ? "small" : "big"} data-hello={s.settings.helloHidden && !seasonsOpen ? "hidden" : "shown"} data-fly={trip ? fly : undefined} data-episode-panel={trip && epPanel ? "open" : undefined} style={{ ...theme.css, ...(dark ? theme.cssDark : null), ["--ws-scale" as string]: String(s.settings.textScale) } as React.CSSProperties}>
        <div id="fullscreen" ref={stage} className={`ws-stage${kiosk ? " ws-kiosk" : ""}`}>
          {d.spring && trip ? <EpisodeLayer spring={d.spring} trip={trip} onTrip={setTrip} onHome={viewGarden} onFly={setFly} onPanel={setEpPanel} flyAsk={flyAsk} />
            : s.active.includes("world") ? <WorldLayer d={d} s={s} live={live} dark={dark} panelPing={panelPing} onTrip={setTrip} /> : <Drift season={s.season} />}
          {wipe && <div key={wipe.key} className="ws-wipe" style={{ left: wipe.x, top: wipe.y }} onAnimationEnd={() => setWipe(null)} />}

          {/* The lower-left corner: the greeting, then the info button. X (upper right) closes the greeting to just its season icon, as the idea buttons do while they're out. */}
          <div className="ws-corner">
          <div ref={seasonBox} className="ws-hello ws-glass" data-open={seasonsOpen} data-closed={helloSmall && !seasonsOpen}>
            {seasonsOpen ? (
              // All four seasons, always spring, summer, fall, winter; the current one is marked, and tapping it just closes.
              <div className="ws-hello-seasons" role="group" aria-label="Choose a season">
                {SEASONS.map((id) => (
                  <button key={id} type="button" className="ws-hello-season" aria-pressed={id === s.season} onClick={(e) => { if (id !== s.season) setSeason(id, e); setSeasonsOpen(false); if (s.settings.helloHidden) settings({ helloHidden: false }); }} aria-label={THEMES[id].name} title={THEMES[id].name}>{THEMES[id].icon}</button>
                ))}
                <button type="button" className="ws-hello-x" onClick={() => { setSeasonsOpen(false); settings({ helloHidden: true }); }} aria-label="Close the greeting" title="Close">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </div>
            ) : helloSmall ? (
              // Closed, the season icon opens the season picker first; choosing a season brings the greeting back (once the ideas are put away).
              <button type="button" className="ws-hello-icon" aria-expanded={false} onClick={() => setSeasonsOpen(true)} aria-label={`${theme.name}: choose a season`} title="Choose a season">{theme.icon}</button>
            ) : (
              <>
                <button type="button" className="ws-hello-icon" aria-expanded={false} onClick={() => setSeasonsOpen(true)} aria-label={`${theme.name}: change season`} title="Change season">{theme.icon}</button>
                <div><b>{greeting(now)}<span> – WorldSeasons {__WS_VERSION__}</span></b><small>{episode ? `${episode.title} · Goal ${episode.goal}: ${episode.name}` : `${theme.name} · ${theme.tagline}`}</small></div>
                <button type="button" className="ws-hello-x ws-hello-corner-x" onClick={() => settings({ helloHidden: true })} aria-label="Close the greeting" title="Close">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </>
            )}
          </div>
            {/* Closed to its season icon, the first two idea buttons sit beside it, before the info button. */}
            {cornerIdeas.length > 0 && (
              <div className="ws-corner-ideas" aria-label="Ideas">
                {cornerIdeas.map((p) => <button key={p} type="button" onClick={() => void send(p, "text")}>“{p}”</button>)}
              </div>
            )}
            {/* The info button, right of the season icon: it shows and hides the rest of the idea buttons. */}
          <button type="button" className="ws-info ws-glass" aria-pressed={ideasOut} onClick={toggleIdeas} aria-label={ideasOut ? "Hide ideas" : "Show ideas"} title={ideasOut ? "Hide ideas" : "Show ideas"}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none" /></svg>
            </button>
          </div>
          <header className="ws-top">
            <div className="ws-spacer" />
            <button type="button" className="ws-pill ws-pill-icon" onClick={() => settings({ mode: dark ? "light" : "dark" })} aria-label={dark ? "Night: switch to day" : "Day: switch to night"} title="Day or night (N)">
              {dark ? (<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1z" /></svg>) : (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></svg>)}
            </button>
            <button type="button" className="ws-pill ws-pill-icon" aria-pressed={s.settings.speak} onClick={() => { if (s.settings.speak) speaker.stop(); settings({ speak: !s.settings.speak }); }} aria-label="Speak replies" title={s.settings.speak ? "Spoken replies on" : "Spoken replies off"}>
              {s.settings.speak ? (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" /></svg>) : (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" /><path d="M16 9.5l5 5M21 9.5l-5 5" /></svg>)}
            </button>
            <div ref={setBox} className="ws-settings-wrap">
              <button type="button" className="ws-pill ws-pill-icon" aria-expanded={setOpen} aria-controls="ws-settings" onClick={() => setSetOpen(!setOpen)} aria-label="Settings" title="Settings">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="3.2" />
                  <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.87l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.7 1.7 0 0 0-1.87-.34 1.7 1.7 0 0 0-1 1.55V21a2 2 0 1 1-4 0v-.09a1.7 1.7 0 0 0-1.1-1.55 1.7 1.7 0 0 0-1.87.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.7 1.7 0 0 0 .34-1.87 1.7 1.7 0 0 0-1.55-1H3a2 2 0 1 1 0-4h.09a1.7 1.7 0 0 0 1.55-1.1 1.7 1.7 0 0 0-.34-1.87l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.7 1.7 0 0 0 1.87.34H9a1.7 1.7 0 0 0 1-1.55V3a2 2 0 1 1 4 0v.09a1.7 1.7 0 0 0 1 1.55 1.7 1.7 0 0 0 1.87-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.7 1.7 0 0 0-.34 1.87V9a1.7 1.7 0 0 0 1.55 1H21a2 2 0 1 1 0 4h-.09a1.7 1.7 0 0 0-1.55 1z" />
                </svg>
              </button>
              {setOpen && (
                <div id="ws-settings" className="ws-settings ws-glass" data-wide={keysOpen} role="dialog" aria-label="Settings">
                  <h2 className="ws-h">Settings</h2>
                  <div className="ws-set-row">
                    <b>Season</b>
                    <div className="ws-seasons" role="group" aria-label="Season">
                      {SEASONS.map((id) => (
                        <button key={id} type="button" className="ws-season" aria-pressed={s.season === id} onClick={(e) => setSeason(id, e)}>
                          <span aria-hidden="true">{THEMES[id].icon}</span>{THEMES[id].name}
                        </button>
                      ))}
                    </div>
                    <div className="ws-modes" role="group" aria-label="Day or night">
                      {([["light", "☀️", "Day"], ["dark", "🌙", "Night"], ["auto", "🌓", "Match computer"]] as const).map(([mode, icon, label]) => (
                        <button key={mode} type="button" className="ws-chip" aria-pressed={s.settings.mode === mode} onClick={() => settings({ mode })}>{icon} {label}</button>
                      ))}
                    </div>
                  </div>
                  <div className="ws-set-row">
                    <b>Replies</b>
                    <span className="ws-set-status"><span className="ws-dot" data-on={live.bridge === "online"} />{live.bridge === "online" ? "Claude" : "On-device"}</span>
                    <small className="ws-muted">{live.bridge === "online" ? "The crew answers through Claude, using the local bridge on this computer." : "The local Claude bridge isn't reachable, so the crew gives simpler built-in replies. It checks again every 45 seconds."}</small>
                  </div>
                  <div className="ws-set-row">
                    <b>Contrast</b>
                    <div className="ws-set-slider">
                      <span aria-hidden="true">Softer</span>
                      <input type="range" min={0.5} max={1.5} step={0.05} value={s.settings.contrast ?? CONTRAST} aria-label="Contrast" aria-valuetext={`${Math.round((s.settings.contrast ?? CONTRAST) * 100)}%`} onChange={(e) => settings({ contrast: Number(e.target.value) })} />
                      <span aria-hidden="true">Stronger</span>
                      <button type="button" className="ws-chip" disabled={(s.settings.contrast ?? CONTRAST) === CONTRAST} onClick={() => settings({ contrast: undefined })} title="Back to the usual contrast">Reset</button>
                    </div>
                  </div>
                  <div className="ws-set-row">
                    <b>Text size</b>
                    <div className="ws-set-choices" role="group" aria-label="Text size">
                      <button type="button" className="ws-chip" aria-pressed={s.settings.textScale <= 1} onClick={() => settings({ textScale: 1 })}>A Normal</button>
                      <button type="button" className="ws-chip" aria-pressed={s.settings.textScale > 1} onClick={() => settings({ textScale: 1.22 })}><span style={{ fontSize: "1.3em" }}>A</span> Larger</button>
                    </div>
                  </div>
                  <div className="ws-set-row">
                    <b>Big Keys</b>
                    <div className="ws-set-choices">
                      <button type="button" className="ws-chip" aria-expanded={keysOpen} onClick={() => setKeysOpen(!keysOpen)}><span aria-hidden="true">⌨️</span> {keysOpen ? "Hide shortcut keys" : "Show shortcut keys"}</button>
                    </div>
                    {keysOpen && <ShortcutsLive s={s} hot={hotKey} legend={d.spring?.shared?.keys?.legend({ poses: 10, overview: true })} />}
                  </div>
                </div>
              )}
            </div>
            <button type="button" className="ws-pill ws-pill-icon" aria-pressed={kiosk} onClick={toggleKiosk} aria-label={kiosk ? "Exit full screen" : "Full screen"} title={kiosk ? "Exit full screen (X)" : "Full screen (X)"}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={kiosk ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} />
              </svg>
            </button>
          </header>

          <nav className="ws-agents ws-glass" aria-label="Who you're talking to" data-min={s.settings.agentsHidden}>
            {s.settings.agentsHidden ? (
              // Minimized: one circle, whoever you're talking to; tapping it brings back the whole column.
              <button type="button" className="ws-agent ws-agents-open" aria-expanded={false} onClick={() => settings({ agentsHidden: false })} title="Show everyone you can talk to" aria-label={`Talking to ${routed === "all" ? "everyone" : targetName}: show everyone you can talk to`}>
                <span className="ws-agent-face" style={{ ["--a" as string]: s.settings.target === "me" ? "var(--ws-accent-2)" : agentById(routed)?.color ?? (targetBuzz ? "#d9a514" : "var(--ws-accent)") }}>
                  {meShown || (routed !== "all" && targetIcon) ? targetIcon : "👥"}
                </span>
                <svg className="ws-agents-chev" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
              </button>
            ) : (<>
            {live.me && (
              <button type="button" className="ws-agent ws-me" aria-pressed={s.settings.target === "me"} onClick={() => setTarget("me")} title="You: your picture in the talk circle, talking to the whole crew" aria-label={`You, ${live.me.name}`}>
                <span className="ws-agent-face">{live.me.picture ? <FaceImg src={live.me.picture} fallback="🙂" /> : "🙂"}</span>
                <span className="ws-agent-name">{live.me.name.split(/\s+/)[0]}</span>
              </button>
            )}
            <button type="button" className="ws-agent" aria-pressed={s.settings.target === "all"} onClick={() => setTarget("all")} title="The whole crew" style={{ ["--a" as string]: "var(--ws-accent)" }}>
              <span className="ws-agent-face">👥</span><span className="ws-agent-name">Everyone</span>
            </button>
            {CREW.map((a) => (
              <button key={a.id} type="button" className="ws-agent" aria-pressed={s.settings.target === a.id} data-speaking={live.speaking === a.id} onClick={() => setTarget(a.id)} title={a.role} aria-label={`${a.name}, ${a.role}`} style={{ ["--a" as string]: a.color }}>
                <span className="ws-agent-face">{a.icon}</span>
                <span className="ws-agent-name">{a.name}</span>
                {live.thinking.includes(a.id) && <span className="ws-think"><i /><i /><i /></span>}
              </button>
            ))}
            {live.buzzAgents.map((a) => (
              <button key={a.key} type="button" className="ws-agent" aria-pressed={s.settings.target === `buzz:${a.key}`} onClick={() => setTarget(`buzz:${a.key}`)} title="Buzz agent" aria-label={`${a.name}, Buzz agent`} style={{ ["--a" as string]: "#d9a514" }}>
                <span className="ws-agent-face">{a.picture ? <FaceImg src={a.picture} fallback="🐝" /> : "🐝"}</span>
                <span className="ws-agent-name">{a.name}</span>
                {live.thinking.includes(`buzz:${a.key}`) && <span className="ws-think"><i /><i /><i /></span>}
              </button>
            ))}
            <button type="button" className="ws-agents-toggle" aria-expanded={true} onClick={() => settings({ agentsHidden: true })} title="Minimize these circles" aria-label="Minimize these circles">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
            </button>
            </>)}
          </nav>

          <div className="ws-tabs" role="tablist" aria-label="Panel" data-folded={!!s.settings.tabsHidden}>
            <button type="button" role="tab" className="ws-tab ws-tab-menu ws-tab-desk" aria-selected={s.settings.panel && tabNow === "lists"} onClick={() => pickTab("lists")} aria-label="My Desktop" title="My Desktop">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              </button>
            {/* Folds the buttons after My Desktop away, and back: kept as it was left (settings.tabsHidden) */}
            <button type="button" className="ws-tab ws-tab-fold" aria-expanded={!s.settings.tabsHidden} onClick={() => { setTabsMore(false); setEpMenu(null); d.store.update((st) => ({ settings: { ...st.settings, tabsHidden: !st.settings.tabsHidden } })); }}
              aria-label={s.settings.tabsHidden ? "Show the buttons" : "Hide the buttons"} title={s.settings.tabsHidden ? "Show the buttons" : "Hide the buttons"}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            {s.active.filter((id) => id !== "shortcuts").map((id) => {
              const m = moduleById(id)!;
              return (
                <button key={id} type="button" role="tab" className={`ws-tab${id === "caregiver" ? " ws-tab-care" : " ws-tab-extra"}`} aria-selected={s.settings.panel && tabNow === id} onClick={() => pickTab(id)} title={moduleName(m, personaOf(s))}>
                  <span aria-hidden="true">{m.icon}</span><b className="ws-tab-name">{moduleName(m, personaOf(s))}</b>
                </button>
              );
            })}
            {!s.active.includes("caregiver") && (() => {
              const m = moduleById("caregiver")!;
              return (
                <button type="button" className="ws-tab ws-tab-care ws-tab-narrow" onClick={() => toggleModule("caregiver")} title={moduleName(m, personaOf(s))}>
                  <span aria-hidden="true">{m.icon}</span><b className="ws-tab-name">{moduleName(m, personaOf(s))}</b>
                </button>
              );
            })()}
            {(() => {
              const extra = s.active.filter((id) => id !== "shortcuts" && id !== "caregiver");
              if (!extra.length) return null;
              return (
                <div ref={tabsMoreBox} className="ws-tabs-more">
                  <button type="button" className="ws-tab ws-tab-menu" aria-expanded={tabsMore} aria-haspopup="menu" data-active={s.settings.panel && extra.some((id) => id === tabNow)} onClick={() => setTabsMore(!tabsMore)} aria-label="More panels" title="More panels">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="18.5" cy="12" r="2" /></svg>
                  </button>
                  {tabsMore && (
                    <div className="ws-tabs-menu" role="menu" aria-label="More panels">
                      {/* Customers (or Caregiver), here only on a phone, where its tab is put away for room (styles.ts) */}
                      {(() => {
                        const m = moduleById("caregiver")!, on = s.active.includes("caregiver");
                        return (
                          <button type="button" role="menuitem" className="ws-menu-care" aria-current={s.settings.panel && tabNow === "caregiver"} onClick={() => { setTabsMore(false); if (on) pickTab("caregiver"); else toggleModule("caregiver"); }}>
                            <span aria-hidden="true">{m.icon}</span>{moduleName(m, personaOf(s))}
                          </button>
                        );
                      })()}
                      {extra.map((id) => {
                        const m = moduleById(id)!;
                        return (
                          <button key={id} type="button" role="menuitem" aria-current={s.settings.panel && tabNow === id} onClick={() => { setTabsMore(false); pickTab(id); }}>
                            <span aria-hidden="true">{m.icon}</span>{moduleName(m, personaOf(s))}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
            {d.spring && !trip && (
              <button type="button" className="ws-tab ws-tab-menu ws-episodes-btn" aria-expanded={!!epMenu} aria-controls="ws-episodes" onClick={toggleEpMenu} aria-label="Episodes: Home Garden and seven worlds" title="Episodes">
                <svg viewBox="0 0 16 16" width="20" height="20" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="11" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" /><path d="M1.5 6.5h13M6 2.5v4M10.5 2.5v4" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg>
              </button>
            )}
          </div>
          {d.spring && epMenu && !trip && <EpisodesMenu spring={d.spring} tools={d.tools} at={epMenu} onPick={(t) => { setEpMenu(null); setTrip(t); }} onHome={viewGarden} onClose={() => setEpMenu(null)} />}
          <aside className="ws-panel ws-glass" data-open={s.settings.panel} data-pos={tabNow === "lists" && posOpen} aria-label="Lists and open plugins" onClickCapture={(e) => { if ((e.target as Element).closest("button, a, input, label")) setPanelPing((n) => n + 1); }}>
            {tabNow !== "lists" ? (
              <div className="ws-panel-scroll" role="tabpanel">
                {(() => {
                  const Body = CARDS[tabNow];
                  // A card's X turns its plugin off, but Garden Layout Planning's only closes the panel: the garden stays.
                  return (
                    <Card key={tabNow} id={tabNow} focus={false} onClose={() => (tabNow === "world" ? settings({ panel: false }) : toggleModule(tabNow))}>
                      <Body s={s} live={live} d={d} />
                    </Card>
                  );
                })()}
              </div>
            ) : (
            posOpen ? (
            <div className="ws-panel-scroll ws-panel-lists ws-panel-pos" role="tabpanel">
              <PosDesk s={s} live={live} d={d} goalsOpen={goalsOpen} onGoals={() => setGoalsOpen(!goalsOpen)} onGarden={viewGarden}
                onTile={(id) => (s.active.includes(id) ? showTab(id) : toggleModule(id))} onToggle={(id) => toggleModule(id, false)} onClose={() => setPosOpen(false)}
                goals={(
              <section id="ws-goals" aria-label="My Goals">
                {(["production", "communication"] as const).map((group) => (
                  <div key={group}>
                    <div className="ws-goal-group">{group === "production" ? "What I'd like to make or get" : "How I'd like to stay in touch"}</div>
                    <ul className="ws-list">
                      {GOALS.filter((g) => g.group === group).map((g) => (
                        <Check key={g.id} checked={s.goals.includes(g.id)} onChange={() => toggleGoal(g.id)} icon={g.icon} title={g.name}
                          detail={g.modules.length ? `Opens ${g.modules.map((m) => moduleById(m)!.name).join(", ")} · ${agentById(g.lead)!.name} leads` : `${agentById(g.lead)!.name} leads`} />
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
                )} />
            </div>
            ) : (
            <div className="ws-panel-scroll ws-panel-lists" role="tabpanel">
              <button className="ws-x ws-card-x ws-panel-x" type="button" aria-label="Close Lists" onClick={() => settings({ panel: false })}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></svg>
              </button>
              <h2 className="ws-panel-title">My Desktop</h2>
              <div className="ws-panel-sub">
                <button type="button" className="ws-chip" aria-expanded={goalsOpen} aria-controls="ws-goals" onClick={() => setGoalsOpen(!goalsOpen)}>🎯 My Goals <span className="ws-muted">{GOALS.filter((g) => s.goals.includes(g.id)).length}</span></button>
                {d.spring && <button type="button" className="ws-chip" onClick={viewGarden}>🏡 Garden Layout</button>}
              </div>
              {/* Ways to see the plugins: rows with their details, tiles, just icons, or the Garden Store's register (POS). */}
              <div className="ws-views" role="group" aria-label="View the plugins as">
                {([["rows", "☰", "Rows"], ["tiles", "▦", "Tiles"], ["icons", "⠿", "Icons"], ["register", "🧾", "Register"]] as const).map(([v, icon, label]) => (
                  <button key={v} type="button" aria-pressed={v === "register" ? false : listView === v} onClick={() => (v === "register" ? setPosOpen(true) : settings({ listView: v }))} title={v === "register" ? "The Garden Store POS" : `Show the plugins as ${label.toLowerCase()}`}>
                    <span aria-hidden="true">{icon}</span>{label}
                  </button>
                ))}
                <button type="button" className="ws-views-sort" aria-pressed={!!s.settings.listOnFirst} onClick={() => settings({ listOnFirst: !s.settings.listOnFirst })} title="Show the plugins that are on first">On first</button>
              </div>
              {goalsOpen && (
              <section id="ws-goals" aria-label="My Goals">
                {(["production", "communication"] as const).map((group) => (
                  <div key={group}>
                    <div className="ws-goal-group">{group === "production" ? "What I'd like to make or get" : "How I'd like to stay in touch"}</div>
                    <ul className="ws-list">
                      {GOALS.filter((g) => g.group === group).map((g) => (
                        <Check key={g.id} checked={s.goals.includes(g.id)} onChange={() => toggleGoal(g.id)} icon={g.icon} title={g.name}
                          detail={g.modules.length ? `Opens ${g.modules.map((m) => moduleById(m)!.name).join(", ")} · ${agentById(g.lead)!.name} leads` : `${agentById(g.lead)!.name} leads`} />
                      ))}
                    </ul>
                  </div>
                ))}
              </section>
              )}
              <section>
                <ul className="ws-list" data-view={listView}>
                  {MODULES.filter((m) => m.id !== "shortcuts").sort((a, b) => (s.settings.listOnFirst ? +s.active.includes(b.id) - +s.active.includes(a.id) : 0)).map((m) => <Check key={m.id} checked={s.active.includes(m.id)} onChange={() => toggleModule(m.id, false)} onOpen={() => (s.active.includes(m.id) ? showTab(m.id) : toggleModule(m.id))} icon={m.icon} title={m.title ?? m.name} detail={m.blurb} kbd={m.key} />)}
                </ul>
              </section>
              <section className="ws-muted" style={{ fontSize: ".78em" }}>
                <button type="button" className="ws-chip" onClick={() => { if (confirm("Start over? This clears the world, notes, orders and messages on this device.")) d.store.reset(); }}>Start over</button>
              </section>
            </div>
            )
            )}
          </aside>


          <div className="ws-ribbon" aria-live="polite">
            {live.links.map((l) => {
              const from = moduleById(l.from);
              const to = moduleById(l.to);
              const fromLabel = from ? `${from.icon} ${from.name}` : agentById(l.from) ? `${agentById(l.from)!.icon} ${agentById(l.from)!.name}` : l.from === "you" ? "🙂 You" : l.from === "season" ? "🗓️ Season" : `🐝 ${l.from.replace(/^buzz:/, "")}`;
              return (
                <div key={l.id} className="ws-link ws-glass">
                  <span>{fromLabel}</span><span className="ws-flow" /><span>{to ? `${to.icon} ${to.name}` : l.to}</span>
                  <span className="ws-badge">{l.label}</span>
                </div>
              );
            })}
          </div>

          {/* Above the conversation, at the right: the CareCraft name (shown only while the ⋯ menu is open), the ⋯ talk options, then its close X, or, once closed, a button to bring it back. */}
          <div ref={chatHead} className="ws-chat-head" data-hidden={setOpen} data-menu-open={moreOpen}>
            <span className="ws-chat-brand"><b>Care</b><i>Craft</i></span>
            {trip && fly === "closed" && (
              <button type="button" className="ws-more ws-chat-fly" onClick={() => setFlyAsk((n) => n + 1)} aria-label="Show the fly-through controls" title="Show the fly-through controls">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>
              </button>
            )}
            <div ref={moreBox} className="ws-more-wrap">
              <button type="button" className="ws-more" aria-expanded={moreOpen} aria-haspopup="menu" aria-label="More talk options" title="More" onClick={() => setMoreOpen(!moreOpen)}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2.2" /><circle cx="12" cy="12" r="2.2" /><circle cx="19" cy="12" r="2.2" /></svg>
              </button>
              {moreOpen && (
                <div className="ws-more-menu ws-glass" role="menu">
                  <button type="button" role="menuitemcheckbox" aria-checked={s.settings.handsFree} onClick={() => { settings({ handsFree: !s.settings.handsFree }); setMoreOpen(false); }}><MicIcon size={18} /> Hands-free{s.settings.handsFree && <span className="ws-more-on">On</span>}</button>
                  <button type="button" role="menuitemcheckbox" aria-checked={chatOpen} onClick={() => { if (!chatOpen && s.settings.chatHidden) settings({ chatHidden: false }); setChatOpen(!chatOpen); setMoreOpen(false); }}><span aria-hidden="true">💬</span> History{chatOpen && <span className="ws-more-on">On</span>}</button>
                  {s.settings.micSmall && !engineCircle && <button type="button" role="menuitem" onClick={() => { settings({ micSmall: false }); setMoreOpen(false); }}><span aria-hidden="true">⭕</span> Show talk circle</button>}
                  <button type="button" role="menuitem" onClick={() => { setInvolved(true); setMoreOpen(false); }}><span aria-hidden="true">🤝</span> Get Involved</button>
                </div>
              )}
            </div>
            {s.settings.chatHidden ? (
              <button type="button" className="ws-chat-show" onClick={() => settings({ chatHidden: false })} title="Show the conversation">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z" /></svg>
                My Chats
              </button>
            ) : (
              <button type="button" className="ws-chat-x" onClick={() => { setChatOpen(false); settings({ chatHidden: true }); }} aria-label="Close the conversation" title="Close the conversation">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            )}
          </div>
          <div ref={chatBox} className={`ws-chat${chatOpen ? " ws-glass" : ""}`} data-open={chatOpen} data-hidden={setOpen || s.settings.chatHidden} aria-live="polite" aria-label="Conversation">
            {chat.map((m, i) => <Bubble key={m.id} m={m} old={!chatOpen && i < chat.length - 3} />)}
            {live.thinking.length > 0 && (
              <div className="ws-bubble" style={{ ["--a" as string]: agentById(live.thinking[0])?.color ?? "#b8860b" }}>
                <p><Face id={live.thinking[0]} /><span className="ws-think"><i /><i /><i /></span></p>
              </div>
            )}
          </div>

          <div className="ws-toasts">
            {live.toasts.map((t) => <div key={t.id} className="ws-toast ws-glass" data-tone={t.tone}><span>{t.icon}</span>{t.text}</div>)}
          </div>

          {live.shop.view === "photo" && s.active.includes("shop") && <ShopPhoto s={s} live={live} d={d} />}

          {involved && (
            <div className="ws-asset-pop ws-involved ws-glass" role="dialog" aria-label="Get Involved" style={involvedDrag.style} onPointerDown={involvedDrag.onPointerDown}>
              <button type="button" className="ws-x ws-card-x" onClick={() => setInvolved(false)} aria-label="Close" title="Close">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></svg>
              </button>
              <div className="ws-asset-pop-head">
                <span aria-hidden="true">🤝</span>
                <div><b>Get Involved</b><small>Volunteer with the CareCraft World Builder</small></div>
              </div>
              <p>The CareCraft Buzz App is a talk-first world for older adults and the people who care for them.</p>
              <p>Join our senior interaction study using Senara World Builder</p>
              {/* Both links on one line; on a narrow screen the second moves down whole, never breaking inside a link. */}
              <div className="ws-row" style={{ marginTop: 14, flexWrap: "wrap" }}>
                <a className="ws-chip" style={{ whiteSpace: "nowrap" }} href="https://neighborhood.org/project/goals/#tab=goals&display=grid" target="_blank" rel="noopener noreferrer">🏘️ Explore Neighborhood Goals ↗</a>
                <a className="ws-chip" style={{ whiteSpace: "nowrap" }} href="https://dreamstudio.com/contact/" target="_blank" rel="noopener noreferrer">✉️ Contact DreamStudio ↗</a>
              </div>
            </div>
          )}

            {dictating && (
              <div className="ws-dictate ws-glass" role="status">
                {/* Closing stops dictation and clears the box, so nothing half-said is sent. */}
                <button type="button" className="ws-x ws-card-x" onClick={() => { stopDictation(); setText(""); }} aria-label="Stop dictation and close" title="Close">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></svg>
                </button>
                <b>Speak now</b>
                <span>Press the <kbd>🎤</kbd> dictation key, or <kbd>🌐 fn</kbd> twice, and talk. It sends when you pause.</span>
                <small>Dictation is turned on in System Settings → Keyboard. Tap the microphone again to stop.</small>
              </div>
            )}
            {!micSmall && (
              <button type="button" className="ws-mic-x" onClick={() => settings({ micSmall: true })} aria-label="Close the talk circle" title="Close the talk circle (talk with the microphone by “Talk to”)">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            )}
            <button type="button" className="ws-mic" data-on={live.listening || dictating} onPointerDown={() => diag.log("talk", "talk button pressed")} onClick={() => { chime(live.listening || dictating ? "stop" : "start"); startListen(); }} disabled={!canListen() && !dictating} aria-label={live.listening ? "Stop listening" : dictating ? "Stop dictation" : `Talk to ${targetName}`}>
              <svg className="ws-mic-level" viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r={44 + live.level * 6} fill="none" stroke="white" strokeOpacity={0.25 + live.level * 0.6} strokeWidth={2 + live.level * 6} />
              </svg>
              {live.listening || dictating ? (
                <svg viewBox="0 0 24 24" fill="white" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3" /></svg>
              ) : targetIcon ? (
                <span key={s.settings.target} className="ws-mic-face" aria-hidden="true">
                  {targetIcon}
                  <svg className="ws-mic-badge" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="white" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                </span>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="white" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              )}
              <span className="ws-mic-time" aria-label="Time">{now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}<span>{now.toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</span></span>
              <svg className="ws-mic-arc" viewBox="0 0 100 100" aria-hidden="true">
                <path id="ws-mic-arc-path" d="M -7.4 50 A 57.4 57.4 0 0 1 107.4 50" fill="none" />
                <text><textPath href="#ws-mic-arc-path" startOffset="50%" textAnchor="middle">{live.listening ? "Listening…" : dictating ? "Speak now" : "Tap to talk"}</textPath></text>
              </svg>
              <small>{live.listening ? "Listening…" : dictating ? "Speak now" : "Tap to talk"}</small>
            </button>
          <footer className="ws-dock">
            <div className="ws-suggest" aria-label="Ideas" data-hidden={s.settings.ideasHidden}>
              {/* Narrow, where the greeting is hidden, the info button is here instead, and the ideas slide out of it. */}
              <button type="button" className="ws-suggest-help" aria-pressed={ideasOut} onClick={toggleIdeas} aria-label={ideasOut ? "Hide ideas" : "Show ideas"} title={ideasOut ? "Hide ideas" : "Show ideas"}>
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 11v6" /><circle cx="12" cy="7.6" r="1.1" fill="currentColor" stroke="none" /></svg>
              </button>
              <div className="ws-suggest-items" data-hidden={s.settings.ideasHidden} aria-hidden={s.settings.ideasHidden || undefined}>
                {/* The track slides out of the arrow button and back into it; the box around it hides what is tucked away. */}
                <div className="ws-suggest-track">
                  {/* WorldSeasons Spring: from the garden into the six worlds (the last one visited), and back. */}
                  {d.spring && (
                    <button type="button" className="ws-suggest-season ws-suggest-world" tabIndex={s.settings.ideasHidden ? -1 : undefined} onClick={() => setTrip(trip ? null : { world: lastEpisode(d.spring!), from: null, tour: false })}>
                      <span aria-hidden="true">{trip ? "🏡" : "🌍"}</span>{trip ? "Back to the garden" : "Explore 5 worlds"}
                    </button>
                  )}
                  {suggestions.slice(cornerIdeas.length).map((p) => <button key={p} type="button" tabIndex={s.settings.ideasHidden ? -1 : undefined} onClick={() => void send(p, "text")}>“{p}”</button>)}
                </div>
              </div>
            </div>
            {s.settings.talkHidden ? (
              // Closed with its X: a small button in its place brings it back.
              <button type="button" className="ws-talk-show ws-glass" onClick={() => { settings({ talkHidden: false }); requestAnimationFrame(() => input.current?.focus()); }} title="Show the Talk to box">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="3" /><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8" /></svg>
                Talk to {routed === "all" ? "everyone" : targetName}
              </button>
            ) : (
            <div className="ws-talk ws-glass">
              <div className="ws-talk-head">
                {/* With the talk circle closed, its microphone sits here, before "Talk to". */}
                {micSmall && (
                  <button type="button" className="ws-talk-mic" data-on={live.listening || dictating} onPointerDown={() => diag.log("talk", "talk button pressed")} onClick={() => { chime(live.listening || dictating ? "stop" : "start"); startListen(); }} disabled={!canListen() && !dictating} aria-label={live.listening ? "Stop listening" : dictating ? "Stop dictation" : `Talk to ${targetName}`} title={live.listening ? "Stop listening" : "Tap to talk"}>
                    {live.listening || dictating ? (
                      <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="3" /></svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                    )}
                  </button>
                )}
                <span className="ws-talk-to">Talk to <b>{routed === "all" ? "everyone" : targetName}</b><small> – {targetRole}</small></span>
                <button type="button" className="ws-talk-x" onClick={() => settings({ talkHidden: true })} aria-label="Close the Talk to box" title="Close">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
                </button>
              </div>
              <form className="ws-compose" onSubmit={(e) => { e.preventDefault(); void send(text, "text"); }}>
                <input ref={input} data-dictating={dictating} className={`ws-input${live.listening ? " ws-interim" : ""}`} value={live.listening ? live.interim || "Listening…" : text} readOnly={live.listening}
                  onChange={(e) => setText(e.target.value)} placeholder={dictating ? "Speak now…" : `Say or type to ${targetName}… “a tall hot cocoa”, “plant three trees”`} aria-label={`Message ${targetName}`} />
                <button className="ws-send" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg></button>
              </form>
            </div>
            )}
          </footer>
        </div>
      </div>
    );
  };
}

/** Big Keys: the garden's own shortcuts, counted, and below them the keys every episode shares (keymap.js's key list), where
 *  WorldSeasons Spring has them. */
function ShortcutsLive({ s, hot, legend }: { s: State; hot: string | null; legend?: readonly { keys: string; does: string }[] }) {
  const total = Object.values(s.keys).reduce((a, b) => a + b, 0);
  return (
    <>
      <p className="ws-muted" style={{ marginTop: 0 }}>Press a key anywhere outside a text box. In the garden, 1 to 9 and 0 fly into the bungalow's rooms; with My Desktop's menu open, they open these.{total ? ` ${total} presses so far.` : ""}</p>
      <div className="ws-keys">
        {SHORTCUTS.map((k) => (
          <div key={k.key} className="ws-key" data-hot={hot === k.key}>
            <kbd>{k.key}</kbd>
            <b>{k.label}</b>
            {s.keys[k.key] ? <small className="ws-muted">{s.keys[k.key]}×</small> : null}
          </div>
        ))}
      </div>
      {legend?.length ? (
        <>
          <h4 className="ws-legend-head">Moving around, as in every episode</h4>
          <div className="ws-legend">
            {legend.map((r) => (
              <React.Fragment key={r.keys}><b>{r.keys}</b><span>{r.does.split("\n").map((t, i) => <React.Fragment key={i}>{i ? <br /> : null}{t}</React.Fragment>)}</span></React.Fragment>
            ))}
          </div>
        </>
      ) : null}
    </>
  );
}
