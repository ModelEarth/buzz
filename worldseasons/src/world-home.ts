import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Batch, M, MAT, canvasTex, lathe, rng, windowMat } from "./world-kit";
import { snowable } from "./world-nature";
import { BACK_PORCH, BEDS, CROSS_Z, DRIVE, GARAGE, HOUSE, PATIO, PORCH, PORCH_W, ROAD_X, heightAt } from "./world-land";

// The home: a craftsman bungalow, narrow and deep under a front-gabled roof, with a deep front porch set in under the
// gable on stone piers and tapered columns, under a shed roof of its own; cedar shakes in sage green, cream trim and a
// brick-red door, wide eaves, exposed rafter tails, bargeboards and knee braces; and a screened porch on the back. Two red
// brick chimneys either side of the center hall, eight fireplaces between them. Downstairs, each room is its own: a living
// room with a coffee table set for games and a bedroom at the front; at the back a kitchen of vintage-colored appliances
// that are modern inside (and in the Shop), a bathroom with the laundry, and the bedroom's own corner bathroom. Upstairs,
// four rooms each open out to a wide dormer, two on each side of the ridge. The roof lifts away to show the upstairs, and the upstairs to show the rooms below (cutaway).
// Beside it, a detached garage where the bots are serviced and charged, and a driveway down to a country road that meets
// another at a crossroads.

const memo = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

const TEX = {
  /** Cedar shakes in rows, stained sage green: a half meter of wall per repeat. */
  shakes: memo(() => canvasTex(256, 256, (c, w, h) => {
    const r = rng(41);
    c.fillStyle = "#71836a"; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      const y = (row * h) / 4;
      let x = -r() * 30;
      while (x < w) {
        const sw = 22 + r() * 30, t = r();
        c.fillStyle = `rgb(${104 + t * 22},${121 + t * 20},${96 + t * 18})`;
        c.fillRect(x, y, sw - 2, h / 4 - 4);
        c.fillStyle = "rgba(30,40,28,.45)"; c.fillRect(x + sw - 2, y, 2, h / 4); // the gap between shakes
        x += sw;
      }
      const g = c.createLinearGradient(0, y + h / 4 - 8, 0, y + h / 4);
      g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(20,26,18,.5)");
      c.fillStyle = g; c.fillRect(0, y + h / 4 - 8, w, 8);
    }
  })),
  /** Asphalt shingles, weathered charcoal. */
  roof: memo(() => canvasTex(256, 256, (c, w, h) => {
    const r = rng(52);
    c.fillStyle = "#3b3a38"; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      const y = (row * h) / 8, off = row % 2 ? 16 : 0;
      for (let x = -off; x < w; x += 32) {
        const t = r();
        c.fillStyle = `rgb(${52 + t * 18},${50 + t * 16},${47 + t * 14})`;
        c.fillRect(x + 1, y + 1, 30, h / 8 - 3);
      }
      c.fillStyle = "rgba(0,0,0,.45)"; c.fillRect(0, y + h / 8 - 3, w, 3);
    }
  })),
  /** A two-lane country road: asphalt with a dashed yellow middle and white edges. u across, 12 m along per repeat. */
  road: memo(() => {
    const t = canvasTex(256, 512, (c, w, h) => {
      const r = rng(63);
      c.fillStyle = "#3d3f41"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 2600; i++) { const v = 50 + r() * 30; c.fillStyle = `rgba(${v},${v},${v + 2},.5)`; c.fillRect(r() * w, r() * h, 1.5, 1.5); }
      c.fillStyle = "#e9e4d4"; c.fillRect(10, 0, 5, h); c.fillRect(w - 15, 0, 5, h);
      c.fillStyle = "#e2b23a"; c.fillRect(w / 2 - 7, 0, 4, h * 0.5); c.fillRect(w / 2 + 3, 0, 4, h * 0.5);
    });
    t.wrapS = THREE.ClampToEdgeWrapping;
    return t;
  }),
  /** Kitchen floor: cream and mint checkerboard. */
  checker: memo(() => canvasTex(128, 128, (c, w, h) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = (i + j) % 2 ? "#cfe9dc" : "#f5efe2"; c.fillRect((i * w) / 4, (j * h) / 4, w / 4, h / 4); }
  })),
  /** A game board on the coffee table: checkers, with pieces set out. */
  board: memo(() => canvasTex(256, 256, (c, w, h) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i + j) % 2 ? "#3a2a20" : "#e6d4b0"; c.fillRect((i * w) / 8, (j * h) / 8, w / 8, h / 8); }
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2 && (j < 3 || j > 4)) {
      c.fillStyle = j < 3 ? "#b8322a" : "#f3efe6"; c.beginPath(); c.arc(((i + 0.5) * w) / 8, ((j + 0.5) * h) / 8, w / 22, 0, Math.PI * 2); c.fill();
    }
  })),
  /** A rug in craftsman colors. */
  rug: memo(() => canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#8a3b2c"; c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d9b36a"; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h - 28);
    c.strokeStyle = "#2f4d3e"; c.lineWidth = 6; c.strokeRect(34, 34, w - 68, h - 68);
    c.fillStyle = "#d9b36a"; for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(w / 2, h / 2, 12 + i * 16, 0, Math.PI * 2); c.lineWidth = 3; c.strokeStyle = i % 2 ? "#2f4d3e" : "#d9b36a"; c.stroke(); }
  })),
  /** Green art tile round the fireplace. */
  tile: memo(() => canvasTex(128, 128, (c, w, h) => {
    const r = rng(9);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const t = r(); c.fillStyle = `rgb(${66 + t * 20},${108 + t * 24},${84 + t * 18})`; c.fillRect((i * w) / 4 + 1, (j * h) / 4 + 1, w / 4 - 2, h / 4 - 2); }
  })),
  /** Red brick in running bond over pale mortar: half a meter square per repeat. */
  brick: memo(() => canvasTex(128, 128, (c, w, h) => {
    const r = rng(17);
    c.fillStyle = "#cfc3b0"; c.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) {
      const y = (row * h) / 8, off = row % 2 ? 16 : 0;
      for (let x = -off; x < w; x += 32) {
        const t = r();
        c.fillStyle = `rgb(${150 + t * 40},${52 + t * 22},${40 + t * 16})`;
        c.fillRect(x + 1.5, y + 1.5, 29, h / 8 - 3);
      }
    }
  })),
  /** Bathroom floor tile: small squares in two sages with a darker one scattered, gray grout, so the white fixtures show. */
  bathTile: memo(() => canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = "#6f7d76"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = (i * 3 + j) % 7 ? ((i + j) % 2 ? "#9fbcab" : "#b7cfc0") : "#4f7a64"; c.fillRect((i * w) / 8 + 1, (j * h) / 8 + 1, w / 8 - 2, h / 8 - 2); }
  })),
  /** A painting on the easel: hills, a lake and a sun, half done. */
  painting: memo(() => canvasTex(128, 128, (c, w, h) => {
    c.fillStyle = "#f4efe2"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#8cc4e8"; c.fillRect(8, 8, w - 16, h * 0.45);
    c.fillStyle = "#f2d36b"; c.beginPath(); c.arc(w * 0.7, h * 0.25, 12, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#5c8a46"; c.beginPath(); c.moveTo(8, h * 0.6); c.quadraticCurveTo(w * 0.35, h * 0.32, w * 0.7, h * 0.58); c.lineTo(w * 0.7, h * 0.75); c.lineTo(8, h * 0.75); c.fill();
    c.fillStyle = "#3f86b8"; c.fillRect(8, h * 0.72, w * 0.5, h * 0.12);
  })),
  /** The garage's screen: the garden's dashboard. */
  screen: memo(() => canvasTex(256, 160, (c, w, h) => {
    c.fillStyle = "#10201a"; c.fillRect(0, 0, w, h);
    c.fillStyle = "#5dffa0"; for (let i = 0; i < 6; i++) c.fillRect(20 + i * 36, h - 30 - i * 14, 22, 20 + i * 14);
    c.fillStyle = "#f2e6c8"; c.font = "bold 18px sans-serif"; c.fillText("Garden today", 18, 28);
  })),
};

const MATS = {
  shakes: memo(() => std({ map: TEX.shakes(), color: 0xffffff, roughness: 0.85 })),
  trim: memo(() => std({ color: 0xf1e8d2, roughness: 0.55 })),
  door: memo(() => std({ color: 0x8e2f24, roughness: 0.45 })),
  roof: memo(() => snowable(TEX.roof(), 0xffffff, 0.9)),
  rafter: memo(() => std({ color: 0xe9dcc0, roughness: 0.6 })),
  plaster: memo(() => std({ color: 0xefe6d4, roughness: 0.9 })),
  floor: memo(() => std({ map: (() => { const t = MAT.wood().map!.clone(); t.repeat.set(3, 3); t.needsUpdate = true; return t; })(), color: 0xc89868, roughness: 0.5 })),
  checker: memo(() => std({ map: TEX.checker(), color: 0xffffff, roughness: 0.35 })),
  road: memo(() => snowable(TEX.road(), 0xffffff, 0.92)),
  concrete: memo(() => std({ color: 0xa9a59c, roughness: 0.9 })),
  fabric: memo(() => std({ color: 0x5c6b4a, roughness: 0.95 })),
  quilt: memo(() => std({ color: 0xc98c4a, roughness: 0.95 })),
  linen: memo(() => std({ color: 0xf3eee2, roughness: 0.95 })),
  rug: memo(() => std({ map: TEX.rug(), color: 0xffffff, roughness: 1 })),
  board: memo(() => std({ map: TEX.board(), color: 0xffffff, roughness: 0.5 })),
  tile: memo(() => std({ map: TEX.tile(), color: 0xffffff, roughness: 0.3 })),
  screen: memo(() => std({ map: TEX.screen(), emissive: 0xffffff, emissiveMap: TEX.screen(), emissiveIntensity: 0.9, color: 0x000000 })),
  bronze: memo(() => std({ color: 0x3a2e24, metalness: 0.7, roughness: 0.45 })),
  amber: memo(() => std({ color: 0xffe2a8, emissive: 0xffb050, emissiveIntensity: 0.2, roughness: 0.3, transparent: true, opacity: 0.9 })),
  fire: memo(() => std({ color: 0xff9a3c, emissive: 0xff7a20, emissiveIntensity: 1.6 })),
  steel: memo(() => std({ color: 0xc4c8cc, metalness: 0.9, roughness: 0.3 })),
  rubber: memo(() => std({ color: 0x1e1f22, roughness: 0.8 })),
  pegboard: memo(() => std({ color: 0xc6a87c, roughness: 0.8 })),
  sign: memo(() => std({ color: 0x2f6b45, roughness: 0.5 })),
  /** Porch screen: dark, fine and mostly see-through. */
  mesh: memo(() => std({ color: 0x23282b, roughness: 0.9, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide })),
  painting: memo(() => std({ map: TEX.painting(), color: 0xffffff, roughness: 0.7 })),
  stop: memo(() => std({ color: 0xb3261e, roughness: 0.5 })),
  brick: memo(() => std({ map: TEX.brick(), color: 0xffffff, roughness: 0.92 })),
  soot: memo(() => std({ color: 0x17130f, roughness: 1 })),
  bathTile: memo(() => std({ map: TEX.bathTile(), color: 0xffffff, roughness: 0.25 })),
  porcelain: memo(() => phys({ color: 0xfbfaf6, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })),
};
/** The appliances' vintage colors, glossy enamel. */
export const ENAMEL = {
  mint: phys({ color: 0x9fd8c0, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
  cherry: phys({ color: 0xc8322c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
  butter: phys({ color: 0xf2d36b, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
  sky: phys({ color: 0x8cc4e8, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
  coral: phys({ color: 0xf08a6c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
  aqua: phys({ color: 0x5cc6c4, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }),
};
/** Warm light from within: the house's lamps and the fire, brighter at night (set by season). */
export const INSIDE = MATS.amber;

type Opening = { a: number; b: number; lo: number; hi: number };
/** A wall along x (at z) or along z (at x), from a to b, y0 to y1, with openings for windows and doors. */
function wall(bt: Batch, along: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, holes: Opening[], mat: THREE.Material, t = 0.22, uv = 0.5) {
  const piece = (p0: number, p1: number, q0: number, q1: number) => {
    if (p1 - p0 < 0.01 || q1 - q0 < 0.01) return;
    const len = p1 - p0, mid = (p0 + p1) / 2, ym = (q0 + q1) / 2;
    const g = along === "x" ? new THREE.BoxGeometry(len, q1 - q0, t) : new THREE.BoxGeometry(t, q1 - q0, len);
    bt.add(g, mat, along === "x" ? M(mid, ym, at) : M(at, ym, mid), uv);
  };
  const hs = [...holes].sort((p, q) => p.a - q.a);
  let p = a;
  for (const h of hs) {
    piece(p, h.a, y0, y1);
    piece(h.a, h.b, y0, h.lo);
    piece(h.a, h.b, h.hi, y1);
    p = h.b;
  }
  piece(p, b, y0, y1);
}

/** A craftsman window: a glass pane, its upper sash divided into three, and wide flat trim. */
function window3(bt: Batch, along: "x" | "z", at: number, c: number, lo: number, hi: number, w: number, out: number) {
  const pos = (u: number, y: number, d = 0) => (along === "x" ? M(c + u, y, at + d * out) : M(at + d * out, y, c + u, 0, Math.PI / 2));
  const h = hi - lo;
  bt.add(new THREE.BoxGeometry(w, h, 0.05), windowMat(), pos(0, (lo + hi) / 2));
  const T = MATS.trim();
  bt.add(new THREE.BoxGeometry(w + 0.36, 0.16, 0.08), T, pos(0, hi + 0.08, 0.13));
  bt.add(new THREE.BoxGeometry(w + 0.5, 0.06, 0.12), T, pos(0, hi + 0.19, 0.15));
  bt.add(new THREE.BoxGeometry(w + 0.3, 0.07, 0.18), T, pos(0, lo - 0.03, 0.15));
  for (const s of [-1, 1]) bt.add(new THREE.BoxGeometry(0.16, h + 0.1, 0.08), T, pos(s * (w / 2 + 0.08), (lo + hi) / 2, 0.13));
  const split = lo + h * 0.62;
  bt.add(new THREE.BoxGeometry(w, 0.06, 0.07), T, pos(0, split, 0.05));
  for (const s of [-1, 1]) bt.add(new THREE.BoxGeometry(0.04, hi - split, 0.06), T, pos((s * w) / 6, (split + hi) / 2, 0.05));
}

export type Home = {
  group: THREE.Group;
  /** What lifts away to look in: the roofs and their dormers, then the attic floor. */
  cutaway: THREE.Object3D[];
  attic: THREE.Object3D[];
  lamps: THREE.Vector3[];
  /** Where the rooms' own lights are, lit at night. */
  roomLights: THREE.Vector3[];
  chimneys: number[][];
  /** Each appliance in the kitchen, by its product in the Shop. */
  appliances: THREE.Object3D[];
  umbrella: THREE.Object3D | null;
  /** The bots' charging pads in the garage. */
  pads: { x: number; z: number }[];
  /** Where the owl watches from at night. */
  perch: THREE.Vector3;
};

/** The floor's height, inside the house. */
export const FLOOR = () => heightAt(HOUSE.x, HOUSE.z + 2) + 0.62;

/** A sofa or armchair of width w, facing +z when ry is 0. */
function sofa(b: Batch, x: number, y: number, z: number, ry: number, w: number) {
  b.add(new RoundedBoxGeometry(w, 0.42, 0.9, 2, 0.08), MATS.fabric(), M(x, y + 0.3, z, 0, ry));
  b.add(new RoundedBoxGeometry(w, 0.55, 0.22, 2, 0.08), MATS.fabric(), M(x, y + 0.72, z, 0, ry).multiply(M(0, 0, -0.36)));
  for (const s of [-1, 1]) b.add(new RoundedBoxGeometry(0.2, 0.62, 0.9, 2, 0.06), MAT.darkWood(), M(x, y + 0.4, z, 0, ry).multiply(M(s * (w / 2), 0, 0)));
}
/** A bed: a frame, a mattress, a quilt over the lower part, pillows, and a headboard. Its head toward -z when ry is 0. */
function bed(b: Batch, x: number, y: number, z: number, ry: number, w: number, quilt: THREE.Material) {
  const at = (dx: number, dy: number, dz: number) => M(x, y, z, 0, ry).multiply(M(dx, dy, dz));
  b.add(new THREE.BoxGeometry(w + 0.06, 0.4, 2.1), MAT.darkWood(), at(0, 0.2, 0));
  b.add(new RoundedBoxGeometry(w, 0.22, 2.0, 2, 0.06), MATS.linen(), at(0, 0.5, 0));
  b.add(new RoundedBoxGeometry(w + 0.06, 0.08, 1.4, 2, 0.03), quilt, at(0, 0.62, 0.35));
  for (const s of w > 1.2 ? [-1, 1] : [0]) b.add(new RoundedBoxGeometry(w > 1.2 ? 0.6 : 0.7, 0.13, 0.36, 2, 0.06), MATS.linen(), at((s * w) / 4, 0.68, -0.76));
  b.add(new THREE.BoxGeometry(w + 0.16, 1.0, 0.08), MAT.darkWood(), at(0, 0.6, -1.07));
}
/** A bookcase against a wall facing +z when ry is 0, its shelves full of books in the enamel colors. */
function bookcase(b: Batch, x: number, y: number, z: number, ry: number, w: number, h: number) {
  const at = (dx: number, dy: number, dz: number) => M(x, y, z, 0, ry).multiply(M(dx, dy, dz));
  b.add(new THREE.BoxGeometry(w, h, 0.34), MAT.darkWood(), at(0, h / 2, 0));
  const rows = Math.floor(h / 0.42), n = Math.floor((w - 0.2) / 0.1);
  for (let i = 0; i < rows; i++) for (let k = 0; k < n; k++) b.add(new THREE.BoxGeometry(0.07 + (k % 3) * 0.015, 0.3, 0.24), [ENAMEL.cherry, ENAMEL.mint, ENAMEL.butter, MATS.fabric(), ENAMEL.sky][(i * 3 + k) % 5], at(-w / 2 + 0.14 + k * 0.1, 0.22 + i * 0.42, 0.06));
}
/** A small lamp: a shade that glows at night. */
function lampAt(b: Batch, x: number, y: number, z: number) {
  b.add(new THREE.CylinderGeometry(0.025, 0.06, 0.3, 8), MAT.brass(), M(x, y + 0.15, z));
  b.add(new THREE.CylinderGeometry(0.11, 0.16, 0.2, 12), INSIDE(), M(x, y + 0.38, z));
}

function bungalow(home: Home) {
  const shell = new Batch(), front = new Batch(), roofB = new Batch(), inside = new Batch(), back = new Batch();
  const x0 = HOUSE.x - HOUSE.w / 2, x1 = HOUSE.x + HOUSE.w / 2, zb = HOUSE.z - HOUSE.d / 2, zf = HOUSE.front, zc = HOUSE.z;
  const fl = FLOOR(), top = fl + 3.0, ground = fl - 0.62;
  const S = MATS.shakes(), T = MATS.trim(), R = MATS.roof();
  // The foundation of river stone, and the floor.
  shell.add(new THREE.BoxGeometry(HOUSE.w + 0.3, 1.5, HOUSE.d + 0.3), MAT.stone(), M(HOUSE.x, fl - 0.78, zc), 0.6);
  // Outside walls. Back: the kitchen's window, the door to the screened porch, the laundry's and the bathroom's windows.
  // West: the living room's window and the kitchen's over the sink; east: the bedroom's and the bathroom's.
  wall(shell, "x", zb, x0, x1, fl, top, [{ a: -4.8, b: -3.8, lo: fl + 1.1, hi: fl + 2.3 }, { a: -0.5, b: 0.5, lo: fl, hi: fl + 2.2 }, { a: 2.2, b: 3.2, lo: fl + 1.5, hi: fl + 2.3 }, { a: 4.6, b: 5.6, lo: fl + 1.4, hi: fl + 2.3 }], S);
  wall(shell, "z", x0, zb, zf, fl, top, [{ a: -17.2, b: -14.6, lo: fl + 1.2, hi: fl + 2.3 }, { a: -9.1, b: -7.3, lo: fl + 1, hi: fl + 2.4 }], S);
  wall(shell, "z", x1, zb, zf, fl, top, [{ a: -17.1, b: -15.9, lo: fl + 1.5, hi: fl + 2.3 }, { a: -9.8, b: -8.0, lo: fl + 1.2, hi: fl + 2.4 }], S);
  window3(shell, "x", zb - 0.12, -4.3, fl + 1.1, fl + 2.3, 1.0, -1);
  window3(shell, "x", zb - 0.12, 2.7, fl + 1.5, fl + 2.3, 1.0, -1);
  window3(shell, "x", zb - 0.12, 5.1, fl + 1.4, fl + 2.3, 1.0, -1);
  window3(shell, "z", x0 - 0.12, -15.9, fl + 1.2, fl + 2.3, 2.6, -1);
  window3(shell, "z", x0 - 0.12, -8.2, fl + 1, fl + 2.4, 1.8, -1);
  window3(shell, "z", x1 + 0.12, -16.5, fl + 1.5, fl + 2.3, 1.2, 1);
  window3(shell, "z", x1 + 0.12, -8.9, fl + 1.2, fl + 2.4, 1.8, 1);
  shell.add(new THREE.BoxGeometry(0.95, 2.15, 0.06), MATS.door(), M(0, fl + 1.08, zb - 0.03));
  shell.add(new THREE.BoxGeometry(0.6, 0.8, 0.03), windowMat(), M(0, fl + 1.55, zb - 0.07));
  for (const s of [-1, 1]) shell.add(new THREE.BoxGeometry(0.14, 2.3, 0.1), T, M(s * 0.56, fl + 1.15, zb - 0.1));
  shell.add(new THREE.BoxGeometry(1.3, 0.2, 0.12), T, M(0, fl + 2.32, zb - 0.1));
  // Corner boards and a water table along the bottom.
  for (const [x, z] of [[x0, zb], [x1, zb], [x0, zf], [x1, zf]]) shell.add(new THREE.BoxGeometry(0.3, 3.0, 0.3), T, M(x, fl + 1.5, z));
  for (const s of [-1, 1]) {
    shell.add(new THREE.BoxGeometry(HOUSE.w + 0.34, 0.18, 0.12), T, M(HOUSE.x, fl + 0.09, zc + s * (HOUSE.d / 2 + 0.11)));
    shell.add(new THREE.BoxGeometry(0.12, 0.18, HOUSE.d + 0.34), T, M(HOUSE.x + s * (HOUSE.w / 2 + 0.11), fl + 0.09, zc));
  }
  // The front wall: the living room's wide window, the door with its sidelights, the bedroom's window.
  wall(front, "x", zf, x0, x1, fl, top, [{ a: -5.3, b: -2.3, lo: fl + 0.9, hi: fl + 2.4 }, { a: -0.55, b: 0.55, lo: fl, hi: fl + 2.25 }, { a: 2.4, b: 5.0, lo: fl + 1.05, hi: fl + 2.4 }], S);
  window3(front, "x", zf + 0.12, -3.8, fl + 0.9, fl + 2.4, 3.0, 1);
  window3(front, "x", zf + 0.12, 3.7, fl + 1.05, fl + 2.4, 2.6, 1);
  front.add(new THREE.BoxGeometry(1.0, 2.2, 0.08), MATS.door(), M(0.02, fl + 1.1, zf + 0.04));
  for (let i = 0; i < 3; i++) front.add(new THREE.BoxGeometry(0.22, 0.34, 0.03), windowMat(), M(-0.26 + i * 0.26, fl + 1.86, zf + 0.09));
  front.add(new THREE.SphereGeometry(0.04, 8, 6), MAT.brass(), M(0.4, fl + 1.05, zf + 0.12));
  for (const s of [-1, 1]) front.add(new THREE.BoxGeometry(0.16, 2.4, 0.1), T, M(s * 0.6, fl + 1.2, zf + 0.12));
  front.add(new THREE.BoxGeometry(1.5, 0.22, 0.14), T, M(0, fl + 2.38, zf + 0.12));

  // The porch: deep, set in from the house's corners so it sits under the front gable's roofline, on stone piers with
  // tapered columns, a railing, and wide steps; under a shed roof of its own, lower and less steep than the house's.
  const pz0 = zf, pz1 = zf + PORCH, cz = pz1 - 0.4, PW = PORCH_W, pe = PW / 2 - 0.4;
  front.add(new THREE.BoxGeometry(PW, 0.14, PORCH), MAT.wood(), M(HOUSE.x, fl - 0.07, (pz0 + pz1) / 2), 0.8);
  front.add(new THREE.BoxGeometry(PW, fl - 0.14 - ground + 0.3, 0.12), MAT.stone(), M(HOUSE.x, (ground - 0.3 + fl - 0.14) / 2, pz1 - 0.06), 0.6);
  for (const s of [-1, 1]) front.add(new THREE.BoxGeometry(0.12, fl - 0.14 - ground + 0.3, PORCH), MAT.stone(), M(s * (PW / 2 - 0.06), (ground - 0.3 + fl - 0.14) / 2, (pz0 + pz1) / 2), 0.6);
  const cols = [-pe, -1.9, 1.9, pe];
  for (const x of cols) {
    front.add(new THREE.BoxGeometry(0.72, fl + 0.95 - ground + 0.3, 0.72), MAT.stone(), M(x, (ground - 0.3 + fl + 0.95) / 2, cz), 0.6);
    front.add(new THREE.BoxGeometry(0.82, 0.08, 0.82), T, M(x, fl + 0.99, cz));
    front.add(new THREE.CylinderGeometry(0.17, 0.27, 1.5, 4, 1).rotateY(Math.PI / 4), T, M(x, fl + 1.78, cz));
  }
  front.add(new THREE.BoxGeometry(PW + 0.2, 0.3, 0.3), T, M(HOUSE.x, fl + 2.68, cz));
  const rail = (ax: number, az: number, bx: number, bz: number) => {
    const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    front.add(new THREE.BoxGeometry(0.12, 0.08, len), T, M(mx, fl + 0.82, mz, 0, ry));
    front.add(new THREE.BoxGeometry(0.1, 0.06, len), T, M(mx, fl + 0.12, mz, 0, ry));
    for (let t = 0.16; t < len - 0.1; t += 0.16) front.add(new THREE.BoxGeometry(0.045, 0.7, 0.045), T, M(ax + ((bx - ax) * t) / len, fl + 0.47, az + ((bz - az) * t) / len));
  };
  rail(-pe, cz, -1.9, cz);
  rail(1.9, cz, pe, cz);
  for (const s of [-1, 1]) rail(s * pe, pz0 + 0.2, s * pe, cz);
  for (let i = 0; i < 4; i++) {
    const y = fl - 0.155 * (i + 1), z = pz1 + 0.3 + i * 0.32;
    front.add(new THREE.BoxGeometry(3.2, Math.max(0.1, y - ground + 0.25), 0.34), MAT.stone(), M(0, (y + ground - 0.25) / 2, z), 0.6);
  }
  // The porch roof: a shed from the front wall down to the beam, its ceiling of beadboard, rafter tails along its edge.
  // Its pitch is low, so where it meets the house it tucks in under the front gable's bargeboards. It lifts away with the
  // house's roof, so the front rooms show from the front too.
  const KP = 0.17, over = 0.45, prun = PORCH + over, pyA = fl + 2.83 + KP * (PORCH - 0.4), pslope = Math.atan(KP);
  roofB.add(new THREE.BoxGeometry(PW + 0.8, 0.14, Math.hypot(prun, prun * KP)), R, M(HOUSE.x, pyA - (KP * prun) / 2, zf + prun / 2, pslope, 0, 0), 2);
  roofB.add(new THREE.BoxGeometry(PW, 0.04, PORCH - 0.55), MATS.rafter(), M(HOUSE.x, fl + 2.62, zf + (PORCH - 0.55) / 2));
  roofB.add(new THREE.BoxGeometry(PW + 0.8, 0.2, 0.06), T, M(HOUSE.x, pyA - KP * prun - 0.06, zf + prun + 0.02));
  for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.06, 0.2, prun), T, M(s * (PW / 2 + 0.4), pyA - (KP * prun) / 2 - 0.06, zf + prun / 2, pslope, 0, 0));
  for (let x = -PW / 2 - 0.1; x <= PW / 2 + 0.15; x += 0.6) roofB.add(new THREE.BoxGeometry(0.07, 0.12, 0.5), MATS.rafter(), M(x, pyA - KP * (prun - 0.25) - 0.12, zf + prun - 0.25, pslope, 0, 0));
  // Porch furniture: two rockers and a little table, a swing hung from the ceiling, and a doormat.
  for (const [x, ry] of [[-3.65, 0.4], [-2.35, -0.3]] as const) {
    front.add(new THREE.BoxGeometry(0.62, 0.06, 0.6), MAT.darkWood(), M(x, fl + 0.45, pz0 + 1.8, 0, ry));
    front.add(new THREE.BoxGeometry(0.62, 0.7, 0.06), MAT.darkWood(), M(x, fl + 0.82, pz0 + 1.52, -0.18, ry));
    for (const s of [-1, 1]) front.add(new THREE.BoxGeometry(0.05, 0.08, 0.8), MAT.darkWood(), M(x + s * 0.3, fl + 0.06, pz0 + 1.8, 0, ry));
  }
  front.add(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 16), MAT.darkWood(), M(-3.0, fl + 0.55, pz0 + 2.75));
  front.add(new THREE.CylinderGeometry(0.04, 0.05, 0.52, 8), MAT.darkWood(), M(-3.0, fl + 0.27, pz0 + 2.75));
  front.add(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 12), ENAMEL.aqua, M(-2.92, fl + 0.65, pz0 + 2.7));
  front.add(new THREE.BoxGeometry(1.8, 0.07, 0.55), MAT.wood(), M(3.0, fl + 0.5, pz0 + 1.0));
  front.add(new THREE.BoxGeometry(1.8, 0.55, 0.06), MAT.wood(), M(3.0, fl + 0.8, pz0 + 0.76, -0.15));
  for (const s of [-1, 1]) front.add(new THREE.CylinderGeometry(0.008, 0.008, 2.1, 4), MAT.brass(), M(3.0 + s * 0.85, fl + 1.57, pz0 + 1.0));
  front.add(new THREE.BoxGeometry(1.1, 0.02, 0.6), MATS.fabric(), M(0, fl + 0.01, pz0 + 0.55));

  // The roof: a front gable, its ridge running front to back, at the old pitch, with wide eaves on rafter tails, and
  // bargeboards and knee braces at each gable end. Over the attic floor, four rooms, each lit by a wide gabled dormer:
  // two on the east slope and two on the west.
  const K = 0.62, eave = 0.7, run = HOUSE.w / 2 + eave, eaveY = top - eave * K, ridgeY = eaveY + run * K, slope = Math.atan(K), len = Math.hypot(run, run * K);
  const roofAt = (x: number) => ridgeY - Math.abs(x - HOUSE.x) * K;
  const rl = HOUSE.d + 1.2;
  for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(len, 0.16, rl), R, M(HOUSE.x + (s * run) / 2, (ridgeY + eaveY) / 2, zc, 0, 0, -s * slope), 2);
  roofB.add(new THREE.BoxGeometry(0.3, 0.06, rl), R, M(HOUSE.x, ridgeY + 0.05, zc), 2); // the ridge, capped in shingles
  for (let z = zb - 0.3; z <= zf + 0.35; z += 0.6) for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.55, 0.14, 0.07), MATS.rafter(), M(HOUSE.x + s * (run - 0.25), eaveY - 0.1, z, 0, 0, -s * slope));
  for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.06, 0.2, rl), T, M(HOUSE.x + s * (run + 0.02), eaveY - 0.02, zc));
  for (const [ez, dir] of [[zf, 1], [zb, -1]] as const) {
    // The gable wall in shakes, a ganged window into the upstairs hall, a vent, the bargeboards and the knee braces.
    const tri = new THREE.Shape([new THREE.Vector2(x0, top), new THREE.Vector2(x1, top), new THREE.Vector2(HOUSE.x, ridgeY - 0.1)]);
    roofB.add(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), S, M(0, 0, ez - 0.1), 0.5);
    window3(roofB, "x", ez + dir * 0.12, -0.75, top + 1.15, top + 2.25, 1.4, dir);
    window3(roofB, "x", ez + dir * 0.12, 0.75, top + 1.15, top + 2.25, 1.4, dir);
    roofB.add(new THREE.BoxGeometry(0.7, 0.36, 0.08), T, M(HOUSE.x, ridgeY - 0.85, ez + dir * 0.14));
    for (let i = 0; i < 3; i++) roofB.add(new THREE.BoxGeometry(0.56, 0.04, 0.05), MATS.bronze(), M(HOUSE.x, ridgeY - 0.95 + i * 0.1, ez + dir * 0.19));
    const gz = ez + dir * 0.6;
    for (const s of [-1, 1]) {
      roofB.add(new THREE.BoxGeometry(len, 0.3, 0.08), T, M(HOUSE.x + (s * run) / 2, (ridgeY + eaveY) / 2 - 0.12, gz + dir * 0.02, 0, 0, -s * slope));
      for (const bx of [2.4, 5.4]) roofB.add(new THREE.BoxGeometry(0.12, 0.12, 0.85), T, M(HOUSE.x + s * bx, roofAt(bx) - 0.42, ez + dir * 0.32, dir * 0.7, 0, 0));
    }
  }
  // The two chimneys of red brick, one each side of the hall in the wall between the front rooms and the back ones,
  // rising through the ridge's slopes; each has four fireplaces, one into each room it stands between, upstairs and down.
  const XW = -12.4, CH = 1.9, CW = 1.1, CD = 1.2, cz0 = XW - 0.05, stackTop = ridgeY + 0.75, stackY = top + 2.45;
  for (const s of [-1, 1]) {
    roofB.add(new THREE.BoxGeometry(CW, stackTop - stackY, CD), MATS.brick(), M(s * CH, (stackTop + stackY) / 2, cz0), 0.6);
    roofB.add(new THREE.BoxGeometry(CW + 0.16, 0.1, CD + 0.16), MATS.brick(), M(s * CH, stackTop - 0.2, cz0), 0.6);
    roofB.add(new THREE.BoxGeometry(CW - 0.3, 0.06, CD - 0.3), MATS.soot(), M(s * CH, stackTop + 0.01, cz0));
    home.chimneys.push([s * CH, stackTop + 0.15, cz0]);
  }
  /** A fireplace in a chimney's face (at z face, facing +z when d is 1): a tile surround, the firebox with a fire, a
   *  mantel, and a brick hearth. */
  const fireplace = (b: Batch, x: number, y: number, face: number, d: number) => {
    const at = (dx: number, dy: number, dz: number) => M(x + dx, y + dy, face + d * dz);
    b.add(new THREE.BoxGeometry(0.98, 1.0, 0.04), MATS.tile(), at(0, 0.55, 0.02), 0.5);
    b.add(new THREE.BoxGeometry(0.6, 0.6, 0.04), MATS.soot(), at(0, 0.38, 0.04));
    b.add(new THREE.BoxGeometry(0.34, 0.18, 0.06), MATS.fire(), at(0, 0.2, 0.07));
    for (const k of [-1, 1]) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), MAT.darkWood(), at(0, 0.14, 0.09 + k * 0.03).multiply(M(0, 0, 0, 0, k * 0.3, Math.PI / 2)));
    b.add(new THREE.BoxGeometry(1.25, 0.08, 0.26), MAT.darkWood(), at(0, 1.1, 0.13));
    b.add(new THREE.BoxGeometry(1.15, 0.06, 0.5), MATS.brick(), at(0, 0.03, 0.25), 0.6);
  };
  // The dormers: wide, with a pair of windows each and a gable of their own, framing the upstairs rooms.
  const dormers = new Batch();
  const DW = 3.6, dFace = HOUSE.w / 2 - 0.5, dy1 = top + 2.45, dRise = 0.9, DZ = [zc + 3.4, zc - 3.4];
  for (const s of [-1, 1]) for (const dz of DZ) {
    const xi = (ridgeY - dy1) / K - 0.2, xr = (ridgeY - dy1 - dRise) / K;
    dormers.add(new THREE.BoxGeometry(dFace - xi, dy1 - top - 0.1, DW), S, M(s * (xi + dFace) / 2, (top + 0.1 + dy1) / 2, dz), 0.5);
    for (const u of [-0.68, 0.68]) window3(dormers, "z", s * (dFace + 0.12), dz + u, top + 0.75, dy1 - 0.2, 1.15, s);
    const sh = new THREE.Shape([new THREE.Vector2(-DW / 2 - 0.25, 0), new THREE.Vector2(DW / 2 + 0.25, 0), new THREE.Vector2(0, dRise)]);
    dormers.add(new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false }), S, M(s * (dFace - 0.05), dy1, dz, 0, (s * Math.PI) / 2, 0), 0.5);
    const hs = DW / 2 + 0.3, da = Math.atan2(dRise + 0.05, hs), dl = Math.hypot(hs, dRise + 0.05), xo = dFace + 0.35;
    for (const k of [-1, 1]) {
      dormers.add(new THREE.BoxGeometry(xo - xr, 0.12, dl), R, M(s * (xo + xr) / 2, dy1 + dRise / 2 + 0.04, dz + (k * hs) / 2, k * da, 0, 0), 2);
      dormers.add(new THREE.BoxGeometry(0.08, 0.22, dl), T, M(s * (xo + 0.02), dy1 + dRise / 2 - 0.06, dz + (k * hs) / 2, k * da, 0, 0));
      dormers.add(new THREE.BoxGeometry(0.12, 0.12, 0.6), T, M(s * (dFace + 0.2), dy1 - 0.25, dz + k * (DW / 2 - 0.15), 0, 0, -s * 0.7).multiply(M(0, 0, 0, 0, Math.PI / 2, 0)));
    }
    dormers.add(new THREE.BoxGeometry(0.14, 0.14, DW + 0.5), T, M(s * (dFace + 0.12), dy1 + 0.02, dz));
  }
  const dormerG = dormers.build();

  // ---- Inside, downstairs: the hall from the front door to the back, the stair up along it, and five rooms: the living
  // room and a bedroom at the front, the kitchen at the back on the west, a bathroom with the laundry and a corner
  // bathroom (reached only from the bedroom) at the back on the east. A brick chimney stands in the wall between front and
  // back on each side of the hall, with a fireplace into each room, and a door beside it joins the two rooms.
  const P = MATS.plaster();
  inside.add(new THREE.BoxGeometry(HOUSE.w - 0.3, 0.05, HOUSE.d - 0.3), MATS.floor(), M(HOUSE.x, fl + 0.025, zc));
  inside.add(new THREE.BoxGeometry(5.2, 0.052, 6.8), MATS.checker(), M(-3.7, fl + 0.03, -15.95), 1.2);
  inside.add(new THREE.BoxGeometry(5.2, 0.052, 6.8), MATS.bathTile(), M(3.7, fl + 0.03, -15.95), 1.5);
  wall(inside, "z", -1, zb, zf, fl, top, [{ a: -18.4, b: -17.4, lo: fl, hi: fl + 2.1 }, { a: -7.4, b: -5.9, lo: fl, hi: fl + 2.3 }], P, 0.12, 0);
  wall(inside, "z", 1, zb, zf, fl, top, [{ a: -16.5, b: -15.6, lo: fl, hi: fl + 2.1 }, { a: -7.1, b: -6.2, lo: fl, hi: fl + 2.1 }], P, 0.12, 0);
  wall(inside, "x", XW, x0, -1, fl, top, [{ a: -4.5, b: -3.6, lo: fl, hi: fl + 2.1 }], P, 0.12, 0);
  wall(inside, "x", XW, 1, x1, fl, top, [{ a: 4.5, b: 5.3, lo: fl, hi: fl + 2.1 }], P, 0.12, 0);
  wall(inside, "z", 3.8, zb, XW, fl, top, [], P, 0.12, 0); // between the two bathrooms
  for (let i = 0; i < 14; i++) inside.add(new THREE.BoxGeometry(0.95, 0.21, 0.28), MAT.wood(), M(-0.47, fl + 0.11 + i * 0.214, -11.33 - i * 0.26));
  inside.add(new THREE.BoxGeometry(0.05, 0.9, 3.8), MAT.darkWood(), M(0.04, fl + 2.1, -13.0, Math.atan2(3.0, 3.64), 0, 0));
  // The chimneys' lower stories, wider here where they meet the hall's walls, and their four fireplaces.
  const DX = 1.755;
  for (const s of [-1, 1]) {
    inside.add(new THREE.BoxGeometry(2.45 - 1.06, top - fl, CD), MATS.brick(), M(s * DX, (fl + top) / 2, cz0), 0.6);
    fireplace(inside, s * DX, fl, cz0 + CD / 2, 1);
    fireplace(inside, s * DX, fl, cz0 - CD / 2, -1);
  }
  // Living room (front, west): a sofa and an armchair round the coffee table set for a game, facing the fire.
  const LX = -2.7, LZ = -9.5;
  inside.add(new THREE.BoxGeometry(3.0, 0.02, 3.0), MATS.rug(), M(LX, fl + 0.06, LZ));
  inside.add(new RoundedBoxGeometry(1.3, 0.12, 0.75, 2, 0.04), MAT.darkWood(), M(LX, fl + 0.46, LZ));
  for (const [dx, dz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) inside.add(new THREE.BoxGeometry(0.07, 0.4, 0.07), MAT.darkWood(), M(LX + dx, fl + 0.2, LZ + dz));
  inside.add(new THREE.BoxGeometry(0.5, 0.012, 0.5), MATS.board(), M(LX - 0.15, fl + 0.53, LZ));
  for (let i = 0; i < 5; i++) inside.add(new THREE.BoxGeometry(0.07, 0.006, 0.1), MAT.paint(), M(LX + 0.4 + i * 0.012, fl + 0.535 + i * 0.006, LZ + 0.2 + i * 0.03, 0, i * 0.3));
  inside.add(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 10), ENAMEL.coral, M(LX + 0.4, fl + 0.58, LZ - 0.25));
  sofa(inside, LX, fl, -7.7, Math.PI, 2.0);
  sofa(inside, -4.55, fl, LZ - 0.2, Math.PI / 2, 0.95);
  inside.add(lathe([[0.18, 0], [0.04, 0.05], [0.03, 1.5], [0.24, 1.5], [0.16, 1.8], [0.02, 1.8]], 10), MAT.brass(), M(-5.7, fl, -6.3));
  bookcase(inside, x0 + 0.3, fl, -11.0, Math.PI / 2, 1.4, 1.9);
  // Kitchen (back, west): counters along the back wall, the sink under the west window, an island, and the appliances
  // in their colors.
  const counter = (x: number, z: number, w: number, d: number) => {
    inside.add(new THREE.BoxGeometry(w, 0.86, d), MAT.paint(), M(x, fl + 0.43, z));
    inside.add(new THREE.BoxGeometry(w + 0.04, 0.05, d + 0.04), MAT.wood(), M(x, fl + 0.885, z));
  };
  const KB = zb + 0.45, KZ = -15.6; // the counters along the back wall; the island
  counter(-1.7, KB, 1.2, 0.65);
  counter(-3.62, KB, 0.75, 0.65);
  counter(-4.96, KB, 0.68, 0.65);
  counter(-5.95, -15.9, 0.65, 5.2);
  counter(-3.3, KZ, 1.8, 0.9);
  inside.add(new THREE.BoxGeometry(0.4, 0.04, 0.8), MAT.chrome(), M(-5.95, fl + 0.9, -15.9));
  inside.add(lathe([[0.02, 0], [0.02, 0.28], [0.14, 0.32]], 8), MAT.chrome(), M(-6.15, fl + 0.9, -15.9, 0, Math.PI));
  const appliance = (id: string, build: (b: Batch) => void) => {
    const b = new Batch();
    build(b);
    const g = b.build();
    g.name = "appliance:" + id;
    g.userData.product = id;
    home.appliances.push(g);
    return g;
  };
  const kitchen = new THREE.Group();
  kitchen.add(appliance("fridge-mint", (b) => {
    const fz = zb + 0.5;
    b.add(new RoundedBoxGeometry(0.9, 1.85, 0.75, 4, 0.12), ENAMEL.mint, M(-5.85, fl + 0.93, fz));
    b.add(new THREE.BoxGeometry(0.86, 0.02, 0.02), MAT.chrome(), M(-5.85, fl + 1.32, fz + 0.39));
    for (const y of [1.0, 1.6]) b.add(new RoundedBoxGeometry(0.05, 0.3, 0.06, 2, 0.02), MAT.chrome(), M(-5.5, fl + y, fz + 0.41));
  }));
  kitchen.add(appliance("range-cherry", (b) => {
    const x = -2.78;
    b.add(new RoundedBoxGeometry(0.95, 0.9, 0.68, 3, 0.06), ENAMEL.cherry, M(x, fl + 0.45, KB));
    b.add(new RoundedBoxGeometry(0.95, 0.24, 0.12, 2, 0.04), ENAMEL.cherry, M(x, fl + 1.02, KB - 0.3));
    b.add(new THREE.BoxGeometry(0.7, 0.3, 0.02), windowMat(), M(x, fl + 0.45, KB + 0.35));
    for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), MAT.chrome(), M(x - 0.3 + i * 0.2, fl + 0.82, KB + 0.35, Math.PI / 2, 0, 0));
    for (const [dx, dz] of [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]]) b.add(new THREE.TorusGeometry(0.09, 0.012, 4, 16), MATS.rubber(), M(x + dx, fl + 0.91, KB + dz, Math.PI / 2, 0, 0));
    b.add(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 14), ENAMEL.aqua, M(x + 0.22, fl + 1.0, KB - 0.15));
  }));
  kitchen.add(appliance("dishwasher-sky", (b) => {
    b.add(new RoundedBoxGeometry(0.62, 0.84, 0.64, 3, 0.05), ENAMEL.sky, M(-4.31, fl + 0.43, KB));
    b.add(new THREE.BoxGeometry(0.5, 0.03, 0.04), MAT.chrome(), M(-4.31, fl + 0.78, KB + 0.35));
  }));
  kitchen.add(appliance("mixer-butter", (b) => {
    b.add(new RoundedBoxGeometry(0.2, 0.05, 0.32, 2, 0.02), ENAMEL.butter, M(-2.9, fl + 0.94, KZ + 0.1));
    b.add(new RoundedBoxGeometry(0.11, 0.28, 0.11, 2, 0.04), ENAMEL.butter, M(-2.9, fl + 1.08, KZ - 0.02));
    b.add(new RoundedBoxGeometry(0.14, 0.11, 0.34, 2, 0.05), ENAMEL.butter, M(-2.9, fl + 1.24, KZ + 0.1));
    b.add(lathe([[0.04, 0], [0.11, 0.04], [0.12, 0.16]], 16), MAT.chrome(), M(-2.9, fl + 0.97, KZ + 0.2));
  }));
  kitchen.add(appliance("toaster-coral", (b) => {
    b.add(new RoundedBoxGeometry(0.3, 0.2, 0.18, 3, 0.06), ENAMEL.coral, M(-3.75, fl + 1.0, KZ - 0.1));
    for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.2, 0.01, 0.025), MATS.rubber(), M(-3.75, fl + 1.105, KZ - 0.1 + s * 0.04));
  }));
  kitchen.add(appliance("kettle-aqua", (b) => {
    b.add(lathe([[0.09, 0], [0.11, 0.05], [0.1, 0.16], [0.05, 0.22], [0.02, 0.24]], 16), ENAMEL.aqua, M(-1.6, fl + 0.91, KB));
    b.add(new THREE.TorusGeometry(0.07, 0.012, 6, 16, Math.PI), MATS.rubber(), M(-1.6, fl + 1.12, KB));
  }));
  for (const x of [-2.8, -3.9]) {
    inside.add(new THREE.CylinderGeometry(0.006, 0.006, 0.8, 4), MATS.rubber(), M(x, top - 0.4, KZ));
    inside.add(lathe([[0.02, 0], [0.16, -0.06], [0.2, -0.2]], 16).scale(1, -1, 1), ENAMEL.mint, M(x, top - 0.8, KZ));
    inside.add(new THREE.SphereGeometry(0.07, 10, 8), INSIDE(), M(x, top - 0.95, KZ));
  }
  // Bedroom (front, east): the bed against the east wall under its window between nightstands, a dresser by the hall
  // door, an armchair by the fire, and the door through to its own bathroom.
  bed(inside, 5.3, fl, -8.9, -Math.PI / 2, 1.64, MATS.quilt());
  for (const s of [-1, 1]) {
    inside.add(new THREE.BoxGeometry(0.4, 0.55, 0.5), MAT.darkWood(), M(6.05, fl + 0.28, -8.9 + s * 1.2));
    lampAt(inside, 6.05, fl + 0.55, -8.9 + s * 1.2);
  }
  inside.add(new THREE.BoxGeometry(0.5, 0.95, 1.4), MAT.darkWood(), M(1.36, fl + 0.48, -9.0));
  inside.add(new THREE.BoxGeometry(1.6, 0.02, 2.4), MATS.rug(), M(3.7, fl + 0.06, -8.9));
  sofa(inside, 2.9, fl, -10.1, Math.PI + 0.35, 0.85);
  // Bathroom and laundry (back, east, off the hall): a pedestal sink and a toilet, a glass shower, and the washer and
  // dryer in enamel under the back window.
  const sink = (b: Batch, x: number, z: number, ry: number) => {
    const at = (dx: number, dy: number, dz: number) => M(x, fl + dy, z, 0, ry).multiply(M(dx, 0, dz));
    b.add(lathe([[0.12, 0], [0.07, 0.1], [0.06, 0.7], [0.1, 0.78]], 14), MATS.porcelain(), at(0, 0, 0));
    b.add(new RoundedBoxGeometry(0.56, 0.14, 0.44, 2, 0.05), MATS.porcelain(), at(0, 0.84, 0.04));
    b.add(lathe([[0.015, 0], [0.015, 0.16], [0.07, 0.2]], 8), MAT.chrome(), at(0, 0.91, -0.12));
    b.add(new THREE.BoxGeometry(0.5, 0.65, 0.03), windowMat(), at(0, 1.5, -0.2)); // a mirror
  };
  const toilet = (b: Batch, x: number, z: number, ry: number) => {
    const at = (dx: number, dy: number, dz: number) => M(x, fl + dy, z, 0, ry).multiply(M(dx, 0, dz));
    b.add(lathe([[0.13, 0], [0.11, 0.2], [0.18, 0.38], [0.19, 0.42]], 16), MATS.porcelain(), at(0, 0, 0.08).multiply(M(0, 0, 0)).scale(new THREE.Vector3(1, 1, 1.25)));
    b.add(new THREE.TorusGeometry(0.16, 0.035, 6, 20).scale(1, 1.3, 1), MAT.wood(), at(0, 0.44, 0.1).multiply(M(0, 0, 0, Math.PI / 2, 0, 0)));
    b.add(new RoundedBoxGeometry(0.46, 0.4, 0.2, 2, 0.04), MATS.porcelain(), at(0, 0.72, -0.2));
  };
  sink(inside, 3.45, -14.2, -Math.PI / 2);
  toilet(inside, 3.42, -15.3, -Math.PI / 2);
  inside.add(new THREE.BoxGeometry(0.98, 0.1, 0.98), MATS.porcelain(), M(3.25, fl + 0.05, -17.3));
  for (const [dx, dz, w, ry] of [[-0.49, 0, 0.98, Math.PI / 2], [0, 0.49, 0.98, 0]] as const) inside.add(new THREE.BoxGeometry(w, 1.9, 0.02), MATS.mesh(), M(3.25 + dx, fl + 1.05, -17.3 + dz, 0, ry));
  inside.add(lathe([[0.02, 0], [0.02, 0.3], [0.08, 0.34]], 8), MAT.chrome(), M(3.68, fl + 1.75, -17.3, 0, 0, Math.PI / 2));
  inside.add(new THREE.BoxGeometry(0.7, 0.03, 0.45), MATS.fabric(), M(2.2, fl + 0.06, -15.3));
  const machine = (id: string, x: number, m: THREE.Material) =>
    kitchen.add(appliance(id, (b) => {
      const z = zb + 0.48;
      b.add(new RoundedBoxGeometry(0.68, 0.9, 0.66, 3, 0.05), m, M(x, fl + 0.45, z));
      b.add(new THREE.TorusGeometry(0.2, 0.035, 8, 24), MAT.chrome(), M(x, fl + 0.42, z + 0.34));
      b.add(new THREE.CircleGeometry(0.19, 24), windowMat(), M(x, fl + 0.42, z + 0.335));
      b.add(new THREE.BoxGeometry(0.6, 0.12, 0.04), MATS.trim(), M(x, fl + 0.8, z + 0.33));
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), MAT.chrome(), M(x + 0.2, fl + 0.8, z + 0.36, Math.PI / 2, 0, 0));
    }));
  machine("washer-sky", 1.55, ENAMEL.sky);
  machine("dryer-butter", 2.3, ENAMEL.butter);
  // The corner bathroom (back, east, through the bedroom): a clawfoot tub under the back window, a vanity under the
  // east one, and a toilet.
  inside.add(lathe([[0, 0], [0.34, 0.02], [0.38, 0.5], [0.4, 0.56], [0.36, 0.56], [0.32, 0.14], [0, 0.12]], 20).scale(2.1, 1, 1), MATS.porcelain(), M(5.3, fl + 0.12, -18.65));
  for (const dx of [-0.55, 0.55]) for (const dz of [-0.2, 0.2]) inside.add(new THREE.SphereGeometry(0.06, 8, 6), MAT.brass(), M(5.3 + dx, fl + 0.07, -18.65 + dz));
  inside.add(lathe([[0.015, 0], [0.015, 0.25], [0.09, 0.3]], 8), MAT.brass(), M(6.05, fl + 0.66, -18.65, 0, Math.PI));
  inside.add(new THREE.BoxGeometry(0.5, 0.82, 1.1), MAT.darkWood(), M(6.1, fl + 0.41, -16.5));
  inside.add(new THREE.BoxGeometry(0.54, 0.05, 1.14), MATS.porcelain(), M(6.1, fl + 0.85, -16.5));
  inside.add(lathe([[0.015, 0], [0.015, 0.2], [0.07, 0.24]], 8), MAT.chrome(), M(6.28, fl + 0.87, -16.5, 0, Math.PI));
  toilet(inside, 6.05, -14.4, -Math.PI / 2);
  inside.add(new THREE.BoxGeometry(0.9, 0.03, 0.6), MATS.fabric(), M(4.9, fl + 0.06, -17.6));
  for (const y of [1.0, 1.4]) inside.add(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), MAT.brass(), M(3.9, fl + y, -16.2, Math.PI / 2, 0, 0));
  inside.add(new THREE.BoxGeometry(0.03, 0.5, 0.5), MATS.linen(), M(3.92, fl + 1.15, -16.2));
  home.roomLights.push(new THREE.Vector3(LX, fl + 2.2, LZ), new THREE.Vector3(3.7, fl + 2.2, -9), new THREE.Vector3(-3.7, fl + 2.2, -16), new THREE.Vector3(2.4, fl + 2.2, -16.5), new THREE.Vector3(5.1, fl + 2.2, -16.5));

  // ---- Upstairs, under the roof: a hall over the stair, and four rooms, one at each dormer, behind knee walls
  const attic = new Batch(), au = top + 0.12;
  const hole = { x0: -0.95, x1: 0.05, z0: -14.9, z1: -11.2 };
  const slab = (ax: number, bx: number, az: number, bz: number) => attic.add(new THREE.BoxGeometry(bx - ax, 0.12, bz - az), MATS.floor(), M((ax + bx) / 2, top + 0.06, (az + bz) / 2));
  slab(x0 + 0.15, x1 - 0.15, hole.z1, zf - 0.15);
  slab(x0 + 0.15, x1 - 0.15, zb + 0.15, hole.z0);
  slab(x0 + 0.15, hole.x0, hole.z0, hole.z1);
  slab(hole.x1, x1 - 0.15, hole.z0, hole.z1);
  attic.add(new THREE.BoxGeometry(0.05, 0.9, hole.z1 - hole.z0), MAT.darkWood(), M(hole.x1, au + 0.45, (hole.z0 + hole.z1) / 2));
  const knee = 4.6, kneeH = roofAt(knee) - 0.12 - au;
  for (const s of [-1, 1]) {
    // Knee walls, broken where the dormers open each room out to its windows.
    const gaps = DZ.map((dz) => [dz - DW / 2, dz + DW / 2]).sort((a, b) => a[0] - b[0]);
    let z = zb + 0.15;
    for (const [g0, g1] of [...gaps, [zf - 0.15, zf]]) {
      if (g0 - z > 0.05) attic.add(new THREE.BoxGeometry(0.1, kneeH, g0 - z), P, M(s * knee, au + kneeH / 2, (z + g0) / 2));
      z = g1;
    }
    // The hall's walls, with a door into each room, and the wall between each side's two rooms.
    wall(attic, "z", s * 1.3, zb + 0.15, zf - 0.15, au, au + 2.6, [{ a: -16.3, b: -15.4, lo: au, hi: au + 2.05 }, { a: -11.3, b: -10.4, lo: au, hi: au + 2.05 }], P, 0.1, 0);
    // That wall runs up to the roof's slope, round the chimney, with a door on its outer side joining the two rooms.
    const ceil = (x: number) => (x >= knee ? au + kneeH : roofAt(x) - 0.15);
    for (const [xa, xb, ya] of [[1.3, 2.55, au], [2.55, 3.25, au + 2.05], [3.25, knee, au]]) {
      const xw = new THREE.Shape([new THREE.Vector2(s * xa, ya), new THREE.Vector2(s * xb, ya), new THREE.Vector2(s * xb, ceil(xb)), new THREE.Vector2(s * xa, ceil(xa))]);
      attic.add(new THREE.ExtrudeGeometry(xw, { depth: 0.1, bevelEnabled: false }), P, M(0, 0, XW - 0.05));
    }
    // The chimney's upper story and its two fireplaces.
    attic.add(new THREE.BoxGeometry(CW, stackY - top, CD), MATS.brick(), M(s * CH, (top + stackY) / 2, cz0), 0.6);
    fireplace(attic, s * CH, au, cz0 + CD / 2, 1);
    fireplace(attic, s * CH, au, cz0 - CD / 2, -1);
  }
  // Front west: a children's room, two beds under quilts, a desk in the dormer and a toy chest.
  bed(attic, -2.8, au, -6.65, -Math.PI / 2, 0.95, ENAMEL.sky);
  bed(attic, -2.8, au, -8.05, -Math.PI / 2, 0.95, ENAMEL.coral);
  attic.add(new THREE.BoxGeometry(1.6, 0.02, 2.2), MATS.rug(), M(-3.1, au + 0.02, -9.7));
  attic.add(new THREE.BoxGeometry(0.6, 0.05, 1.3), MAT.wood(), M(-5.35, au + 0.74, DZ[0]));
  for (const k of [-1, 1]) attic.add(new THREE.BoxGeometry(0.55, 0.72, 0.05), MAT.wood(), M(-5.35, au + 0.36, DZ[0] + k * 0.6));
  lampAt(attic, -5.4, au + 0.76, DZ[0] - 0.4);
  attic.add(new RoundedBoxGeometry(0.8, 0.45, 0.45, 2, 0.05), ENAMEL.butter, M(-4.0, au + 0.23, -10.8, 0, Math.PI / 2));
  // Front east: a guest room, a double bed, a dresser, and an armchair in the dormer.
  bed(attic, 2.55, au, -8.6, Math.PI / 2, 1.5, MATS.quilt());
  sofa(attic, 5.25, au, DZ[0], -Math.PI / 2, 0.85);
  attic.add(new THREE.BoxGeometry(1.2, 0.85, 0.48), MAT.darkWood(), M(2.6, au + 0.43, zf - 0.45));
  lampAt(attic, 2.2, au + 0.85, zf - 0.45);
  // Back west: an art and sewing room, an easel in the dormer's light, a worktable with a sewing machine, a dress form.
  const ex = -5.1, ez = DZ[1];
  for (const k of [-1, 1]) attic.add(new THREE.BoxGeometry(0.04, 1.7, 0.04), MAT.wood(), M(ex, au + 0.85, ez + k * 0.32, 0, 0, 0.12).multiply(M(0, 0, 0, k * 0.15, 0, 0)));
  attic.add(new THREE.BoxGeometry(0.04, 1.6, 0.04), MAT.wood(), M(ex - 0.3, au + 0.8, ez, 0, 0, -0.2));
  attic.add(new THREE.BoxGeometry(0.03, 0.7, 0.9), MATS.painting(), M(ex + 0.06, au + 1.2, ez, 0, 0, 0.12));
  attic.add(new THREE.BoxGeometry(1.6, 0.06, 0.8), MAT.wood(), M(-2.9, au + 0.76, -17.4));
  for (const dx of [-0.75, 0.75]) for (const dz of [-0.35, 0.35]) attic.add(new THREE.BoxGeometry(0.05, 0.74, 0.05), MAT.wood(), M(-2.9 + dx, au + 0.37, -17.4 + dz));
  attic.add(new RoundedBoxGeometry(0.42, 0.28, 0.2, 3, 0.07), ENAMEL.mint, M(-3.1, au + 0.94, -17.4));
  for (const [i, m] of [ENAMEL.cherry, ENAMEL.butter, ENAMEL.sky].entries()) attic.add(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), m, M(-2.4, au + 0.86 + i * 0.0, -17.6 + i * 0.16, 0, 0, Math.PI / 2));
  attic.add(lathe([[0.02, 0], [0.18, 0.02], [0.03, 0.05], [0.03, 0.85], [0.15, 0.95], [0.2, 1.2], [0.16, 1.45], [0.06, 1.55], [0, 1.58]], 14), MATS.linen(), M(-1.95, au, -18.8));
  // Back east: a reading and music room, a window seat in the dormer, an upright piano, books, and an armchair.
  attic.add(new THREE.BoxGeometry(0.6, 0.45, 2.6), MAT.darkWood(), M(5.4, au + 0.23, DZ[1]));
  attic.add(new RoundedBoxGeometry(0.58, 0.1, 2.5, 2, 0.04), MATS.fabric(), M(5.4, au + 0.5, DZ[1]));
  for (const k of [-0.8, 0.8]) attic.add(new RoundedBoxGeometry(0.16, 0.36, 0.5, 2, 0.06), ENAMEL.coral, M(5.62, au + 0.7, DZ[1] + k));
  attic.add(new THREE.BoxGeometry(1.5, 1.25, 0.6), MAT.darkWood(), M(2.9, au + 0.63, zb + 0.5));
  attic.add(new THREE.BoxGeometry(1.4, 0.04, 0.25), MATS.linen(), M(2.9, au + 0.76, zb + 0.88));
  attic.add(new THREE.BoxGeometry(0.6, 0.5, 0.36), MAT.darkWood(), M(2.9, au + 0.25, zb + 1.5));
  bookcase(attic, 1.55, au, -14.4, Math.PI / 2, 1.4, 1.3);
  sofa(attic, 2.6, au, -16.4, Math.PI / 2, 0.85);
  home.roomLights.push(new THREE.Vector3(-3.0, au + 1.6, zc), new THREE.Vector3(3.0, au + 1.6, zc));

  // ---- The screened porch on the back: a deck off the hall, screens between posts over a shake kick wall, a screen door
  // to steps down on the east, a table, and a shed roof like the front porch's.
  const B = BACK_PORCH, bz0 = zb, bz1 = zb - B.d, bcx = (B.x0 + B.x1) / 2, bw = B.x1 - B.x0;
  back.add(new THREE.BoxGeometry(bw, 0.14, B.d), MAT.wood(), M(bcx, fl - 0.07, (bz0 + bz1) / 2), 0.8);
  back.add(new THREE.BoxGeometry(bw, fl - ground + 0.3, B.d - 0.1), MAT.stone(), M(bcx, (ground - 0.3 + fl - 0.14) / 2, (bz0 + bz1) / 2 + 0.05), 0.6);
  const posts: [number, number][] = [[B.x0 + 0.1, bz1 + 0.1], [-0.95, bz1 + 0.1], [0.95, bz1 + 0.1], [B.x1 - 0.1, bz1 + 0.1], [B.x0 + 0.1, bz0 - 1.6], [B.x1 - 0.1, bz0 - 1.6], [B.x1 - 0.1, bz1 + 1.1]];
  for (const [x, z] of posts) back.add(new THREE.BoxGeometry(0.2, 2.6, 0.2), T, M(x, fl + 1.3, z));
  const sides: [number, number, number, number, boolean][] = [
    [B.x0 + 0.1, bz1 + 0.1, B.x1 - 0.1, bz1 + 0.1, false], // the back
    [B.x0 + 0.1, bz0, B.x0 + 0.1, bz1 + 0.1, false], // the west side
    [B.x1 - 0.1, bz0, B.x1 - 0.1, bz0 - 1.6, false], // the east side, by the house
    [B.x1 - 0.1, bz1 + 1.1, B.x1 - 0.1, bz1 + 0.1, false],
    [B.x1 - 0.1, bz0 - 1.6, B.x1 - 0.1, bz1 + 1.1, true], // the screen door
  ];
  for (const [ax, az, bx, bz, door] of sides) {
    const len = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (!door) back.add(new THREE.BoxGeometry(0.1, 0.75, len), S, M(mx, fl + 0.38, mz, 0, ry), 0.5);
    back.add(new THREE.BoxGeometry(0.12, 0.08, len), T, M(mx, fl + (door ? 1.1 : 0.79), mz, 0, ry));
    back.add(new THREE.BoxGeometry(0.02, door ? 2.2 : 1.66, len), MATS.mesh(), M(mx, fl + (door ? 1.12 : 1.64), mz, 0, ry));
    if (door) for (const t of [0.06, len - 0.06]) back.add(new THREE.BoxGeometry(0.08, 2.2, 0.08), MAT.wood(), M(ax + ((bx - ax) * t) / len, fl + 1.12, az + ((bz - az) * t) / len));
    back.add(new THREE.BoxGeometry(0.16, 0.2, len + 0.1), T, M(mx, fl + 2.55, mz, 0, ry));
  }
  for (let i = 0; i < 3; i++) back.add(new THREE.BoxGeometry(0.34, Math.max(0.1, fl - 0.16 * (i + 1) - ground + 0.25), 1.0), MAT.stone(), M(B.x1 + 0.2 + i * 0.32, (fl - 0.16 * (i + 1) + ground - 0.25) / 2, bz0 - 1.95), 0.6);
  const brun = B.d + over, byA = fl + 2.72 + KP * brun;
  // Its roof lifts away with the house's, to look in.
  roofB.add(new THREE.BoxGeometry(bw + 0.8, 0.14, Math.hypot(brun, brun * KP)), R, M(bcx, byA - (KP * brun) / 2, bz0 - brun / 2, -pslope, 0, 0), 2);
  roofB.add(new THREE.BoxGeometry(bw + 0.8, 0.2, 0.06), T, M(bcx, byA - KP * brun - 0.06, bz0 - brun - 0.02));
  back.add(new THREE.CylinderGeometry(0.45, 0.45, 0.05, 20), MAT.wood(), M(-1.2, fl + 0.74, bz0 - 1.8));
  back.add(new THREE.CylinderGeometry(0.06, 0.1, 0.72, 8), MAT.darkWood(), M(-1.2, fl + 0.36, bz0 - 1.8));
  back.add(new THREE.CylinderGeometry(0.09, 0.07, 0.16, 12), ENAMEL.butter, M(-1.1, fl + 0.85, bz0 - 1.75));
  for (const [x, z, ry] of [[-2.1, bz0 - 1.8, Math.PI / 2], [-1.2, bz0 - 2.7, 0]] as const) {
    const ch = missionBench(0.5);
    ch.updateMatrixWorld();
    ch.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh) back.add(mm.geometry, mm.material as THREE.Material, M(x, fl, z, 0, ry)); });
  }
  sofa(back, 1.6, fl, bz1 + 0.75, 0, 1.8);

  const shellG = shell.build(), frontG = front.build(), roofG = roofB.build(), insideG = inside.build(true, true), atticG = attic.build(), backG = back.build();
  frontG.name = "front";
  roofG.name = "roof";
  roofG.add(dormerG);
  // Lifting away: first the roof and its dormers (the upstairs rooms in view), then the upstairs too (the rooms below).
  home.cutaway.push(roofG);
  home.attic.push(atticG);
  const g = new THREE.Group();
  g.add(shellG, frontG, roofG, atticG, insideG, kitchen, backG);
  g.name = "house";
  return g;
}

function garage(home: Home) {
  const b = new Batch(), roof = new Batch();
  const { x, z, w, d } = GARAGE, x0 = x - w / 2, x1 = x + w / 2, zb = z - d / 2, zf = z + d / 2;
  const fl = heightAt(x, z + 3) + 0.08, top = fl + 3.1;
  const S = MATS.shakes(), T = MATS.trim();
  b.add(new THREE.BoxGeometry(w + 0.2, 0.9, d + 0.2), MATS.concrete(), M(x, fl - 0.45, z));
  wall(b, "x", zb, x0, x1, fl, top, [{ a: x - 1.2, b: x + 1.2, lo: fl + 1.4, hi: fl + 2.4 }], S);
  wall(b, "z", x0, zb, zf, fl, top, [{ a: z - 1, b: z + 0.6, lo: fl + 1.2, hi: fl + 2.4 }], S);
  wall(b, "z", x1, zb, zf, fl, top, [{ a: z - 1.4, b: z - 0.4, lo: fl, hi: fl + 2.2 }], S);
  window3(b, "x", zb - 0.12, x, fl + 1.4, fl + 2.4, 2.4, -1);
  window3(b, "z", x0 - 0.12, z - 0.2, fl + 1.2, fl + 2.4, 1.6, -1);
  b.add(new THREE.BoxGeometry(0.06, 2.2, 1.0), MATS.door(), M(x1 + 0.08, fl + 1.1, z - 0.9));
  // The front: the wide door rolled up, with a row of glass at its foot, under trim and a beam.
  wall(b, "x", zf, x0, x1, fl, top, [{ a: x - 2.8, b: x + 2.8, lo: fl, hi: fl + 2.6 }], S);
  b.add(new THREE.BoxGeometry(5.7, 0.08, 2.5), MATS.trim(), M(x, fl + 2.66, zf - 1.3));
  b.add(new THREE.BoxGeometry(5.8, 0.3, 0.3), T, M(x, fl + 2.75, zf + 0.12));
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.22, 2.6, 0.3), T, M(x + s * 2.92, fl + 1.3, zf + 0.12));
  // The service bay: a workbench with a pegboard of tools, a diagnostic screen, a lift with a bot on it, charging pads,
  // and a parts cabinet in brass.
  b.add(new THREE.BoxGeometry(w - 0.4, 0.1, d - 0.4), MATS.concrete(), M(x, fl + 0.05, z));
  b.add(new THREE.BoxGeometry(3.4, 0.08, 0.8), MAT.wood(), M(x + 0.6, fl + 0.92, zb + 0.6));
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.08, 0.9, 0.7), MAT.darkWood(), M(x + 0.6 + s * 1.6, fl + 0.45, zb + 0.6));
  b.add(new THREE.BoxGeometry(3.4, 1.2, 0.04), MATS.pegboard(), M(x + 0.6, fl + 1.8, zb + 0.2));
  const r = rng(5);
  for (let i = 0; i < 10; i++) b.add(new THREE.BoxGeometry(0.04, 0.22 + r() * 0.2, 0.04), i % 3 ? MATS.steel() : MAT.brass(), M(x - 0.9 + i * 0.32, fl + 1.8 + (r() - 0.5) * 0.4, zb + 0.25, 0, 0, (r() - 0.5) * 0.6));
  b.add(new THREE.BoxGeometry(0.9, 0.55, 0.04), MATS.screen(), M(x - 1.9, fl + 1.7, zb + 0.24));
  b.add(new THREE.BoxGeometry(1.0, 1.6, 0.5), MAT.brass(), M(x1 - 0.55, fl + 0.8, zb + 0.5));
  b.add(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 28), MATS.steel(), M(x - 1.9, fl + 0.55, z - 0.6));
  b.add(new THREE.CylinderGeometry(0.1, 0.12, 0.5, 10), MATS.steel(), M(x - 1.9, fl + 0.28, z - 0.6));
  const pads = [[x + 1.9, z + 1.4], [x + 1.9, z - 0.6], [x - 1.6, z + 1.9]];
  for (const [px, pz] of pads) {
    b.add(new THREE.CylinderGeometry(0.52, 0.56, 0.08, 32), MAT.ceramic(), M(px, fl + 0.14, pz));
    b.add(new THREE.TorusGeometry(0.5, 0.025, 6, 40), MAT.brass(), M(px, fl + 0.19, pz, Math.PI / 2, 0, 0));
    home.pads.push({ x: px, z: pz });
  }
  b.add(new THREE.SphereGeometry(0.12, 10, 8), INSIDE(), M(x, top - 0.4, z));
  home.roomLights.push(new THREE.Vector3(x, top - 0.6, z));
  // Front-gabled roof with rafter tails, knee braces, and a little cupola with a weathervane.
  const run = w / 2 + 0.6, rise = run * 0.5, slope = Math.atan2(rise, run), len = Math.hypot(rise, run);
  for (const s of [-1, 1]) roof.add(new THREE.BoxGeometry(len, 0.14, d + 1.2), MATS.roof(), M(x + (s * run) / 2, top + rise / 2 - 0.25, z, 0, 0, -s * slope), 2);
  for (const zz of [zb, zf]) {
    const sh = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, (w / 2) * 0.5)]);
    roof.add(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), S, M(x, top, zz - 0.1), 0.5);
    for (const s of [-1, 1]) roof.add(new THREE.BoxGeometry(0.12, 0.12, 0.9), T, M(x + s * 2.4, top - 0.2, zz + (zz === zf ? 0.4 : -0.4), 0, Math.PI / 2, s * 0.7));
  }
  roof.add(new THREE.BoxGeometry(0.9, 0.7, 0.9), T, M(x, top + rise + 0.1, z));
  roof.add(new THREE.ConeGeometry(0.75, 0.5, 4).rotateY(Math.PI / 4), MATS.roof(), M(x, top + rise + 0.7, z));
  roof.add(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 4), MAT.copper(), M(x, top + rise + 1.2, z));
  roof.add(new THREE.BoxGeometry(0.5, 0.18, 0.02), MAT.copper(), M(x, top + rise + 1.4, z));
  const g = new THREE.Group();
  const rg = roof.build();
  home.cutaway.push(rg);
  g.add(b.build(), rg);
  g.name = "garage";
  home.perch.set(x, top + rise + 1.0, z + 0.5);
  return g;
}

/** A ribbon laid on the ground along a line: the roads. */
function ribbon(line: readonly (readonly [number, number])[], width: number, step: number, lift: number, mat: THREE.Material, uvLen: number) {
  const pos: number[] = [], uvs: number[] = [], idx: number[] = [];
  const curve = new THREE.CatmullRomCurve3(line.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const total = curve.getLength(), n = Math.max(2, Math.round(total / step));
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const nx = -tan.z, nz = tan.x;
    for (const s of [-1, 1]) {
      const x = p.x + nx * (width / 2) * s, z = p.z + nz * (width / 2) * s;
      pos.push(x, heightAt(x, z) + lift, z);
      uvs.push(s > 0 ? 1 : 0, (t * total) / uvLen);
    }
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

/** A lantern post, craftsman style: a square post in dark bronze with a lantern of amber glass. */
export function lanternPost() {
  const b = new Batch();
  b.add(new THREE.BoxGeometry(0.3, 0.2, 0.3), MAT.stone(), M(0, 0.1, 0));
  b.add(new THREE.BoxGeometry(0.11, 1.7, 0.11), MATS.bronze(), M(0, 1.05, 0));
  b.add(new THREE.BoxGeometry(0.3, 0.42, 0.3), MATS.amber(), M(0, 2.1, 0));
  for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) b.add(new THREE.BoxGeometry(0.03, 0.46, 0.03), MATS.bronze(), M(dx, 2.1, dz));
  b.add(new THREE.ConeGeometry(0.3, 0.16, 4).rotateY(Math.PI / 4), MATS.bronze(), M(0, 2.4, 0));
  b.add(new THREE.BoxGeometry(0.36, 0.04, 0.36), MATS.bronze(), M(0, 1.88, 0));
  const g = b.build();
  g.userData.light = [0, 2.1, 0];
  return g;
}

/** A bench in the Mission style: square oak legs and arms, and slats in the back. Faces +z. */
export function missionBench(len = 1.6) {
  const b = new Batch();
  const W = MAT.wood();
  b.add(new THREE.BoxGeometry(len, 0.06, 0.5), W, M(0, 0.45, 0));
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) b.add(new THREE.BoxGeometry(0.07, sz < 0 ? 0.95 : 0.66, 0.07), W, M((sx * (len - 0.07)) / 2, sz < 0 ? 0.475 : 0.33, (sz * 0.43) / 2));
    b.add(new THREE.BoxGeometry(0.09, 0.05, 0.56), W, M((sx * (len - 0.07)) / 2, 0.68, 0.02));
    for (let i = 0; i < 3; i++) b.add(new THREE.BoxGeometry(0.03, 0.22, 0.03), W, M((sx * (len - 0.07)) / 2, 0.55, -0.12 + i * 0.12));
  }
  b.add(new THREE.BoxGeometry(len, 0.07, 0.04), W, M(0, 0.93, -0.22));
  for (let x = -len / 2 + 0.16; x < len / 2 - 0.1; x += 0.12) b.add(new THREE.BoxGeometry(0.04, 0.42, 0.02), W, M(x, 0.7, -0.22));
  return b.build();
}

/** The patio: a round oak table under a canvas umbrella (spring and summer), with three chairs. */
function patio(home: Home) {
  const b = new Batch();
  const { x, z } = PATIO, y = heightAt(x, z);
  b.add(new THREE.CylinderGeometry(0.85, 0.85, 0.06, 32), MAT.wood(), M(x, y + 0.97, z));
  b.add(new THREE.CylinderGeometry(0.08, 0.12, 0.94, 10), MAT.darkWood(), M(x, y + 0.47, z));
  b.add(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 16), MAT.darkWood(), M(x, y + 0.03, z));
  for (const a of [0.4, 0.4 + 2.1, 0.4 + 4.2]) {
    const cx = x + Math.sin(a) * 1.45, cz = z + Math.cos(a) * 1.45;
    const ch = missionBench(0.55);
    ch.updateMatrixWorld();
    ch.traverse((o) => { const mm = o as THREE.Mesh; if (mm.isMesh) b.add(mm.geometry, mm.material as THREE.Material, M(cx, heightAt(cx, cz), cz, 0, a + Math.PI)); });
  }
  const g = b.build();
  const u = new Batch();
  u.add(new THREE.CylinderGeometry(0.03, 0.03, 2.7, 10), MAT.wood(), M(x, y + 1.35, z));
  const canvas = new THREE.MeshStandardMaterial({ color: 0xe6dcc0, roughness: 0.85, side: THREE.DoubleSide });
  u.add(lathe([[0.02, 0.5], [0.8, 0.36], [1.9, 0]], 8).scale(1, -1, 1).translate(0, 0.5, 0), canvas, M(x, y + 2.2, z));
  const ug = u.build();
  ug.name = "umbrella";
  g.add(ug);
  home.umbrella = ug;
  return g;
}

/** Cedar raised beds for the kitchen garden: 24 of them, in a grid either side of its middle path. */
function raisedBeds() {
  const b = new Batch();
  for (const [x0, x1, z0, z1] of BEDS) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, y = heightAt(cx, cz);
    for (const [w, d, dx, dz] of [[x1 - x0, 0.06, 0, -(z1 - z0) / 2], [x1 - x0, 0.06, 0, (z1 - z0) / 2], [0.06, z1 - z0, -(x1 - x0) / 2, 0], [0.06, z1 - z0, (x1 - x0) / 2, 0]] as const) {
      b.add(new THREE.BoxGeometry(w + 0.06, 0.42, d + 0.06), MAT.wood(), M(cx + dx, y + 0.16, cz + dz));
    }
    b.add(new THREE.BoxGeometry(x1 - x0 - 0.06, 0.06, z1 - z0 - 0.06), MAT.soil(), M(cx, y + 0.3, cz));
  }
  return b.build();
}

/** The roads: the one the driveway meets, the one crossing it, a stop sign, a road sign, and a mailbox. */
function roads() {
  const g = new THREE.Group();
  g.add(ribbon([[ROAD_X, -700], [ROAD_X, 700]], 7, 3, 0.06, MATS.road(), 12));
  const cross = ribbon([[-700, CROSS_Z], [700, CROSS_Z]], 7, 3, 0.075, MATS.road(), 12);
  g.add(cross);
  // The crossing's middle, plain asphalt over both roads' lines.
  const mid = ribbon([[ROAD_X - 3.6, CROSS_Z], [ROAD_X + 3.6, CROSS_Z]], 7.2, 1, 0.09, std({ color: 0x3d3f41, roughness: 0.92 }), 12);
  g.add(mid);
  const b = new Batch();
  const sx = ROAD_X - 4.6, sz = CROSS_Z - 4.6, sy = heightAt(sx, sz);
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 2.3, 6), MATS.steel(), M(sx, sy + 1.15, sz));
  b.add(new THREE.CylinderGeometry(0.38, 0.38, 0.03, 8).rotateX(Math.PI / 2).rotateZ(Math.PI / 8), MATS.stop(), M(sx, sy + 2.2, sz + 0.03));
  const nx = ROAD_X + 4.6, nz = CROSS_Z + 4.6, ny = heightAt(nx, nz);
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 2.8, 6), MATS.steel(), M(nx, ny + 1.4, nz));
  b.add(new THREE.BoxGeometry(1.3, 0.24, 0.03), MATS.sign(), M(nx, ny + 2.7, nz));
  b.add(new THREE.BoxGeometry(0.03, 0.24, 1.3), MATS.sign(), M(nx, ny + 2.45, nz));
  const end = DRIVE[DRIVE.length - 1], mx = end[0] - 1.5, mz = end[1] + 2.6, my = heightAt(mx, mz);
  b.add(new THREE.BoxGeometry(0.1, 1.05, 0.1), MAT.darkWood(), M(mx, my + 0.52, mz));
  b.add(new RoundedBoxGeometry(0.5, 0.28, 0.24, 3, 0.1), ENAMEL.cherry, M(mx, my + 1.18, mz));
  b.add(new THREE.BoxGeometry(0.02, 0.18, 0.04), ENAMEL.butter, M(mx + 0.13, my + 1.4, mz + 0.13));
  g.add(b.build());
  return g;
}

/** The home, the garage, the patio, the beds, the roads, and the lantern posts along the walk and the drive. */
export function buildHome(): Home {
  const home: Home = { group: new THREE.Group(), cutaway: [], attic: [], lamps: [], roomLights: [], chimneys: [], appliances: [], umbrella: null, pads: [], perch: new THREE.Vector3() };
  home.group.add(bungalow(home), garage(home), patio(home), raisedBeds(), roads());
  for (const [x, z] of [[-1.9, 0.9], [1.9, 0.9], [9.2, 3.6], [17.8, -0.8], [19.6, 8.6], [26.6, 15.6], [35.2, 21.6], [42.4, 23.8], [-9.6, 4.3], [0.9, 13.6]] as const) {
    const l = lanternPost();
    l.position.set(x, heightAt(x, z), z);
    home.group.add(l);
    home.lamps.push(new THREE.Vector3(x, heightAt(x, z) + 2.1, z));
  }
  // Benches: at the far end of the kitchen garden's middle path, looking back up it to the house; by the pond; and by the drive.
  for (const [x, z, ry] of [[0, 14.4, Math.PI], [-12.6, 9.6, 0.9], [11.8, 6.2, -Math.PI / 2 + 0.2]] as const) {
    const b = missionBench();
    b.position.set(x, heightAt(x, z), z);
    b.rotation.y = ry;
    home.group.add(b);
  }
  return home;
}
