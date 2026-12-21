import type { ModuleId, WorldKind } from "./catalog";
import { seasonOf, type Season } from "./seasons";

/** `variant`: which one of a kind, such as a bot's animal ("tortoise"). */
export type WorldObject = Readonly<{ id: string; kind: WorldKind; x: number; z: number; r: number; by: string; at: number; color?: string; variant?: string }>;
export type OrderStatus = "awaiting" | "preparing" | "ready" | "delivered" | "ordered" | "declined";
export type Order = Readonly<{
  id: string;
  kind: "drink" | "product";
  ref: string;
  title: string;
  detail: string;
  icon: string;
  price: number;
  qty: number;
  color?: string;
  status: OrderStatus;
  by: string;
  at: number;
}>;
export type Note = Readonly<{ id: string; text: string; at: number; by: string; shared: boolean; auto?: boolean }>;
export type ChatMsg = Readonly<{ id: string; from: string; text: string; at: number; to?: string; via?: "voice" | "text"; buzz?: boolean }>;
export type CareMsg = Readonly<{ id: string; from: "me" | "caregiver" | "cal"; text: string; at: number; image?: string; kind?: "ok" | "call" | "help" | "message" | "photo" | "approval" }>;
export type ToolLog = Readonly<{ id: string; tool: string; args: unknown; by: string; at: number; ok: boolean; result: string }>;
export type Moment = Readonly<{ id: string; src: string; at: number; caption: string; shared: boolean }>;
export type Mood = Readonly<{ at: number; mood: string; score: number }>;
export type Task = Readonly<{ id: string; text: string; done: boolean }>;

export type State = Readonly<{
  v: 1;
  season: Season;
  active: readonly ModuleId[];
  goals: readonly string[];
  world: readonly WorldObject[];
  orders: readonly Order[];
  notes: readonly Note[];
  cups: Readonly<{ goal: number; log: readonly number[] }>;
  moods: readonly Mood[];
  chat: readonly ChatMsg[];
  care: Readonly<{ name: string; relation: string; thread: readonly CareMsg[]; demoReplies: boolean }>;
  allowed: Readonly<Record<string, boolean>>;
  toolLog: readonly ToolLog[];
  keys: Readonly<Record<string, number>>;
  moments: readonly Moment[];
  tasks: readonly Task[];
  /** `mode`: "auto" follows the system's light or dark appearance until the person picks Day or Night. */
  settings: Readonly<{ textScale: number; speak: boolean; handsFree: boolean; rate: number; panel: boolean; target: string; tour: boolean; mode: "auto" | "light" | "dark"; /** The talk circle closed down to the small talk button in the corner. */ micSmall: boolean; /** The Good Evening greeting closed to its season icon, which brings it back. */ helloHidden: boolean; /** The conversation in the right column closed with its X. */ chatHidden: boolean; /** The idea buttons put away with the info button (the first two stay beside the season icon while the greeting is closed). Always put away at each load. */ ideasHidden: boolean; /** The agents column minimized to one circle, the one you're talking to. */ agentsHidden: boolean; /** My Desktop as the Garden Store POS (shoppers, merchants and crews) or CareCraft for Seniors. */ persona?: "store" | "care"; /** How My Desktop lists the plugins. */ listView?: "rows" | "tiles" | "icons"; /** Plugins that are on listed first. */ listOnFirst?: boolean; /** The buttons after My Desktop folded away by the arrow beside it, as it was left. */ tabsHidden?: boolean; /** The Talk to box (.ws-talk) closed with its X, to a small button that brings it back. */ talkHidden?: boolean; /** The garden's contrast, 0.5 to 1.5 (1 as the seasons are set; left out, CONTRAST): how much soft light from the sky fills the shadows, less as it rises. */ contrast?: number }>;
}>;

/** The garden's contrast until it's moved in Settings: a little stronger than the seasons are set. */
export const CONTRAST = 1.15;

/** Where the state is saved. WorldSeasons Spring (build-world.mjs) saves its own, under "worldseasons-spring.v1". */
const KEY = "worldseasons.v1";

export const DEFAULT: State = {
  v: 1,
  season: seasonOf(),
  active: ["world", "cafe", "caregiver"],
  goals: ["build", "drink", "checkin"],
  world: [],
  orders: [],
  notes: [],
  cups: { goal: 8, log: [] },
  moods: [],
  chat: [],
  care: { name: "James", relation: "son", thread: [], demoReplies: true },
  allowed: {},
  toolLog: [],
  keys: {},
  moments: [],
  tasks: [],
  settings: { textScale: 1, speak: true, handsFree: false, rate: 1, panel: false, target: "all", tour: true, mode: "auto", micSmall: false, helloHidden: false, chatHidden: false, ideasHidden: true, agentsHidden: false, persona: "store" },
};

export type Toast = Readonly<{ id: string; icon: string; text: string; tone?: "good" | "warn" | "info"; at: number }>;
export type Link = Readonly<{ id: string; from: string; to: string; label: string; at: number }>;
/** What is happening now and isn't kept: who is talking, toasts, and the links one plugin just made to another. */
export type Live = Readonly<{
  toasts: readonly Toast[];
  links: readonly Link[];
  speaking: string | null;
  thinking: readonly string[];
  listening: boolean;
  interim: string;
  level: number;
  bridge: "unknown" | "online" | "offline";
  buzzAgents: readonly Readonly<{ key: string; pubkey: string; name: string; picture?: string }>[];
  buzzTools: boolean;
  /** The person signed in to Buzz, from their profile; null outside Buzz or before it loads. */
  me: Readonly<{ name: string; picture?: string }> | null;
  placing: WorldKind | null;
  focus: ModuleId | null;
  /** The Shop card's layout (grid, rows, or one item full screen), the item shown full screen, and the cart. */
  shop: Readonly<{ view: "grid" | "rows" | "photo"; back: "grid" | "rows"; index: number; cart: Readonly<Record<string, number>> }>;
}>;

const LIVE: Live = {
  toasts: [], links: [], speaking: null, thinking: [], listening: false, interim: "", level: 0,
  bridge: "unknown", buzzAgents: [], buzzTools: false, me: null, placing: null, focus: null,
  shop: { view: "grid", back: "grid", index: 0, cart: {} },
};

let counter = 0;
export const uid = (prefix = "id") => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

function load(key: string): State {
  try {
    const raw = globalThis.localStorage?.getItem(key);
    if (!raw) return DEFAULT;
    const saved = JSON.parse(raw) as Partial<State>;
    if (saved.v !== 1) return DEFAULT;
    return {
      ...DEFAULT,
      ...saved,
      care: { ...DEFAULT.care, ...saved.care, ...(saved.care?.name === "Maria" && saved.care.relation === "daughter" ? { name: "James", relation: "son" } : null) },
      cups: { ...DEFAULT.cups, ...saved.cups },
      settings: { ...DEFAULT.settings, ...saved.settings, ideasHidden: true },
    } as State;
  } catch {
    return DEFAULT;
  }
}

export type Store = ReturnType<typeof createStore>;

/** How every visit starts, whatever was left open last time: the agents column minimized to the one you're talking to, the
 *  greeting closed to its season icon, the idea buttons put away behind their ? button, and the talk circle in the middle
 *  closed down to the small talk button. Each opens again as before. */
const ON_LOAD = { agentsHidden: true, helloHidden: true, ideasHidden: true, micSmall: true } as const;

export function createStore(key = KEY) {
  let state = load(key);
  state = { ...state, settings: { ...state.settings, ...ON_LOAD } };
  let live = LIVE;
  const listeners = new Set<() => void>();
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  const notify = () => listeners.forEach((l) => l());

  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try {
        const kept: State = {
          ...state,
          chat: state.chat.slice(-60),
          toolLog: state.toolLog.slice(-60),
          care: { ...state.care, thread: state.care.thread.slice(-60) },
          moments: state.moments.slice(-8),
        };
        globalThis.localStorage?.setItem(key, JSON.stringify(kept));
      } catch {
        /* storage full or unavailable: keep going in memory */
      }
    }, 250);
  };

  const store = {
    get: () => state,
    live: () => live,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    update(fn: (s: State) => Partial<State>) {
      state = { ...state, ...fn(state) };
      save();
      notify();
    },
    setLive(fn: (l: Live) => Partial<Live>) {
      live = { ...live, ...fn(live) };
      notify();
    },
    toast(icon: string, text: string, tone: Toast["tone"] = "info") {
      const t: Toast = { id: uid("t"), icon, text, tone, at: Date.now() };
      store.setLive((l) => ({ toasts: [...l.toasts.slice(-3), t] }));
      setTimeout(() => store.setLive((l) => ({ toasts: l.toasts.filter((x) => x.id !== t.id) })), 5200);
    },
    /** Shows one plugin handing something to another, as a pulse on the interaction ribbon. */
    link(from: string, to: string, label: string) {
      const k: Link = { id: uid("l"), from, to, label, at: Date.now() };
      store.setLive((l) => ({ links: [...l.links.slice(-5), k] }));
      setTimeout(() => store.setLive((l) => ({ links: l.links.filter((x) => x.id !== k.id) })), 6500);
    },
    reset() {
      state = { ...DEFAULT, season: state.season };
      save();
      notify();
    },
  };
  return store;
}
