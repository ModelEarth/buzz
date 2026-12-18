// The garden's own copy of the navigation every episode has (project/goals/world/panels.js, bundled into WorldSeasons Spring by
// build-world.mjs and handed over in spring.shared): its icons right of WorldSeasons' tabs, and their panel. Episodes,
// Interaction (WorldSeasons' own tools, the ones the crew and Buzz agents run) and Goals; the garden's hotspots beside a
// floorplan of the yard, a click flying there and a double-click jumping; looking into the bungalow's rooms lifts its roof.
// It is the garden's Episodes menu where the shared panel is bundled; WorldSeasons without the episodes keeps its own.
import type { Spring, Trip } from "./episodes";
import type { Tools } from "./tools";
import type { WorldScene } from "./world";
import { BACK_PORCH, BEDS, CROSS_Z, DRIVE, GARAGE, GARDEN_WALK, HOUSE, OUTFLOW, PATIO, PATIO_WALK, POND, PORCH, PORCH_W, RILL, ROAD_X, STREAM, TOWERS, WALK } from "./world-land";

declare const __WS_GOALS_BASE__: string;

type View = { x: number; z: number; radius?: number; phi?: number; theta?: number; cut?: 0 | 1 | 2 | null };
type Spot = { name: string; short: string; kind: "to"; at: [number, number, number]; says: string; view: View };

/** What the number keys 1 to 9 and then 0 fly to (when no menu is open): the six rooms downstairs, each side of the
 *  upstairs, and the porches. */
export const ROOMS: Spot[] = [
  spot("Living room", "Living", -3.4, -8.2, "the living room, a coffee table set for checkers by the brick chimney's fireplace", { x: -3.2, z: -8.4, radius: 13, phi: 0.5, theta: -0.6, cut: 2 }),
  spot("Dining room", "Dining", -3.4, -13, "the dining room, a table for six by the fire", { x: -3.4, z: -13, radius: 12, phi: 0.35, theta: -0.9, cut: 2 }),
  spot("Kitchen", "Kitchen", -3.7, -17.4, "the kitchen at the back, its vintage-colored appliances each in the Shop", { x: -3.7, z: -17.4, radius: 13, phi: 0.5, theta: -2.5, cut: 2 }),
  spot("Study", "Study", 3.7, -8.2, "the study, with the garden's dashboard on its screen and a chair by the fire", { x: 3.6, z: -8.4, radius: 13, phi: 0.5, theta: 0.6, cut: 2 }),
  spot("Bedroom", "Bedroom", 3.7, -13, "the downstairs bedroom, with a fireplace and its own bathroom", { x: 3.7, z: -13, radius: 12, phi: 0.35, theta: 0.9, cut: 2 }),
  spot("Bathrooms and laundry", "Baths", 3.7, -17.4, "a bathroom with the washer and dryer off the hall, and the bedroom's clawfoot bath in the corner", { x: 3.6, z: -17.5, radius: 12, phi: 0.3, theta: 0.2, cut: 2 }),
  spot("Upstairs, west", "Up west", -3, -12.5, "the children's room, the sewing room and the art studio", { x: -3.2, z: -12.5, radius: 17, phi: 0.45, theta: -1.3, cut: 1 }),
  spot("Upstairs, east", "Up east", 3, -12.5, "the guest room, the reading and music room, and the two upstairs bathrooms", { x: 3.2, z: -12.5, radius: 17, phi: 0.45, theta: 1.3, cut: 1 }),
  spot("Screened porch", "Back porch", 0, -21.2, "the screened porch off the back hall, with a table and a sofa", { x: 0.4, z: -21.4, radius: 12.5, phi: 0.4, theta: 0.3, cut: 1 }),
  spot("Front porch", "Porch", 0, -3.4, "the deep front porch, with its rockers and swing", { x: 0, z: -3.6, radius: 11, phi: 1.2, theta: 0.12, cut: 0 }),
];
/** The upstairs rooms one by one, for the hotspots. */
const UPSTAIRS: Spot[] = [
  spot("Children's room", "Kids", -3.5, -8, "upstairs at the front: two beds, and a desk in the dormer", { x: -3.5, z: -8, radius: 12, phi: 0.5, theta: -0.7, cut: 1 }),
  spot("Sewing room", "Sewing", -3.2, -13, "upstairs in the center, by the fire: a sewing machine and a dress form", { x: -3.2, z: -13, radius: 11, phi: 0.35, theta: -0.9, cut: 1 }),
  spot("Art studio", "Art", -3.5, -17.4, "upstairs at the back: an easel in the dormer's light and a table of paints", { x: -3.5, z: -17.4, radius: 12, phi: 0.5, theta: -2.4, cut: 1 }),
  spot("Guest room", "Guest", 3.5, -8, "upstairs at the front: a double bed, and an armchair in the dormer", { x: 3.5, z: -8, radius: 12, phi: 0.5, theta: 0.7, cut: 1 }),
  spot("Reading and music room", "Music", 3.2, -13, "upstairs in the center, by the fire: an upright piano and books", { x: 3.2, z: -13, radius: 11, phi: 0.35, theta: 0.9, cut: 1 }),
  spot("Upstairs bathrooms", "Baths up", 3.5, -17.4, "upstairs at the back, two over the two below: a shower bath off the hall, and a clawfoot tub in the dormer reached from the music room", { x: 3.5, z: -17.4, radius: 12, phi: 0.5, theta: 2.4, cut: 1 }),
];
/** The places in the garden, as the episodes' hotspots.csv gives theirs, with the view each one flies to. */
const SPOTS: Spot[] = [
  ...ROOMS.slice(0, 6),
  ...UPSTAIRS,
  ...ROOMS.slice(8),
  spot("Garage and bot service", "Garage", GARAGE.x, GARAGE.z, "where the caretaker bots charge on their pads and are serviced", { x: GARAGE.x, z: GARAGE.z + 1, radius: 13, phi: 0.75, theta: 0.35, cut: 1 }),
  spot("Kitchen garden", "Beds", 0, 8.2, "24 raised beds of vegetables, flowers and herbs, either side of the middle path", { x: 0, z: 8.2, radius: 15, phi: 0.85, theta: 0.1 }),
  spot("Patio", "Patio", PATIO.x, PATIO.z, "the patio table under the oak, where the café's cups are set", { x: PATIO.x, z: PATIO.z, radius: 10, phi: 1.0, theta: 0.35 }),
  spot("Pond", "Pond", POND.x, POND.z, "the pond the streams fill, under the willow", { x: POND.x, z: POND.z, radius: 12, phi: 1.05, theta: -0.35 }),
  spot("Water from air unit", "Water", TOWERS[1].x, TOWERS[1].z, "an air-to-water unit, condensing water from the air for the beds", { x: TOWERS[1].x, z: TOWERS[1].z, radius: 8, phi: 1.1, theta: 0.3 }),
  spot("Water from Air trailer", "Trailer", 38.5, 26.5, "the air-to-water vehicle, parked down the drive", { x: 38.5, z: 26.5, radius: 13, phi: 1.1, theta: 0.6 }),
  spot("Mailbox and road", "Road", 43, 21.5, "where the long drive meets the road", { x: 43, z: 22, radius: 18, phi: 1.0, theta: 0.8 }),
  spot("Crossroads", "Crossing", ROAD_X, CROSS_Z, "the crossroads, with its stop sign", { x: ROAD_X, z: CROSS_Z, radius: 22, phi: 0.95, theta: 0.2 }),
];
/** Flies to one of the bungalow's rooms by its number key (1 to 9, then 0), and says which. */
export function goRoom(sc: WorldScene, key: string): Spot | null {
  const i = key === "0" ? 9 : Number(key) - 1, r = ROOMS[i];
  if (!r) return null;
  sc.view(r.view);
  return r;
}
function spot(name: string, short: string, x: number, z: number, says: string, view: View): Spot {
  return { name, short, kind: "to", at: [x, 0, z], says, view };
}

const PLAN_BOX = [-34, -30, 88, 64] as const;
/** The floorplan, in the garden's meters (east across, south down) as the episodes' floorplan.svg files are. */
function floorplan() {
  const line = (pts: readonly (readonly [number, number])[], w: number, c: string) => `<polyline points="${pts.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const rect = (x0: number, z0: number, w: number, d: number, c: string, extra = "") => `<rect x="${x0}" y="${z0}" width="${w}" height="${d}" fill="${c}" ${extra}/>`;
  const H = HOUSE, G = GARAGE, B = BACK_PORCH, [bx, bz, bw, bd] = PLAN_BOX, hx0 = H.x - H.w / 2, hz0 = H.z - H.d / 2;
  const wall = 'stroke="#5c6b5a" stroke-width=".3"';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${PLAN_BOX.join(" ")}">
${rect(bx, bz, bw, bd, "#6f8f4a")}
<ellipse cx="1" cy="-2" rx="22" ry="19" fill="#7fa457"/>
${line([[ROAD_X, bz], [ROAD_X, bz + bd]], 6, "#55585c")}${line([[bx, CROSS_Z], [bx + bw, CROSS_Z]], 6, "#55585c")}
${line(DRIVE, 3.2, "#c9bfa8")}${line(WALK, 1.4, "#ddd3bf")}${line(PATIO_WALK, 1.2, "#ddd3bf")}${line(GARDEN_WALK, 1.2, "#ddd3bf")}
${line(STREAM, 0.9, "#5aa6d6")}${line(OUTFLOW, 1.1, "#5aa6d6")}${line(RILL, 0.6, "#5aa6d6")}
<circle cx="${POND.x}" cy="${POND.z}" r="${POND.r}" fill="#4f9ccc"/>
<circle cx="${PATIO.x}" cy="${PATIO.z}" r="${PATIO.r}" fill="#d9cdb4"/>
${BEDS.map(([x0, x1, z0, z1]) => rect(x0, z0, x1 - x0, z1 - z0, "#6b4a2e")).join("")}
${rect(hx0, hz0, H.w, H.d, "#e9e2d2", 'stroke="#5c6b5a" stroke-width=".4"')}
${rect(-PORCH_W / 2, H.front, PORCH_W, PORCH, "#d5cbb6", wall)}
${rect(B.x0, hz0 - B.d, B.x1 - B.x0, B.d, "#cfd6cf", wall)}
<path d="M-0.8 ${hz0}V-10.6M-2.06 -10.6V-7.4M-2.06 -5.9V${H.front}M1.3 ${hz0}V${H.front}M${hx0} -10.6H-5.44M-4.45 -10.6H-1.805M-1.055 -10.6H-0.4M0.9 -10.6H${hx0 + H.w}M${hx0} -15.4H-6.05M-5.15 -15.4H-0.8M1.3 -15.4H${hx0 + H.w}M4 ${hz0}V-15.4" ${wall}/>
${[-1, 1].map((s) => rect(s * 2.8 - 0.98, -11.1, 1.96, 1.0, "#b5523c")).join("")}
${rect(G.x - G.w / 2, G.z - G.d / 2, G.w, G.d, "#e2d8c4", 'stroke="#5c6b5a" stroke-width=".4"')}
${TOWERS.map((t) => rect(t.x - 0.6, t.z - 0.5, 1.2, 1, "#f2f0ea", 'stroke="#3f8fb8" stroke-width=".3"')).join("")}
${rect(36.6, 25.4, 3.8, 2.2, "#f2f0ea", 'stroke="#3f8fb8" stroke-width=".4" transform="rotate(-20 38.5 26.5)"')}
</svg>`;
}

/** The world/panels.js export, as build-world.mjs bundles it. */
export type WorldPanels = (o: Record<string, unknown>) => { tool(t: Record<string, unknown>, label?: string): void; show(n: string, t?: string): void; hide(): void; refresh?(): void; say(t: string): void };

/** Puts the shared icons and panel in the garden's view. Returns what takes them away again. */
export function mountHomeNav(stage: HTMLElement, sc: WorldScene, spring: Spring, tools: Tools, onTrip: (t: Trip) => void): () => void {
  const shared = spring.shared;
  if (!shared) return () => {};
  const BASE = __WS_GOALS_BASE__;
  const files: Record<string, string> = { ...(spring.homeFiles ?? {}), "/ws-home/floorplan.svg": floorplan() };
  for (const g of spring.goals) files[`/project/goals/world/img/icons/${g.key}.svg`] = g.icon;
  for (const id of spring.order) files[`/ws-home/episode-${id}.svg`] = spring.episodes[id].icon;
  // What the panel fetches from BASE is answered from these, as nav.js does in each episode.
  const realFetch = window.fetch;
  const TYPES: Record<string, string> = { csv: "text/csv", svg: "image/svg+xml", css: "text/css" };
  const ourFetch = function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url;
    if (url && url.startsWith(BASE)) {
      const p = url.slice(BASE.length).split(/[?#]/)[0], text = files[p];
      if (text == null) return Promise.resolve(new Response("Not in WorldSeasons Spring: " + p, { status: 404 }));
      return Promise.resolve(new Response(text, { headers: { "content-type": TYPES[p.split(".").pop() ?? ""] ?? "text/plain" } }));
    }
    return realFetch.call(window, input, init);
  } as typeof window.fetch;
  window.fetch = ourFetch;

  // The episodes, for its Episodes tab; going to one is WorldSeasons' own trip there, with its iris.
  const w = window as unknown as { GoalsEpisodes?: unknown };
  const before = w.GoalsEpisodes;
  w.GoalsEpisodes = {
    list: spring.order.map((id) => { const e = spring.episodes[id]; return { story: id, title: e.title, line: e.line, goal: e.goal, name: e.name, color: e.color, icon: `${BASE}/ws-home/episode-${id}.svg` }; }),
    here: null,
    site: spring.site,
    go: (story: string, from?: string) => { if (spring.worlds[story]) onTrip({ world: story, from: from && spring.worlds[from] ? from : null, tour: false }); },
    tour: { on: false, set: (on: boolean) => { if (on) onTrip({ world: spring.order[0], from: null, tour: true }); } },
    attach() {},
  };

  // Flying to a hotspot is the camera's view of it; jumping is the same view at once.
  const find = (name: string) => SPOTS.find((s) => s.name === name);
  const flight = {
    on: false,
    hotspot: null as Spot | null,
    visit(name: string) { const s = find(name); if (!s) return false; sc.view(s.view); flight.on = true; flight.hotspot = s; return true; },
    jump(name: string) { const s = find(name); if (!s) return false; sc.view(s.view, true); flight.on = true; flight.hotspot = s; return true; },
    jumpTo(x: number, z: number) { sc.view({ x, z, radius: 12, phi: 1.05 }, true); flight.on = false; flight.hotspot = null; return true; },
  };

  const panels = shared.worldPanels({
    fullscreen: stage, world: "garden", title: "The garden", flight, camera: () => sc.pose(), hotspots: SPOTS,
    plan: `${BASE}/ws-home/floorplan.svg`, assets: null, episodes: "garden", found: [],
  });
  // Its Interaction tab: WorldSeasons' tools, the same ones the crew and Buzz agents call.
  for (const t of tools.defs) panels.tool({ name: t.name, description: t.description, inputSchema: t.inputSchema, execute: (input: Record<string, unknown>) => tools.run(t.name, input ?? {}, "me") }, `${t.icon} ${t.title}`);

  // A goal's square, or anything else under BASE: its episode, or the site in a new tab, as in the episodes.
  const click = (e: MouseEvent) => {
    const a = (e.target as Element).closest?.("a[href]") as HTMLAnchorElement | null;
    if (!a || !a.href.startsWith(BASE) || !stage.contains(a)) return;
    e.preventDefault();
    const goal = /\/world\/([^/]+)\/?$/.exec(a.href)?.[1];
    const g = goal ? spring.goals.find((x) => x.key === goal) : undefined;
    if (g?.story && spring.worlds[g.story]) onTrip({ world: g.story, from: null, tour: false });
    else window.open(spring.site + a.href.slice(BASE.length), "_blank", "noopener");
  };
  document.addEventListener("click", click, true);

  // Right of WorldSeasons' tabs, centered on them, as in the episodes (src/episodes.tsx measure).
  const root = stage.closest<HTMLElement>(".ws-root");
  const place = () => {
    if (!root) return;
    const tabs = [...root.querySelectorAll<HTMLElement>(".ws-tabs > *")].filter((el) => el.getClientRects().length && !el.classList.contains("ws-episodes-btn")).map((el) => el.getBoundingClientRect());
    const f = stage.getBoundingClientRect();
    if (!tabs.length) return;
    const right = Math.max(...tabs.map((r) => r.right)), top = Math.min(...tabs.map((r) => r.top)), bottom = Math.max(...tabs.map((r) => r.bottom));
    stage.style.setProperty("--ws-icons-left", `${Math.round(right - f.left + 6)}px`);
    stage.style.setProperty("--ws-icons-top", `${Math.round(top - f.top + (bottom - top - 50) / 2)}px`);
    // The panel: below the icons, short of the conversation column; where that leaves it under 560px, it starts further left.
    const chat = root.querySelector<HTMLElement>(".ws-chat");
    const iconsLeft = Math.round(right - f.left + 6);
    const end = chat?.getClientRects().length ? Math.round(chat.getBoundingClientRect().left - f.left - 16) : Math.round(f.width - 16);
    const left = Math.max(16, Math.min(iconsLeft, end - 560));
    stage.style.setProperty("--ws-panel-left", `${left}px`);
    stage.style.setProperty("--ws-panel-w", `${Math.max(320, end - left)}px`);
  };
  place();
  const ro = new ResizeObserver(place);
  ro.observe(stage);
  const tabsEl = root?.querySelector(".ws-tabs");
  if (tabsEl) ro.observe(tabsEl);
  const t = setInterval(place, 1000);

  return () => {
    clearInterval(t);
    ro.disconnect();
    document.removeEventListener("click", click, true);
    if (window.fetch === ourFetch) window.fetch = realFetch;
    w.GoalsEpisodes = before;
    panels.hide();
    stage.querySelector(":scope > .talk-circle-topleft")?.remove();
    stage.querySelector(":scope > #worldPanel")?.remove();
  };
}

/** Its places in the garden's view: the icons right of the tabs, the panel below them, short of the conversation. */
export const HOME_NAV_CSS = `
.ws-root #fullscreen > .talk-circle-topleft { position: absolute; z-index: 11; top: var(--ws-icons-top, 18px); left: var(--ws-icons-left, 520px); display: flex; gap: 0; pointer-events: none; }
.ws-root #fullscreen > .talk-circle-topleft > #worldIcons > * { pointer-events: auto; }
.ws-root #fullscreen > #worldPanel { position: absolute; z-index: 12; top: calc(var(--ws-icons-top, 18px) + 56px); left: var(--ws-panel-left, 520px); width: min(var(--wp-max, 820px), var(--ws-panel-w, 600px)); }
.ws-root #fullscreen > #worldPanel[data-section=commands] { --wp-max: 400px; }
.ws-root #fullscreen > #worldPanel[data-tab=goals] { --wp-max: 660px; }
.ws-root:has(#fullscreen > .talk-circle-topleft #worldIcons) .ws-episodes-btn { display: none; }
@media (max-width: 820px) { .ws-root #fullscreen > .talk-circle-topleft { top: 70px; left: 12px; } .ws-root #fullscreen > #worldPanel { top: 126px; left: 12px; width: calc(100% - 24px); } }
`;
