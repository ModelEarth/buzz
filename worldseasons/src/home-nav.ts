// The garden's own copy of the navigation every episode has (project/goals/world/panels.js, bundled into WorldSeasons Spring by
// build-world.mjs and handed over in spring.shared): its icons right of WorldSeasons' tabs, and their panel. Episodes,
// Interaction (WorldSeasons' own tools, the ones the crew and Buzz agents run) and Goals; the garden's hotspots beside a
// floorplan of the yard, a click flying there and a double-click jumping; looking into the bungalow's rooms lifts its roof.
// It is the garden's Episodes menu where the shared panel is bundled; WorldSeasons without the episodes keeps its own.
import type { Spring, Trip } from "./episodes";
import type { Tools } from "./tools";
import type { View, WorldScene } from "./world";
import { BACK_PORCH, BEDS, BORDERS, CROSS_Z, DOCK, GARAGE, GARDEN_WALK, HOUSE, LAKE_Y, LANE_N, LANE_W, OUTFLOW, PATIO, PATIO_WALK, POND, PORCH, PORCH_W, RILL, ROAD_X, STREAM, TOWERS, TRAMPOLINE, WALK, drivePath, groundZones, heightAt } from "./world-land";
import { BENCH_SPOTS, LAMP_SPOTS } from "./world-home";
import { treePlan } from "./world-nature";

declare const __WS_GOALS_BASE__: string;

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
  spot("Front porch", "Porch", 0, -3.4, "the deep front porch, with its rockers and swing", { x: 0, z: -3.6, radius: 14, phi: 1.42, theta: 0.12, cut: 0 }),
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
  spot("Crossroads", "Crossing", ROAD_X, CROSS_Z, "the crossroads, where the gravel lane crosses the paved road at a stop sign", { x: ROAD_X, z: CROSS_Z, radius: 22, phi: 0.95, theta: 0.2 }),
  spot("Lake dock", "Dock", DOCK.x, (DOCK.z0 + DOCK.z1) / 2, "the dock where the gravel lane meets the lake, with a rowboat tied alongside", { x: DOCK.x + 0.8, z: (DOCK.z0 + DOCK.z1) / 2 + 2, radius: 16, phi: 1.12, theta: 2.35, y: LAKE_Y + 1.2 }),
];
/** Flies to one of the bungalow's rooms by its number key (1 to 9, then 0), and returns which. */
export function goRoom(sc: WorldScene, key: string): Spot | null {
  const i = key === "0" ? 9 : Number(key) - 1, r = ROOMS[i];
  if (!r) return null;
  sc.view(r.view);
  return r;
}
function spot(name: string, short: string, x: number, z: number, says: string, view: View): Spot {
  return { name, short, kind: "to", at: [x, 0, z], says, view };
}

// The plan's view of the garden, in meters: west to east, north (the wooded hill behind the house) to south (the valley)
const PLAN_BOX = [-34, -36, 88, 70] as const;
const PX = 4; // the ground image's pixels to a meter
type RGB = readonly [number, number, number];
/** The ground, as the garden's own ground is (world-land.ts groundZones): lawn (mown, and drier in places), meadow, the woods,
 *  gravel, flagstones, the beds' soil and rock, shaded by the lay of the land, lit from the northwest. A JPEG data URL. */
function groundImage() {
  const [bx, bz, bw, bd] = PLAN_BOX, W = bw * PX, H = bd * PX, W2 = W + 2;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  if (!g) return "";
  const hs = new Float32Array(W2 * (H + 2)); // heights, a pixel past each edge, for the shading
  for (let j = 0; j < H + 2; j++) for (let i = 0; i < W2; i++) hs[j * W2 + i] = heightAt(bx + (i - 0.5) / PX, bz + (j - 0.5) / PX);
  const C: Record<string, RGB> = { lawn: [112, 156, 74], dry: [146, 164, 88], meadow: [162, 168, 102], gravel: [216, 205, 180], soil: [108, 80, 54], paving: [210, 200, 180], forest: [62, 100, 56], rock: [150, 146, 136] };
  const img = g.createImageData(W, H), px = img.data;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = bx + (i + 0.5) / PX, z = bz + (j + 0.5) / PX, k = (j + 1) * W2 + i + 1;
    const q = groundZones(x, z, hs[k]);
    const mown = 1 + 0.035 * Math.sign(Math.sin(x * 0.62 + z * 0.08)); // the mower's passes, faintly
    const lawn = C.lawn.map((v, n) => (v + (C.dry[n] - v) * q.dry * 0.6) * mown);
    // the slope, in meters a meter: ground facing northwest is lighter, southeast darker
    const sx = (hs[k + 1] - hs[k - 1]) * PX / 2, sz = (hs[k + W2] - hs[k - W2]) * PX / 2;
    const shade = Math.max(0.78, Math.min(1.2, 1 + (sx + sz) * 0.55)) * (0.97 + ((((i * 73856093) ^ (j * 19349663)) >>> 0) % 61) / 1000);
    for (let n = 0; n < 3; n++) {
      const v = lawn[n] * q.lawn + C.meadow[n] * q.meadow + C.gravel[n] * q.gravel + C.soil[n] * q.soil + C.paving[n] * q.paving + C.forest[n] * q.forest + C.rock[n] * q.rock;
      px[(j * W + i) * 4 + n] = Math.max(0, Math.min(255, v * shade));
    }
    px[(j * W + i) * 4 + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** The floorplan, in the garden's meters (east across, south down) as the episodes' floorplan.svg files are: the ground under
 *  what's built and planted on it, drawn as the garden has it (world-land.ts, world-home.ts, world-nature.ts). */
function floorplan() {
  const f = (n: number) => +n.toFixed(2);
  const pts = (l: readonly (readonly [number, number])[]) => l.map((p) => `${f(p[0])},${f(p[1])}`).join(" ");
  const line = (l: readonly (readonly [number, number])[], w: number, c: string, extra = "") => `<polyline points="${pts(l)}" fill="none" stroke="${c}" stroke-width="${w}"${extra.includes("stroke-linecap") ? "" : ' stroke-linecap="round"'} stroke-linejoin="round" ${extra}/>`;
  const rect = (x0: number, z0: number, w: number, d: number, c: string, extra = "") => `<rect x="${f(x0)}" y="${f(z0)}" width="${f(w)}" height="${f(d)}" fill="${c}" ${extra}/>`;
  const circle = (x: number, z: number, r: number, c: string, extra = "") => `<circle cx="${f(x)}" cy="${f(z)}" r="${f(r)}" fill="${c}" ${extra}/>`;
  const H = HOUSE, G = GARAGE, B = BACK_PORCH, [bx, bz, bw, bd] = PLAN_BOX, hx0 = H.x - H.w / 2, hz0 = H.z - H.d / 2, hx1 = hx0 + H.w;
  const inBox = (x: number, z: number, m = 4) => x > bx - m && x < bx + bw + m && z > bz - m && z < bz + bd + m;
  const out: string[] = [];
  // The ground
  out.push(`<image x="${bx}" y="${bz}" width="${bw}" height="${bd}" preserveAspectRatio="none" href="${groundImage()}"/>`);
  // The gravel lane, from its rounded north end on down past the plan's edge to the lake
  out.push(line([[ROAD_X, LANE_N], [ROAD_X, bz + bd + 2]], LANE_W + 0.3, "#b5a78a"), line([[ROAD_X, LANE_N], [ROAD_X, bz + bd + 2]], LANE_W - 0.1, "#dacfb6"));
  // The paved road across it: asphalt, its edge lines and a dashed middle
  {
    const a = [bx - 2, CROSS_Z] as const, b = [bx + bw + 2, CROSS_Z] as const;
    out.push(line([a, b], 6, "#5d6267"));
    for (const s of [-2.6, 2.6]) out.push(line([[a[0], a[1] + s], [b[0], b[1] + s]], 0.14, "#e9ecef"));
    out.push(line([a, b], 0.16, "#f2d16b", 'stroke-dasharray="2 2" stroke-linecap="butt"'));
  }
  // The drive's gravel, its apron before the garage, and the flagstone walks and aprons
  const drive = drivePath(0.5);
  out.push(line(drive, 3.7, "#b5a78a"), line(drive, 3.3, "#dacfb6"));
  out.push(rect(G.x - 3.6, G.z + G.d / 2 - 0.2, 7.2, 3.2, "#dacfb6", 'stroke="#b5a78a" stroke-width=".2"'));
  for (const [l, w] of [[WALK, 1.5], [PATIO_WALK, 1.2], [GARDEN_WALK, 1.2]] as const) out.push(line(l, w + 0.2, "#bdb19a"), line(l, w, "#e4dbc8"));
  out.push(rect(-1.7, -1.4, 3.4, 1.8, "#e4dbc8", 'stroke="#bdb19a" stroke-width=".12"'));
  out.push(circle(PATIO.x, PATIO.z, PATIO.r + 0.12, "#bdb19a"), circle(PATIO.x, PATIO.z, PATIO.r, "#e4dbc8"));
  for (const r of [0.9, 1.8, 2.5]) out.push(circle(PATIO.x, PATIO.z, r, "none", 'stroke="#cfc4ae" stroke-width=".08"'));
  out.push(circle(PATIO.x, PATIO.z, 0.75, "#8a6a4a", 'stroke="#5a4430" stroke-width=".1"')); // its table
  // The stream, its outflow and the rill from the air unit: a muddy bank, the water, and its light
  for (const [l, w] of [[STREAM, 0.9], [OUTFLOW, 1.1], [RILL, 0.6]] as const) out.push(line(l, w + 0.5, "#6e5a40"), line(l, w, "#3f8fc6"), line(l, w * 0.35, "#94cdef", 'opacity=".75"'));
  out.push(circle(POND.x, POND.z, POND.r + 0.35, "#6e5a40"), circle(POND.x, POND.z, POND.r, "#3f8fc6"), circle(POND.x - 0.4, POND.z - 0.4, POND.r * 0.55, "#76b9e6", 'opacity=".6"'));
  for (const [dx, dz, r] of [[0.9, 0.7, 0.32], [1.4, -0.3, 0.26], [-0.6, 1.3, 0.3]] as const) out.push(circle(POND.x + dx, POND.z + dz, r, "#5d9b4a")); // lily pads
  // The kitchen garden's raised beds, their rows of plants, and the flower borders
  BEDS.forEach(([x0, x1, z0, z1], n) => {
    out.push(rect(x0, z0, x1 - x0, z1 - z0, "#6b4a2e", 'stroke="#8a6440" stroke-width=".14" rx=".08"'));
    const greens = ["#7fbf4d", "#5f9e3d", "#9ccc5a", "#4f8a3a"];
    for (const cx of [x0 + 0.33, x1 - 0.33]) for (let z = z0 + 0.3; z < z1 - 0.15; z += 0.4) out.push(circle(cx, z, 0.16, greens[(n + Math.round(z * 3)) % 4]));
  });
  BORDERS.forEach(([x0, x1, z0, z1], n) => {
    out.push(rect(x0, z0, x1 - x0, z1 - z0, "#6e5038", 'rx=".2"'));
    const blooms = ["#e07a9a", "#f2c14e", "#9b7fd1", "#f5f1e8"];
    let k = n;
    for (let x = x0 + 0.25; x < x1 - 0.1; x += 0.45) for (let z = z0 + 0.25; z < z1 - 0.1; z += 0.45) out.push(circle(x + ((k * 7) % 3) * 0.05, z, 0.17, blooms[k++ % 4]));
  });
  // The trampoline
  const T = TRAMPOLINE;
  out.push(circle(T.x + 0.3, T.z + 0.4, T.r, "rgba(20,30,15,.25)"), circle(T.x, T.z, T.r, "#2c313a"), circle(T.x, T.z, T.r * 0.82, "#3b4452", 'stroke="#4aa3df" stroke-width=".22"'));
  // The bungalow: its shadow, floor and walls, the front porch (with its posts and steps) and the screened back porch, and
  // the two chimneys
  out.push(rect(hx0 + 0.6, hz0 - B.d + 0.8, H.w, H.d + B.d + PORCH, "rgba(20,30,15,.28)", 'rx=".3"'));
  out.push(rect(hx0, hz0, H.w, H.d, "#f1ebdf", 'stroke="#3e4a3d" stroke-width=".45"'));
  out.push(`<path d="M-0.8 ${hz0}V-10.6M-2.06 -10.6V-7.4M-2.06 -5.9V${H.front}M1.3 ${hz0}V${H.front}M${hx0} -10.6H-5.44M-4.45 -10.6H-1.805M-1.055 -10.6H-0.4M0.9 -10.6H${hx1}M${hx0} -15.4H-6.05M-5.15 -15.4H-0.8M1.3 -15.4H${hx1}M4 ${hz0}V-15.4" fill="none" stroke="#5c6b5a" stroke-width=".25"/>`);
  out.push(rect(-PORCH_W / 2, H.front, PORCH_W, PORCH, "#ddd2bc", 'stroke="#5c6b5a" stroke-width=".25"'));
  for (const x of [-PORCH_W / 2 + 0.25, -1.6, 1.6, PORCH_W / 2 - 0.25]) out.push(rect(x - 0.18, H.front + PORCH - 0.43, 0.36, 0.36, "#8a7a62"));
  for (let k = 0; k < 3; k++) out.push(rect(-1.2, H.front + PORCH + k * 0.3, 2.4, 0.3, k % 2 ? "#cfc4ae" : "#ddd2bc", 'stroke="#a89c84" stroke-width=".05"'));
  out.push(rect(B.x0, hz0 - B.d, B.x1 - B.x0, B.d, "#cfd6cf", 'stroke="#5c6b5a" stroke-width=".25" stroke-dasharray=".35 .2"'));
  for (const sx of [-1, 1]) out.push(rect(sx * 2.8 - 0.98, -11.1, 1.96, 1.0, "#b5523c", 'stroke="#7a3426" stroke-width=".1"'));
  // The garage: its shadow, floor and walls, the bot service bays, and its door on the drive
  out.push(rect(G.x - G.w / 2 + 0.6, G.z - G.d / 2 + 0.8, G.w, G.d, "rgba(20,30,15,.28)", 'rx=".2"'));
  out.push(rect(G.x - G.w / 2, G.z - G.d / 2, G.w, G.d, "#e6ddca", 'stroke="#3e4a3d" stroke-width=".45"'));
  out.push(line([[G.x, G.z - G.d / 2 + 0.6], [G.x, G.z + G.d / 2 - 0.6]], 0.08, "#9a8e78", 'stroke-dasharray=".5 .35"'));
  out.push(line([[G.x - G.w / 2 + 0.6, G.z + G.d / 2], [G.x + G.w / 2 - 0.6, G.z + G.d / 2]], 0.4, "#8b7b5e", 'stroke-linecap="butt"'));
  // The water-from-air units and the Air trailer by the road
  for (const t of TOWERS) out.push(rect(t.x - 0.6, t.z - 0.5, 1.2, 1, "#f2f0ea", 'stroke="#3f8fb8" stroke-width=".3"'));
  out.push(rect(36.6, 25.4, 3.8, 2.2, "#f2f0ea", 'stroke="#3f8fb8" stroke-width=".4" transform="rotate(-20 38.5 26.5)"'));
  // The benches and the lantern posts
  for (const [x, z, ry] of BENCH_SPOTS) out.push(rect(-0.8, -0.24, 1.6, 0.48, "#8a5a34", `stroke="#4a3020" stroke-width=".08" transform="translate(${f(x)} ${f(z)}) rotate(${f((-ry * 180) / Math.PI)})"`));
  for (const [x, z] of LAMP_SPOTS) out.push(circle(x, z, 1.5, "#ffe08a", 'opacity=".22"'), circle(x, z, 0.32, "#ffd966", 'stroke="#5a4a2a" stroke-width=".1"'));
  // The trees, each its crown from above: its shadow to the southeast, the crown in its kind's color (the conifers star-edged),
  // and the light on its northwest side
  const LEAF: Record<string, string> = { oak: "#4e7f3c", maple: "#5c8a3a", beech: "#557f3f", birch: "#86aa58", cherry: "#d99bb2", magnolia: "#e2b8c8", willow: "#8db35a", spruce: "#2f5a37", cypress: "#35603a", yew: "#2c4f33" };
  for (const t of treePlan()) {
    if (!inBox(t.x, t.z)) continue;
    const con = t.type === "spruce" || t.type === "cypress" || t.type === "yew", r = (con ? 1.7 : 2.5) * t.size;
    out.push(circle(t.x + r * 0.28, t.z + r * 0.36, r, "rgba(20,30,15,.26)"));
    if (con) {
      const star = Array.from({ length: 16 }, (_, n) => { const a = (n / 16) * Math.PI * 2 + t.seed, rr = n % 2 ? r * 0.72 : r; return [t.x + Math.cos(a) * rr, t.z + Math.sin(a) * rr] as const; });
      out.push(`<polygon points="${pts(star)}" fill="${LEAF[t.type]}" stroke="rgba(0,0,0,.25)" stroke-width=".1"/>`);
    } else out.push(circle(t.x, t.z, r, LEAF[t.type] ?? "#4e7f3c", 'stroke="rgba(0,0,0,.22)" stroke-width=".12"'));
    out.push(circle(t.x - r * 0.3, t.z - r * 0.3, r * 0.5, "#fff", 'opacity=".13"'));
  }
  // North and a 10m scale, in the upper left, and a fine frame
  const nx = bx + 3, nz = bz + 4.4, sx0 = bx + 2.5, sz0 = bz + bd - 3;
  out.push(`<g font-family="ui-sans-serif, system-ui, sans-serif" font-weight="700">`
    + `<path d="M${nx} ${nz - 3.5}L${nx + 0.8} ${nz - 1.9}H${nx - 0.8}Z" fill="#2a3a2a"/>`
    + circle(nx, nz, 1.9, "rgba(255,255,255,.85)", 'stroke="rgba(30,40,30,.4)" stroke-width=".12"')
    + `<text x="${nx}" y="${nz + 0.6}" text-anchor="middle" font-size="1.7" fill="#2a3a2a">N</text>`
    + rect(sx0 - 0.5, sz0 - 1.9, 11, 2.8, "rgba(255,255,255,.82)", 'rx=".5"')
    + rect(sx0, sz0, 5, 0.45, "#2a3a2a") + rect(sx0 + 5, sz0, 5, 0.45, "#fff", 'stroke="#2a3a2a" stroke-width=".1"')
    + `<text x="${sx0 + 5}" y="${sz0 - 0.5}" text-anchor="middle" font-size="1.3" fill="#2a3a2a">10 m</text></g>`);
  out.push(rect(bx, bz, bw, bd, "none", 'stroke="rgba(0,0,0,.3)" stroke-width=".3"'));
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${PLAN_BOX.join(" ")}">\n${out.join("\n")}\n</svg>`;
}

/** The world/panels.js export, as build-world.mjs bundles it. */
export type WorldPanels = (o: Record<string, unknown>) => { tool(t: Record<string, unknown>, label?: string): void; show(n: string, t?: string): void; hide(): void; refresh?(): void; say(t: string): void };

/** Puts the shared icons and panel in the garden's view. Returns what takes them away again. */
export function mountHomeNav(stage: HTMLElement, sc: WorldScene, spring: Spring, tools: Tools, onTrip: (t: Trip) => void): () => void {
  const shared = spring.shared;
  if (!shared) return () => {};
  const BASE = __WS_GOALS_BASE__;
  const files: Record<string, string> = { ...(spring.homeFiles ?? {}) };
  // The floorplan's made the first time the panel asks for it (its ground image takes a moment)
  let plan: string | null = null;
  Object.defineProperty(files, "/ws-home/floorplan.svg", { enumerable: true, get: () => (plan ??= floorplan()) });
  for (const g of spring.goals) files[`/project/goals/world/img/icons/${g.key}.svg`] = g.icon;
  for (const id of spring.order) files[`/ws-home/episode-${id}.svg`] = spring.episodes[id].icon;
  if (spring.home) files[`/ws-home/episode-${spring.home.story}.svg`] = spring.home.icon;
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
    // Home Garden first (the garden, where this is), then the episodes
    list: [
      ...(spring.home ? [{ story: spring.home.story, title: spring.home.title, label: spring.home.title, line: spring.home.line, goal: null, name: spring.home.title, color: spring.home.color, icon: `${BASE}/ws-home/episode-${spring.home.story}.svg` }] : []),
      ...spring.order.map((id) => { const e = spring.episodes[id]; return { story: id, title: e.title, label: e.label, line: e.line, goal: e.goal, name: e.name, color: e.color, icon: `${BASE}/ws-home/episode-${id}.svg` }; }),
    ],
    here: spring.home?.story ?? null,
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

  // The episodes' keys, as nav.js gives them in each episode (keymap.js's: [ and ] the previous and next, P the episodes, G
  // the goals, Shift T the tour of them all), for the garden, Home Garden, the first of them. O, the map, is the panel's own.
  const K = shared.keys;
  const onKey = (e: KeyboardEvent) => {
    if (!K || e.repeat || e.metaKey || e.ctrlKey || e.altKey || !stage.isConnected || (e.target as Element | null)?.closest?.("input, select, textarea, [contenteditable]")) return;
    const ids = spring.order;
    if (K.isKey(e, "prev") || K.isKey(e, "next")) onTrip({ world: ids[K.isKey(e, "prev") ? ids.length - 1 : 0], from: null, tour: false }); // the garden is before the first
    else if (K.isKey(e, "tourAll")) { e.stopImmediatePropagation(); onTrip({ world: ids[0], from: null, tour: true }); }
    else if (K.isKey(e, "episodes")) panels.show("commands", "episodes");
    else if (K.isKey(e, "goals")) panels.show("commands", "goals");
    else return;
    e.preventDefault();
  };
  window.addEventListener("keydown", onKey, true);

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
    // Each icon is a 44px circle in a 54px button (HOME_NAV_CSS): 8px after the tabs, on their middle line, as the buttons are
    const row = stage.querySelector<HTMLElement>(":scope > .talk-circle-topleft"), rw = row?.offsetWidth || 108, rh = row?.offsetHeight || 54;
    let x = right + 8 - 5, y = (top + bottom) / 2 - rh / 2;
    // Where they'd reach the buttons on the right (a narrow window), they're a row lower instead, right of the agents column
    const pills = [...root.querySelectorAll<HTMLElement>(".ws-top > .ws-pill, .ws-top > .ws-settings-wrap")].filter((el) => el.getClientRects().length).map((el) => el.getBoundingClientRect().left);
    if (pills.length && x + rw - 5 > Math.min(...pills) - 8) {
      const agents = root.querySelector<HTMLElement>(".ws-agents"), a = agents?.getClientRects().length ? agents.getBoundingClientRect() : null;
      x = a ? a.right + 8 - 5 : f.left + 16 - 5;
      y = a ? a.top - 5 : bottom + 8 - 5;
    }
    const iconsLeft = Math.round(x - f.left);
    stage.style.setProperty("--ws-icons-left", `${iconsLeft}px`);
    stage.style.setProperty("--ws-icons-top", `${Math.round(y - f.top)}px`);
    // The panel: below the icons, short of the conversation column; where that leaves it under 560px, it starts further left.
    const chat = root.querySelector<HTMLElement>(".ws-chat");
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
  // and at once when its buttons change, or fold away and back (the arrow after My Desktop), as .ws-tabs keeps its size, and
  // when the Talk Circle's icon comes to the upper left or goes (the row moves over for it, in .3s)
  const mo = new MutationObserver(() => { requestAnimationFrame(place); setTimeout(place, 350); });
  if (tabsEl) mo.observe(tabsEl, { attributes: true, attributeFilter: ["data-folded"], childList: true });
  mo.observe(stage, { attributes: true, attributeFilter: ["hidden", "data-pos"], subtree: true });
  const t = setInterval(place, 1000);

  return () => {
    clearInterval(t);
    ro.disconnect();
    mo.disconnect();
    document.removeEventListener("click", click, true);
    window.removeEventListener("keydown", onKey, true);
    if (window.fetch === ourFetch) window.fetch = realFetch;
    w.GoalsEpisodes = before;
    panels.hide();
    stage.querySelector(":scope > .talk-circle-topleft")?.remove();
    stage.querySelector(":scope > #worldPanel")?.remove();
  };
}

/** Its places in the garden's view: the icons right of the tabs, the panel below them, short of the conversation. */
export const HOME_NAV_CSS = `
/* (important: the talk circle's own CSS moves the row to 76px when its icon's in the upper left; here place() has it after the tabs) */
.ws-root #fullscreen > .talk-circle-topleft { position: absolute; z-index: 11; top: var(--ws-icons-top, 18px) !important; left: var(--ws-icons-left, 520px) !important; display: flex; gap: 0; pointer-events: none; }
.ws-root #fullscreen > .talk-circle-topleft #worldIcons .world-icon { width: 54px; height: 54px; }
.ws-root #fullscreen > .talk-circle-topleft > #worldIcons > * { pointer-events: auto; }
.ws-root #fullscreen > #worldPanel { position: absolute; z-index: 12; top: calc(var(--ws-icons-top, 18px) + 58px); left: var(--ws-panel-left, 520px); width: min(var(--wp-max, 820px), var(--ws-panel-w, 600px)); }
.ws-root #fullscreen > #worldPanel[data-section=commands] { --wp-max: 400px; }
.ws-root #fullscreen > #worldPanel[data-tab=goals] { --wp-max: 660px; }
.ws-root:has(#fullscreen > .talk-circle-topleft #worldIcons) .ws-episodes-btn { display: none; }
/* The garden's floorplan (Hotspots): across the top of the panel at its full width, the places listed below it in four columns */
.ws-root #fullscreen > #worldPanel[data-section=hotspots]:not(.wp-big) .wp-body { flex-direction: column; overflow-y: auto; overscroll-behavior: contain; scrollbar-width: thin; }
.ws-root #fullscreen > #worldPanel[data-section=hotspots]:not(.wp-big) .wp-plan { order: -1; flex: none; padding: 0 16px 10px; }
.ws-root #fullscreen > #worldPanel[data-section=hotspots]:not(.wp-big) .wp-plan > svg { max-height: none; }
.ws-root #fullscreen > #worldPanel[data-section=hotspots]:not(.wp-big) .wp-side { flex: none; overflow: visible; padding: 0 16px 12px; }
.ws-root #fullscreen > #worldPanel[data-section=hotspots]:not(.wp-big) .wp-list { columns: 4; column-gap: 14px; }
.ws-root #fullscreen > #worldPanel[data-section=hotspots]:not(.wp-big) .wp-list li { break-inside: avoid; }
@media (max-width: 820px) { .ws-root #fullscreen > #worldPanel { left: 12px; width: calc(100% - 24px); } }
`;
