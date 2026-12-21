import * as THREE from "three/webgpu";
import { attribute, float, mix, normalWorld, positionWorld, sin, smoothstep, texture, time, uniform, uv, vec2, vec3, normalMap } from "three/tsl";
import { TEX, clamp01, fbm, noise, smooth } from "./world-kit";

// The land: a craftsman bungalow in a gently lowered yard that rolls on, without an edge, into meadows of wildflowers,
// woods on the hills to the north, and a long valley falling south to a lake under far blue ridges. A long driveway runs
// from the detached garage down to a country road, which meets another at a crossroads. A stream fed by an air-to-water
// tower winds through the west meadow to a pond.

/** How far from the middle things are placed. */
export const REACH = 26;
/** The bungalow: its middle, and its front wall (the porch is in front of it, to the south). Narrow and deep, its ridge
 *  running front to back. */
export const HOUSE = { x: 0, z: -12.5, front: -5.5, w: 12.8, d: 14 };
/** The front porch's depth and width: centered on the front, set in 1.8 m from each corner so it sits under the front
 *  gable's roofline. And the smaller screened porch on the back, off the hall. */
export const PORCH = 4.2;
export const PORCH_W = 9.2;
export const BACK_PORCH = { x0: -3, x1: 3, d: 3.4 };
/** The detached garage, where the bots are serviced and charged. Its doors face south. */
export const GARAGE = { x: 15.5, z: -12.5, w: 7.4, d: 8.2 };
/** The trampoline in the backyard, west of the screened porch, between the house and the woods. */
export const TRAMPOLINE = { x: -6.2, z: -24.6, r: 1.9 };
export const LAKE_Y = -15.5;

type P2 = readonly [number, number];
/** The stream: from the air-to-water tower behind the house, west of the lawn, through the meadow to the pond and on. */
export const STREAM: readonly P2[] = [[-15.6, -17.4], [-16.8, -13.5], [-17.2, -9], [-18.6, -4.5], [-18.2, 0], [-16.6, 4.2], [-15.4, 8.2], [-15, 11.2]];
/** Below the pond, on south down the valley. */
export const OUTFLOW: readonly P2[] = [[-15.8, 15.2], [-17.6, 20], [-17, 26], [-19.5, 33], [-18, 42], [-21, 54]];
/** The rill from the second tower to the kitchen garden. */
export const RILL: readonly P2[] = [[9.2, 13.2], [8.0, 12.6], [6.6, 12.2]];
export const POND = { x: -15, z: 12.8, r: 2.4 };
export const TOWERS = [{ x: -15.2, z: -18.6 }, { x: 10.2, z: 14.2 }] as const;
/** The driveway: from the garage's doors, curving down the yard to the road. */
export const DRIVE: readonly P2[] = [[15.5, -7.6], [15.8, -2], [17.6, 4.5], [22, 11], [28.5, 16.5], [36, 20], [43, 21.5]];
/** The road the driveway meets (north to south), and the road that crosses it (east to west). */
export const ROAD_X = 46.5, CROSS_Z = 74;
/** The north-south road is a gravel lane: from a rounded end a little north of the driveway (short of the cottage behind the
 *  house), south past the driveway, across the paved crossroad and down the valley to the lake, where it ends at a dock. */
export const LANE_N = 10, LANE_S = 212, LANE_W = 5;
/** The dock: from the lane's end, out over the lake. */
export const DOCK = { x: ROAD_X, z0: 209.5, z1: 224, w: 2.2 };
/** The walk of flagstones from the porch steps to the driveway, and its branch to the patio. */
export const WALK: readonly P2[] = [[0, -0.8], [0, 1.9], [6.5, 2.0], [11.5, 2.7], [16.6, 2.4]];
/** The patio by the café table, west of the beds, under the big oak. */
export const PATIO = { x: -9.8, z: 0.8, r: 2.9 };
export const PATIO_WALK: readonly P2[] = [[0, 1.0], [-4, 1.1], [-7.4, 0.9]];
/** The kitchen garden in the middle of the front yard: 24 raised beds, six across and four deep, either side of a
 *  middle path (GARDEN_WALK) from the front walk down to the bench at the far end. Each is [x0, x1, z0, z1]. */
export const BEDS: readonly (readonly [number, number, number, number])[] = (() => {
  const xs = [-5.7, -3.8, -1.9, 0.7, 2.6, 4.5], zs = [3.6, 6.1, 8.6, 11.1];
  return zs.flatMap((z) => xs.map((x) => [x, x + 1.2, z, z + 1.8] as const));
})();
export const GARDEN_WALK: readonly P2[] = [[0, 1.9], [0, 13.6]];
export const BORDERS: readonly (readonly [number, number, number, number])[] = [[-4.6, -1.9, -1.1, -0.35], [1.9, 4.6, -1.1, -0.35], [-6.3, -4.9, -5.3, -1.7], [4.9, 6.3, -5.3, -1.7], [-8.0, -7.2, -17.5, -10.2]];

function segDist(px: number, pz: number, ax: number, az: number, bx: number, bz: number) {
  const dx = bx - ax, dz = bz - az;
  const t = clamp01(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
}
export function lineDist(x: number, z: number, line: readonly P2[]) {
  let d = Infinity;
  for (let i = 0; i < line.length - 1; i++) d = Math.min(d, segDist(x, z, line[i][0], line[i][1], line[i + 1][0], line[i + 1][1]));
  return d;
}
const box = (x: number, z: number, x0: number, x1: number, z0: number, z1: number) => Math.max(x0 - x, x - x1, z0 - z, z - z1);
/** How far a point is from the roads (either: the gravel lane, between its ends, and the paved crossroad), in meters. */
export const roadDist = (x: number, z: number) => Math.min(Math.hypot(x - ROAD_X, z - Math.max(LANE_N, Math.min(LANE_S, z))), Math.abs(z - CROSS_Z));

/** Flagstones: the walk from the porch, the patio, and the aprons before the porch steps and the garage. */
export function pavingMask(x: number, z: number) {
  let d = Math.min(lineDist(x, z, WALK) - 0.75, lineDist(x, z, PATIO_WALK) - 0.6, lineDist(x, z, GARDEN_WALK) - 0.6, Math.hypot(x - PATIO.x, z - PATIO.z) - PATIO.r);
  d = Math.min(d, box(x, z, -1.7, 1.7, -1.4, 0.4), box(x, z, BACK_PORCH.x1 - 0.2, BACK_PORCH.x1 + 1.4, HOUSE.z - HOUSE.d / 2 - BACK_PORCH.d + 0.2, HOUSE.z - HOUSE.d / 2 - 0.8));
  return 1 - smooth(-0.1, 0.1, d);
}
/** The driveway's line as a smooth curve through DRIVE, sampled about every step meters: what the gravel is laid along. */
export function drivePath(step = 1) {
  const curve = new THREE.CatmullRomCurve3(DRIVE.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const n = Math.max(2, Math.round(curve.getLength() / step));
  return curve.getSpacedPoints(n).map((p) => [p.x, p.z] as P2);
}
const DRIVE_PATH = drivePath(1.5);
/** The driveway's width, and the apron of gravel before the garage doors. */
export const DRIVE_W = 3.4;
export const APRON = { x0: GARAGE.x - 3.6, x1: GARAGE.x + 3.6, z0: GARAGE.z + GARAGE.d / 2, z1: GARAGE.z + GARAGE.d / 2 + 3 };
/** The driveway's crushed stone (the gravel itself is laid as its own smooth mesh: makeDriveway). */
export function gravelMask(x: number, z: number) {
  const d = Math.min(lineDist(x, z, DRIVE_PATH) - DRIVE_W / 2, box(x, z, APRON.x0, APRON.x1, APRON.z0, APRON.z1));
  return 1 - smooth(-0.15, 0.15, d);
}
export function bedMask(x: number, z: number) {
  let d = Infinity;
  for (const [x0, x1, z0, z1] of [...BEDS, ...BORDERS]) d = Math.min(d, box(x, z, x0, x1, z0, z1));
  return 1 - smooth(-0.1, 0.1, d);
}
/** Where the land runs to meadow: everywhere past the mown lawn, which has a ragged, natural edge. */
export function wildMask(x: number, z: number) {
  const lawnEdge = 19 + (fbm(x * 0.08 + 3, z * 0.08, 3) - 0.5) * 12;
  const d = Math.hypot((x - 1) * 0.9, z + 2);
  const w = smooth(lawnEdge - 3, lawnEdge + 4, d);
  return clamp01(w) * (1 - pavingMask(x, z)) * (1 - gravelMask(x, z)) * smooth(3.5, 6, roadDist(x, z));
}

/** The lay of the land before what's built on it is leveled: smooth everywhere, so there's no edge to the yard. */
function terrain(x: number, z: number) {
  // A gentle roll, and a long, shallow hollow the yard sits in.
  let h = 0.45 * Math.sin(x * 0.07 + 1.1) * Math.cos(z * 0.06 - 0.4) + (fbm(x * 0.03 + 9, z * 0.03 - 2, 4) - 0.5) * 2.4;
  h -= 1.4 * Math.exp(-((x - 2) ** 2 + (z + 3) ** 2) / (2 * 38 * 38));
  // North, the land climbs into wooded hills; south it falls away down the valley to the lake.
  h += 16 * smooth(-25, -170, z) + 32 * smooth(-170, -650, z);
  h -= 21 * smooth(45, 300, z) * (1 - 0.5 * smooth(500, 1400, Math.abs(x)));
  // Hills rise on either side of the valley, and everything farther off is rougher.
  const r = Math.hypot(x, z);
  h += (fbm(x * 0.008, z * 0.008, 5) - 0.5) * 80 * smooth(90, 600, r) + 22 * smooth(120, 700, Math.abs(x)) * smooth(-100, 200, z);
  if (h < LAKE_Y + 1.5) h = LAKE_Y + 1.5 - (LAKE_Y + 1.5 - h) * 0.4; // the valley floor under the lake
  return h;
}
const PAD = terrain(HOUSE.x, HOUSE.z + 2) + 0.05;
const GPAD = terrain(GARAGE.x, GARAGE.z + 3) + 0.05;

/** Height of the ground. */
export function heightAt(x: number, z: number) {
  let h = terrain(x, z);
  // The house and the garage stand on ground leveled for them, eased back into the slope over a few meters.
  const hm = 1 - smooth(0, 5, box(x, z, HOUSE.x - HOUSE.w / 2 - 1, HOUSE.x + HOUSE.w / 2 + 1, HOUSE.z - HOUSE.d / 2 - BACK_PORCH.d - 1.6, HOUSE.front + PORCH + 1.8));
  h += (PAD - h) * hm;
  const gm = 1 - smooth(0, 5, box(x, z, GARAGE.x - GARAGE.w / 2 - 1, GARAGE.x + GARAGE.w / 2 + 1, GARAGE.z - GARAGE.d / 2 - 1, GARAGE.z + GARAGE.d / 2 + 3));
  h += (GPAD - h) * gm;
  // The roads are graded smooth: their own height, averaged along them. The lane first, then the paved road over it, so
  // where they cross the pavement lies level across, as its own mesh does (graded the other way it stood in the ground).
  const dLane = Math.hypot(x - ROAD_X, z - Math.max(LANE_N, Math.min(LANE_S, z))), dPaved = Math.abs(z - CROSS_Z);
  if (dLane < 12) h += (terrain(ROAD_X, z) * 0.5 + terrain(ROAD_X + 3, z) * 0.25 + terrain(ROAD_X - 3, z) * 0.25 - h) * (1 - smooth(4, 12, dLane));
  if (dPaved < 12) h += (terrain(x, CROSS_Z) * 0.5 + terrain(x, CROSS_Z + 3) * 0.25 + terrain(x, CROSS_Z - 3) * 0.25 - h) * (1 - smooth(4, 12, dPaved));
  // The stream runs in a shallow channel, and the pond sits in a bowl.
  const sd = Math.min(lineDist(x, z, STREAM), lineDist(x, z, OUTFLOW));
  if (sd < 1.4) h -= 0.36 * (1 - smooth(0.25, 1.4, sd));
  const rd2 = lineDist(x, z, RILL);
  if (rd2 < 0.9) h -= 0.2 * (1 - smooth(0.15, 0.9, rd2));
  const pd = Math.hypot(x - POND.x, z - POND.z);
  if (pd < POND.r + 1.2) h -= 0.45 * (1 - smooth(POND.r - 0.8, POND.r + 1.2, pd));
  return h;
}

/** Height of a stream's water at a point along it (a little below the banks). */
export function waterAt(x: number, z: number) {
  return heightAt(x, z) + 0.12;
}

// ---------- the ground's colors, which follow the season ----------

export const groundColors = {
  lawn: uniform(new THREE.Color(0x4f7a32)),
  lawnDry: uniform(new THREE.Color(0x6f8a3c)),
  meadow: uniform(new THREE.Color(0x6d8740)),
  gravel: uniform(new THREE.Color(0xcdbfa4)),
  soil: uniform(new THREE.Color(0x4a3726)),
  paving: uniform(new THREE.Color(0xb8ab94)),
  forest: uniform(new THREE.Color(0x2f4a2a)),
  rock: uniform(new THREE.Color(0x8a8577)),
  snow: uniform(0),
};

function groundMaterial() {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.92 });
  const za = attribute("zoneA", "vec4"); // lawn, meadow, gravel, soil
  const zb = attribute("zoneB", "vec4"); // paving, forest, rock, dryness
  const g = groundColors;
  // A faint mown texture, not stripes in a pattern.
  const stripe = smoothstep(-0.2, 0.2, sin(positionWorld.x.mul(0.62).add(positionWorld.z.mul(0.08)))).mul(0.04).add(0.98);
  const lawn = mix(g.lawn, g.lawnDry, zb.w).mul(stripe);
  let c = lawn.mul(za.x)
    .add(g.meadow.mul(za.y))
    .add(g.gravel.mul(za.z))
    .add(g.soil.mul(za.w))
    .add(g.paving.mul(zb.x))
    .add(g.forest.mul(zb.y))
    .add(g.rock.mul(zb.z));
  const detail = texture(TEX.detail(), positionWorld.xz.mul(0.45)).r.mul(0.55).add(0.62);
  const broad = texture(TEX.detail(), positionWorld.xz.mul(0.021)).r.mul(0.5).add(0.72);
  c = c.mul(detail).mul(broad);
  const flat = smoothstep(0.55, 0.9, normalWorld.y);
  m.colorNode = mix(c, vec3(0.93, 0.95, 0.99), g.snow.mul(flat));
  m.roughnessNode = mix(float(0.95), float(0.8), za.z);
  return m;
}

/** What the ground is at a point, as shares that add to 1 (and how dry the lawn is, 0 to 1): the ground's colors here, and the
 *  garden's floorplan (src/home-nav.ts). y is the ground's height there; near, the fine ground by the garden. */
export function groundZones(x: number, z: number, y: number, near = true) {
  const d = Math.hypot(x, z);
  let gravel = 0, paving = 0, soil = 0, forest = 0, rock = 0;
  const wild = wildMask(x, z);
  if (near && d < 70) {
    // The drive's gravel is its own mesh (makeDriveway), with a smooth edge the ground's vertices can't draw: lawn under it.
    const under = gravelMask(x, z);
    paving = pavingMask(x, z) * (1 - under);
    soil = bedMask(x, z) * (1 - under - paving) * 0.9;
    const sd = Math.min(lineDist(x, z, STREAM), lineDist(x, z, OUTFLOW), lineDist(x, z, RILL));
    soil = Math.max(soil, (1 - smooth(0.3, 0.75, sd)) * 0.9); // wet earth in the channels
  }
  // The woods, on the hills and in stands across the valley: from noise, never in a ring.
  const f = smooth(0.5, 0.62, fbm(x * 0.018 + 3, z * 0.018 - 7, 4)) * smooth(34, 70, d) * smooth(7, 14, roadDist(x, z));
  forest = f;
  rock = smooth(30, 60, y) * smooth(0.55, 0.75, noise(x * 0.01, z * 0.01));
  if (y < LAKE_Y + 0.4) { rock = Math.max(rock, 0.4); forest = 0; }
  const rest = Math.max(0, 1 - gravel - paving - soil);
  const meadow = rest * wild * (1 - forest);
  const lawn = rest * (1 - wild) * (1 - forest);
  const dry = smooth(0.3, 0.8, fbm(x * 0.06, z * 0.06, 3));
  const sum = lawn + meadow + gravel + soil + paving + forest * rest + rock || 1;
  return { lawn: lawn / sum, meadow: meadow / sum, gravel: gravel / sum, soil: soil / sum, paving: paving / sum, forest: (forest * rest) / sum, rock: rock / sum, dry };
}

function zoneAttrs(g: THREE.BufferGeometry, near: boolean) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const A = new Float32Array(p.count * 4), B = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    const q = groundZones(p.getX(i), p.getZ(i), p.getY(i), near);
    A.set([q.lawn, q.meadow, q.gravel, q.soil], i * 4);
    B.set([q.paving, q.forest, q.rock, q.dry], i * 4);
  }
  g.setAttribute("zoneA", new THREE.BufferAttribute(A, 4));
  g.setAttribute("zoneB", new THREE.BufferAttribute(B, 4));
}

/** The ground near the garden (fine), and the land out to the hills (coarse, with a hole under the near ground). */
/** The fine ground under the lane past the near ground, on the far ground's 12 m grid (from -1200) so its sunk cells stay under it. */
const LANE_STRIP = { x0: 24, x1: 72, z0: 120, z1: 240 };
export function makeGround() {
  const mat = groundMaterial();
  const near = new THREE.PlaneGeometry(240, 240, 360, 360);
  near.rotateX(-Math.PI / 2);
  const np = near.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < np.count; i++) np.setY(i, heightAt(np.getX(i), np.getZ(i)));
  near.computeVertexNormals();
  zoneAttrs(near, true);
  const nearMesh = new THREE.Mesh(near, mat);
  nearMesh.receiveShadow = true;

  // The lane's south end, down to the lake past the near ground, on fine ground of its own (the far ground's 12 m
  // triangles would cover the gravel): from the near ground's edge to past the shore, one far-ground cell wider each side.
  const L = LANE_STRIP, lane = new THREE.PlaneGeometry(L.x1 - L.x0, L.z1 - L.z0, Math.round((L.x1 - L.x0) * 1.5), Math.round((L.z1 - L.z0) * 1.5));
  lane.rotateX(-Math.PI / 2);
  lane.translate((L.x0 + L.x1) / 2, 0, (L.z0 + L.z1) / 2);
  const lp = lane.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < lp.count; i++) lp.setY(i, heightAt(lp.getX(i), lp.getZ(i)));
  lane.computeVertexNormals();
  zoneAttrs(lane, true);
  const laneMesh = new THREE.Mesh(lane, mat);
  laneMesh.receiveShadow = true;
  nearMesh.add(laneMesh);

  const far = new THREE.PlaneGeometry(2400, 2400, 200, 200);
  far.rotateX(-Math.PI / 2);
  const fp = far.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i);
    // Under the near ground and the lane's strip, sink out of sight.
    const inside = Math.max(Math.abs(x), Math.abs(z)) < 118 || (x > L.x0 + 1 && x < L.x1 - 1 && z > L.z0 + 1 && z < L.z1 - 1);
    fp.setY(i, heightAt(x, z) - (inside ? 3 : 0));
  }
  far.computeVertexNormals();
  zoneAttrs(far, false);
  const farMesh = new THREE.Mesh(far, mat);
  farMesh.receiveShadow = true;
  return { near: nearMesh, far: farMesh, material: mat };
}

/** Far ridges in a ring, beyond the hills: blue with distance, with snow on the tops. */
export function makeMountains() {
  const seg = 300, rows = 22;
  const pos: number[] = [], col: number[] = [], idx: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    const r = 1300 + t * 1500;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const ridge = 1 - Math.abs(fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + t * 2.2, 5) * 2 - 1);
      // Lower to the south, where the valley opens: the vista runs a long way before the land closes it.
      const southDip = 0.55 + 0.45 * (1 - smooth(0.3, 0.95, Math.sin(a)));
      const y = (40 + ridge * ridge * 520 * Math.sin(t * Math.PI * 0.95)) * southDip - 30;
      pos.push(x, y, z);
      const snow = smooth(330, 440, y);
      const c = new THREE.Color(0x3c5560).lerp(new THREE.Color(0x7a8a90), smooth(80, 260, y)).lerp(new THREE.Color(0xf1f4f8), snow);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 });
  return new THREE.Mesh(g, m);
}

// ---------- water ----------

/** Still or running water: dark, glassy and reflective, with ripples moving across it. */
export function waterMaterial(flow = 0, scale = 0.35) {
  const m = new THREE.MeshPhysicalNodeMaterial({ color: 0x1d3a3c, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02 });
  const t = time.mul(0.05);
  const st = flow ? vec2(uv().x.mul(flow).sub(time.mul(0.35)), uv().y.mul(0.8)) : positionWorld.xz.mul(scale).add(vec2(t, t.mul(0.6)));
  m.normalNode = normalMap(texture(TEX.ripple(), st), vec2(flow ? 0.5 : 0.28));
  return m;
}

/** The driveway's gravel, laid over the ground along a smooth curve with a soft, slightly ragged edge, and the apron before
 *  the garage doors: their own mesh, since the ground's vertices (about 0.67 m apart) draw a stair-stepped edge. */
export function makeDriveway() {
  const g = groundColors;
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.8, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const fine = texture(TEX.detail(), positionWorld.xz.mul(1.7)).r;
  const detail = texture(TEX.detail(), positionWorld.xz.mul(0.45)).r.mul(0.55).add(0.62);
  const broad = texture(TEX.detail(), positionWorld.xz.mul(0.021)).r.mul(0.5).add(0.72);
  // Crushed stone: speckled at two sizes, a shade deeper than the ground's own gravel so it doesn't read as snow.
  const grit = texture(TEX.detail(), positionWorld.xz.mul(4.3).add(vec2(0.37, 0.71))).r;
  const c = g.gravel.mul(detail).mul(broad).mul(fine.mul(0.36).add(0.8)).mul(grit.mul(0.3).add(0.82)).mul(vec3(0.95, 0.92, 0.86));
  m.colorNode = mix(c, vec3(0.93, 0.95, 0.99), g.snow.mul(smoothstep(0.55, 0.9, normalWorld.y)));
  // How far inside the edge (meters), roughened a little by the stone so the edge isn't ruled.
  const edge = attribute("edge", "float");
  m.opacityNode = smoothstep(0, 0.32, edge.add(fine.sub(0.5).mul(0.16)));
  const lift = 0.035, pos: number[] = [], edges: number[] = [], idx: number[] = [];
  const quad = (a: number, b: number, c2: number, d: number) => idx.push(a, b, c2, b, d, c2);
  // The drive: across, 9 points from edge to edge; along, every half meter, on into the lane.
  const curve = new THREE.CatmullRomCurve3([...DRIVE, [45.2, 21.9] as P2].map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const n = Math.round(curve.getLength() / 0.5), A = 9;
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    for (let j = 0; j < A; j++) {
      const s = (j / (A - 1) - 0.5) * DRIVE_W, x = p.x - tan.z * s, z = p.z + tan.x * s;
      pos.push(x, heightAt(x, z) + lift, z);
      edges.push(DRIVE_W / 2 - Math.abs(s));
    }
    if (i < n) for (let j = 0; j < A - 1; j++) { const a = i * A + j; quad(a, a + 1, a + A, a + A + 1); }
  }
  // The lane: straight, north to south, in two lengths either side of the paved crossroad, rounded at its far ends (by
  // the driveway, and at the lake) and square against the pavement.
  for (const [za, zb, ra, rb] of [[LANE_N, CROSS_Z - 3.47, true, false], [CROSS_Z + 3.47, LANE_S, false, true]] as const) {
    const base = pos.length / 3, A = 13, z0 = ra ? za - LANE_W / 2 : za, z1 = rb ? zb + LANE_W / 2 : zb, n = Math.round((z1 - z0) / 0.5);
    for (let i = 0; i <= n; i++) {
      const z = z0 + (i / n) * (z1 - z0), cz = Math.max(za, Math.min(zb, z));
      for (let j = 0; j < A; j++) {
        const s = (j / (A - 1) - 0.5) * LANE_W, x = ROAD_X + s;
        pos.push(x, heightAt(x, z) + lift + 0.025, z);
        edges.push(LANE_W / 2 - Math.hypot(s, z - cz));
      }
      if (i < n) for (let j = 0; j < A - 1; j++) { const a = base + i * A + j; quad(a, a + A, a + 1, a + A + 1); }
    }
  }
  // The apron: rounded at its two front corners, and square against the garage's doors.
  const base = pos.length / 3, S = 0.25, R = 1.2, { x0, x1, z0, z1 } = APRON;
  const nx = Math.round((x1 - x0) / S), nz = Math.round((z1 - z0) / S);
  for (let k = 0; k <= nz; k++) {
    for (let i = 0; i <= nx; i++) {
      const x = x0 + (i / nx) * (x1 - x0), z = z0 + (k / nz) * (z1 - z0);
      const qx = Math.abs(x - (x0 + x1) / 2) - ((x1 - x0) / 2 - R), qz = z - (z1 - R);
      const out = qz > 0 && qx > 0 ? Math.hypot(qx, qz) - R : Math.max(qx - R, qz - R);
      pos.push(x, heightAt(x, z) + lift, z);
      edges.push(-out);
    }
  }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { const a = base + k * (nx + 1) + i; quad(a, a + nx + 1, a + 1, a + nx + 2); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("edge", new THREE.Float32BufferAttribute(edges, 1));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, m);
  mesh.name = "driveway";
  mesh.receiveShadow = true;
  mesh.renderOrder = -1;
  return mesh;
}

/** A ribbon of water along a line, following the channel down to the slope (where it becomes a cascade). */
export function streamRibbon(line: readonly P2[], width: number) {
  const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const n = Math.max(40, Math.round(curve.getLength() * 3));
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  let len = 0;
  let prev = curve.getPoint(0);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    len += p.distanceTo(prev);
    prev = p;
    const nx = -tan.z, nz = tan.x;
    const w = width * (0.75 + 0.35 * noise(p.x * 0.7, p.z * 0.7));
    for (const s of [-1, 1]) {
      const x = p.x + nx * w * 0.5 * s, z = p.z + nz * w * 0.5 * s;
      pos.push(x, waterAt(p.x, p.z), z);
      uvs.push(len / 4, s > 0 ? 1 : 0);
    }
    if (i < n) {
      const a = i * 2;
      idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
