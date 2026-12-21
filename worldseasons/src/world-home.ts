import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Batch, M, MAT, canvasTex, lathe, rng, windowMat } from "./world-kit";
import { snowable } from "./world-nature";
import { BACK_PORCH, BEDS, CROSS_Z, DOCK, DRIVE, GARAGE, HOUSE, LAKE_Y, PATIO, PORCH, PORCH_W, ROAD_X, heightAt, makeDriveway } from "./world-land";

// The home: a craftsman bungalow, narrow and deep under a front-gabled roof, with a deep front porch set in under the
// gable on stone piers and tapered columns, under a shed roof of its own; horizontal lap siding in a darker tan, cream trim and a
// brick-red door, wide eaves, exposed rafter tails, bargeboards and knee braces; and a screened porch on the back. Two red
// brick chimneys either side of the center hall, eight fireplaces between them, and clear windows. Three rooms each side
// of the hall, front, center and back, on both floors. Downstairs, west: a living room with a coffee table set for games,
// a dining room, and a kitchen of vintage-colored appliances that are modern inside (and in the Shop); east: a study, the
// bedroom, and a bathroom with the laundry beside the bedroom's own corner bathroom. Upstairs, west: a children's room, a
// sewing room, an art studio; east: a guest room, a reading and music room, and a bathroom. The front and back rooms open
// out to wide dormers, two on each side of the ridge. The roof lifts away to show the upstairs, and the upstairs to show
// the rooms below (cutaway).
// Beside it, a detached garage where the bots are serviced and charged, and a driveway down to a country road that meets
// another at a crossroads.

const memo = <T,>(make: () => T) => { let v: T | undefined; return () => (v ??= make()); };
const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

const TEX = {
  /** Lap siding, horizontal, painted a darker tan: two meters of wall per repeat, twelve boards of about 17 cm. */
  siding: memo(() => canvasTex(256, 256, (c, w, h) => {
    const r = rng(41), n = 12, bh = h / n;
    c.fillStyle = "#9a8052"; c.fillRect(0, 0, w, h);
    for (let i = 0; i < n; i++) {
      const y = i * bh, t = r();
      const g = c.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, `rgb(${160 + t * 10},${137 + t * 8},${90 + t * 6})`);
      g.addColorStop(1, `rgb(${180 + t * 10},${155 + t * 8},${104 + t * 6})`);
      c.fillStyle = g; c.fillRect(0, y, w, bh);
      for (let k = 0; k < 7; k++) { c.fillStyle = `rgba(110,88,60,${0.04 + r() * 0.05})`; c.fillRect(0, y + 2 + r() * (bh - 4), w, 1); } // the grain
      c.fillStyle = "rgba(60,46,30,.45)"; c.fillRect(0, y, w, 2); // the shadow under the board above
      c.fillStyle = "rgba(255,240,210,.22)"; c.fillRect(0, y + bh - 1, w, 1); // the lit butt edge
    }
  })),
  /** A square of leaded stained glass: a border of ruby and cobalt squares round an amber field, a green diamond in
   *  the middle with a ruby flower at its heart, all in dark lead came. */
  stained: memo(() => canvasTex(256, 256, (c, w, h) => {
    const lead = "#2a2622", b = 34, n = 7, cell = (w - 2 * b) / n;
    c.fillStyle = "#e7b54a"; c.fillRect(0, 0, w, h);
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    g.addColorStop(0, "#f6dc8a"); g.addColorStop(1, "#d99a32");
    c.fillStyle = g; c.fillRect(b, b, w - 2 * b, h - 2 * b);
    // The border: corner squares in cobalt, the runs between in ruby and amethyst.
    for (let i = 0; i < n + 2; i++) for (const [x, y] of [[i, 0], [i, n + 1], [0, i], [n + 1, i]]) {
      const corner = (x === 0 || x === n + 1) && (y === 0 || y === n + 1);
      c.fillStyle = corner ? "#2348a8" : i % 2 ? "#b3202e" : "#6c3a9e";
      const px = x === 0 ? 0 : x === n + 1 ? w - b : b + (x - 1) * cell, py = y === 0 ? 0 : y === n + 1 ? h - b : b + (y - 1) * cell;
      c.fillRect(px, py, x === 0 || x === n + 1 ? b : cell, y === 0 || y === n + 1 ? b : cell);
    }
    // The diamond, and the flower at its heart.
    const cx = w / 2, cy = h / 2, d = 78;
    c.beginPath(); c.moveTo(cx, cy - d); c.lineTo(cx + d, cy); c.lineTo(cx, cy + d); c.lineTo(cx - d, cy); c.closePath();
    c.fillStyle = "#2f8a4c"; c.fill();
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      c.beginPath(); c.ellipse(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, 18, 10, a, 0, Math.PI * 2);
      c.fillStyle = k % 2 ? "#c8283a" : "#e0485a"; c.fill(); c.strokeStyle = lead; c.lineWidth = 3; c.stroke();
    }
    c.beginPath(); c.arc(cx, cy, 10, 0, Math.PI * 2); c.fillStyle = "#f2c230"; c.fill(); c.stroke();
    // The lead came.
    c.strokeStyle = lead; c.lineWidth = 4;
    c.strokeRect(2, 2, w - 4, h - 4); c.strokeRect(b, b, w - 2 * b, h - 2 * b);
    for (let i = 1; i < n; i++) {
      for (const t of [b + i * cell]) {
        c.beginPath(); c.moveTo(t, 0); c.lineTo(t, b); c.moveTo(t, h - b); c.lineTo(t, h); c.moveTo(0, t); c.lineTo(b, t); c.moveTo(w - b, t); c.lineTo(w, t); c.stroke();
      }
    }
    c.beginPath(); c.moveTo(cx, cy - d); c.lineTo(cx + d, cy); c.lineTo(cx, cy + d); c.lineTo(cx - d, cy); c.closePath(); c.stroke();
    c.beginPath(); c.moveTo(cx, b); c.lineTo(cx, cy - d); c.moveTo(cx, cy + d); c.lineTo(cx, h - b); c.moveTo(b, cy); c.lineTo(cx - d, cy); c.moveTo(cx + d, cy); c.lineTo(w - b, cy); c.stroke();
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
  /** Wallpaper: purple flowers and tan leaves on a tan ground, in a half-drop repeat. */
  floral: memo(() => canvasTex(256, 256, (c, w, h) => {
    const r = rng(23);
    c.fillStyle = "#d8c29c"; c.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) { c.fillStyle = "rgba(255,248,230,.18)"; c.fillRect(x, 0, 3, h); }
    const flower = (x: number, y: number, rad: number, petal: string, eye: string) => {
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        c.fillStyle = "#a88758";
        for (const a of [0.6, 2.4]) { c.beginPath(); c.ellipse(x + dx + Math.cos(a) * rad * 1.9, y + dy + Math.sin(a) * rad * 1.9, rad * 1.1, rad * 0.45, a, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = petal;
        for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + r() * 0.2; c.beginPath(); c.ellipse(x + dx + Math.cos(a) * rad * 0.8, y + dy + Math.sin(a) * rad * 0.8, rad * 0.75, rad * 0.5, a, 0, Math.PI * 2); c.fill(); }
        c.fillStyle = eye; c.beginPath(); c.arc(x + dx, y + dy, rad * 0.38, 0, Math.PI * 2); c.fill();
      }
    };
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = (i + 0.5) * (w / 4), y = (j + 0.5 + (i % 2) * 0.5) * (h / 4);
      (i + j) % 2 ? flower(x, y, 15, "#6b3c88", "#c9a463") : flower(x, y, 11, "#9a72b8", "#8a5a2e");
    }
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
  siding: memo(() => std({ map: TEX.siding(), color: 0xffffff, roughness: 0.8 })),
  trim: memo(() => std({ color: 0xf1e8d2, roughness: 0.55 })),
  door: memo(() => std({ color: 0x8e2f24, roughness: 0.45 })),
  stained: memo(() => std({ map: TEX.stained(), emissive: 0xffffff, emissiveMap: TEX.stained(), emissiveIntensity: 0.22, roughness: 0.2, transparent: true, opacity: 0.9 })),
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
  floral: memo(() => std({ map: TEX.floral(), color: 0xffffff, roughness: 0.85 })),
  soot: memo(() => std({ color: 0x17130f, roughness: 1 })),
  bathTile: memo(() => std({ map: TEX.bathTile(), color: 0xffffff, roughness: 0.25 })),
  porcelain: memo(() => phys({ color: 0xfbfaf6, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 })),
};
/** Flat paint for a room's walls, one material per color. */
const paints = new Map<number, THREE.Material>();
const paint = (hex: number) => {
  if (!paints.has(hex)) paints.set(hex, std({ color: hex, roughness: 0.92 }));
  return paints.get(hex)!;
};
/** A glazed mosaic for under a mantel: mostly the room's own color, a little lighter or darker tile to tile, with
 *  brighter colors mixed in and flecks of gold. */
const tiles = new Map<string, THREE.Material>();
const tile = (hex: number, ...bright: number[]) => {
  const key = [hex, ...bright].join(",");
  if (!tiles.has(key)) {
    const base = new THREE.Color(hex), r = rng(hex % 997 + bright.length);
    const rgb = (c: THREE.Color, k: number) => `rgb(${Math.min(255, c.r * 255 * k)},${Math.min(255, c.g * 255 * k)},${Math.min(255, c.b * 255 * k)})`;
    const map = canvasTex(256, 256, (c, w, h) => {
      const n = 8, tw = w / n;
      c.fillStyle = "#3b332b"; c.fillRect(0, 0, w, h);
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
        const t = r(), x = i * tw + 1.5, y = j * tw + 1.5;
        c.fillStyle = t < 0.55 || !bright.length ? rgb(base, 0.82 + r() * 0.36) : t < 0.9 ? rgb(new THREE.Color(bright[Math.floor(r() * bright.length)]), 0.9 + r() * 0.2) : "#d4a537";
        c.fillRect(x, y, tw - 3, tw - 3);
        c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(x, y, tw - 3, 2); // the glaze catching light
      }
      for (let k = 0; k < 90; k++) { c.fillStyle = r() < 0.5 ? "#f0c95a" : "#c8962c"; c.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } // gold flecks
    }, false);
    tiles.set(key, std({ map, color: 0xffffff, roughness: 0.22, metalness: 0.12 }));
  }
  return tiles.get(key)!;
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

/** A gable's bargeboards as one piece, so they meet at the peak with no gap: in its own plane, its middle line peaks
 *  at (0, peak) and falls k for each unit out to ±L, each board 2h thick across its length. Extrude it for depth. */
function bargeboard(L: number, peak: number, k: number, h: number) {
  const v = h * Math.hypot(1, k), P = (x: number, y: number) => new THREE.Vector2(x, y);
  return new THREE.Shape([P(0, peak + v), P(L, peak + v - L * k), P(L, peak - v - L * k), P(0, peak - v), P(-L, peak - v - L * k), P(-L, peak + v - L * k)]);
}

/** A craftsman window: a glass pane, its upper sash divided into three, and wide flat trim. */
/** The windows' glass: clear, faintly tinted, so the rooms show through; a little warm at night (set by season). */
export const GLASS = memo(() => phys({ color: 0xd6e6ea, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide, emissive: 0xffbd6e, emissiveIntensity: 0 }));
/** The ganged pair of windows in each gable (their openings, across from the house's middle), into the upstairs hall:
 *  inside its walls (at about 1.24 either side), with a little wall beyond each. */
const GABLE_WINS = [[-1.0, -0.05], [0.05, 1.0]] as const;
/** The windows' and doorways' trim inside the house: white. */
const INSIDE_TRIM = memo(() => std({ color: 0xf8f6f0, roughness: 0.5 }));
/** A window's trim inside, at the depth inner behind its glass (the room's face of the wall): jambs and a head lining the
 *  opening through the wall, so it shows no siding, a stool standing into the room with an apron under it, and casings.
 *  pos is the window's frame (u along the wall, y, d out from the glass). */
function insideTrim(bt: Batch, pos: (u: number, y: number, d: number) => THREE.Matrix4, lo: number, hi: number, w: number, inner: number) {
  const I = INSIDE_TRIM(), h = hi - lo;
  for (const k of [-1, 1]) bt.add(new THREE.BoxGeometry(0.024, h, inner), I, pos(k * (w / 2 - 0.012), (lo + hi) / 2, -inner / 2));
  bt.add(new THREE.BoxGeometry(w, 0.024, inner), I, pos(0, hi - 0.012, -inner / 2));
  bt.add(new THREE.BoxGeometry(w + 0.16, 0.035, inner + 0.06), I, pos(0, lo, -inner / 2 - 0.03));
  bt.add(new THREE.BoxGeometry(w + 0.08, 0.1, 0.02), I, pos(0, lo - 0.068, -inner - 0.01));
  for (const k of [-1, 1]) bt.add(new THREE.BoxGeometry(0.09, h + 0.1, 0.02), I, pos(k * (w / 2 + 0.045), (lo + hi + 0.1) / 2, -inner - 0.01));
  bt.add(new THREE.BoxGeometry(w + 0.18, 0.1, 0.02), I, pos(0, hi + 0.05, -inner - 0.01));
}
/** A window, its glass at at (1 cm out from the wall's face), out the way it faces. inner, where given, is how far behind the
 *  glass the room's face of the wall is: the window is trimmed inside too (insideTrim). */
function window3(bt: Batch, along: "x" | "z", at: number, c: number, lo: number, hi: number, w: number, out: number, inner?: number) {
  const pos = (u: number, y: number, d = 0) => (along === "x" ? M(c + u, y, at + d * out) : M(at + d * out, y, c + u, 0, Math.PI / 2));
  const h = hi - lo;
  bt.add(new THREE.BoxGeometry(w, h, 0.02), GLASS(), pos(0, (lo + hi) / 2));
  // The trim sits back against the wall, whose face is 1 cm behind the glass (at): head, cap and casings flat on the
  // siding, the sill standing out a little more.
  const T = MATS.trim();
  bt.add(new THREE.BoxGeometry(w + 0.36, 0.16, 0.08), T, pos(0, hi + 0.08, 0.03));
  bt.add(new THREE.BoxGeometry(w + 0.5, 0.06, 0.12), T, pos(0, hi + 0.19, 0.05));
  bt.add(new THREE.BoxGeometry(w + 0.3, 0.07, 0.18), T, pos(0, lo - 0.03, 0.06));
  for (const s of [-1, 1]) bt.add(new THREE.BoxGeometry(0.16, h + 0.1, 0.08), T, pos(s * (w / 2 + 0.08), (lo + hi) / 2, 0.03));
  const split = lo + h * 0.62;
  bt.add(new THREE.BoxGeometry(w, 0.06, 0.05), T, pos(0, split, 0.025));
  for (const s of [-1, 1]) bt.add(new THREE.BoxGeometry(0.04, hi - split, 0.04), T, pos((s * w) / 6, (split + hi) / 2, 0.02));
  if (inner) insideTrim(bt, pos, lo, hi, w, inner);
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
  /** Doors that now and then close and open again: each frame, tick them with the time passed. */
  movers: { tick: (dt: number) => void }[];
};

/** A door that stands open most of the time (about 95%) and now and then closes, waits a moment, and opens again.
 *  apply(t) shows it at t, 0 open and 1 closed; move is the seconds a close or an open takes, hold the seconds it
 *  stays closed. */
function mover(apply: (t: number) => void, move: number, hold: number) {
  const away = move * 2 + hold, dwell = () => away * 19 * (0.5 + Math.random()); // open about 19 times as long as not
  let state = 0, left = dwell() * Math.random(); // 0 open, 1 closing, 2 closed, 3 opening
  apply(0);
  return {
    tick(dt: number) {
      left -= dt;
      if (left <= 0) { state = (state + 1) % 4; left = state === 0 ? dwell() : state === 2 ? hold : move; }
      const k = state === 1 || state === 3 ? 1 - Math.max(0, left) / move : 0, e = k * k * (3 - 2 * k);
      apply(state === 0 ? 0 : state === 1 ? e : state === 2 ? 1 : 1 - e);
    },
  };
}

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
  b.add(new THREE.BoxGeometry(w + 0.16, 0.86, 0.08), MAT.darkWood(), at(0, 0.53, -1.07)); // under a low sill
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
  const S = MATS.siding(), T = MATS.trim(), R = MATS.roof();
  // The downstairs walls are noted as they're built, so each room can be given its own wall covering on its side.
  const plan: { along: "x" | "z"; at: number; a: number; b: number; holes: Opening[] }[] = [];
  const walled = (bt: Batch, along: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, holes: Opening[], mat: THREE.Material, t = 0.22, uv = 0.5) => {
    plan.push({ along, at, a, b, holes });
    wall(bt, along, at, a, b, y0, y1, holes, mat, t, uv);
  };
  // The foundation of river stone, and the floor.
  shell.add(new THREE.BoxGeometry(HOUSE.w + 0.3, 1.5, HOUSE.d + 0.3), MAT.stone(), M(HOUSE.x, fl - 0.78, zc), 0.6);
  // Outside walls, their sills low (the kitchen's just above its counters). Back: the kitchen's three windows, the door to the screened porch, the laundry's and the bathroom's
  // windows. West: the living room's window, the dining room's two and the kitchen's one; east: the study's, the
  // bedroom's and the bathroom's.
  walled(shell, "x", zb, x0, x1, fl, top, [{ a: -4.8, b: -3.8, lo: fl + 0.95, hi: fl + 2.3 }, { a: -3.6, b: -2.8, lo: fl + 0.95, hi: fl + 2.3 }, { a: -2.5, b: -1.7, lo: fl + 0.95, hi: fl + 2.3 }, { a: -0.5, b: 0.5, lo: fl, hi: fl + 2.2 }, { a: 2.2, b: 3.2, lo: fl + 1.2, hi: fl + 2.3 }, { a: 4.6, b: 5.6, lo: fl + 1.1, hi: fl + 2.3 }], S);
  walled(shell, "z", x0, zb, zf, fl, top, [{ a: -18.05, b: -16.85, lo: fl + 0.95, hi: fl + 2.3 }, { a: -14.45, b: -13.55, lo: fl + 0.7, hi: fl + 2.4 }, { a: -12.45, b: -11.55, lo: fl + 0.7, hi: fl + 2.4 }, { a: -8.8, b: -7.6, lo: fl + 0.7, hi: fl + 2.4 }], S);
  walled(shell, "z", x1, zb, zf, fl, top, [{ a: -17.1, b: -15.9, lo: fl + 1.2, hi: fl + 2.3 }, { a: -13.6, b: -12.4, lo: fl + 1, hi: fl + 2.4 }, { a: -9.8, b: -8.0, lo: fl + 0.9, hi: fl + 2.4 }], S);
  window3(shell, "x", zb - 0.12, -4.3, fl + 0.95, fl + 2.3, 1.0, -1, 0.241);
  window3(shell, "x", zb - 0.12, -3.2, fl + 0.95, fl + 2.3, 0.8, -1, 0.241);
  window3(shell, "x", zb - 0.12, -2.1, fl + 0.95, fl + 2.3, 0.8, -1, 0.241);
  window3(shell, "z", x0 - 0.12, -17.45, fl + 0.95, fl + 2.3, 1.2, -1, 0.241);
  window3(shell, "z", x0 - 0.12, -14.0, fl + 0.7, fl + 2.4, 0.9, -1, 0.241);
  window3(shell, "z", x0 - 0.12, -12.0, fl + 0.7, fl + 2.4, 0.9, -1, 0.241);
  window3(shell, "z", x1 + 0.12, -13.0, fl + 1, fl + 2.4, 1.2, 1, 0.241);
  window3(shell, "x", zb - 0.12, 2.7, fl + 1.2, fl + 2.3, 1.0, -1, 0.241);
  window3(shell, "x", zb - 0.12, 5.1, fl + 1.1, fl + 2.3, 1.0, -1, 0.241);
  window3(shell, "z", x0 - 0.12, -8.2, fl + 0.7, fl + 2.4, 1.2, -1, 0.241);
  window3(shell, "z", x1 + 0.12, -16.5, fl + 1.2, fl + 2.3, 1.2, 1, 0.241);
  window3(shell, "z", x1 + 0.12, -8.9, fl + 0.9, fl + 2.4, 1.8, 1, 0.241);
  shell.add(new THREE.BoxGeometry(0.95, 2.15, 0.06), MATS.door(), M(0, fl + 1.08, zb - 0.03));
  shell.add(new THREE.BoxGeometry(0.6, 0.8, 0.03), windowMat(), M(0, fl + 1.55, zb - 0.07));
  for (const s of [-1, 1]) shell.add(new THREE.BoxGeometry(0.14, 2.3, 0.1), T, M(s * 0.56, fl + 1.15, zb - 0.1));
  shell.add(new THREE.BoxGeometry(1.3, 0.2, 0.12), T, M(0, fl + 2.32, zb - 0.1));
  // Corner boards and a water table along the bottom.
  for (const [x, z] of [[x0, zb], [x1, zb], [x0, zf], [x1, zf]]) shell.add(new THREE.BoxGeometry(0.3, 3.0, 0.3), T, M(x, fl + 1.5, z));
  // The water table front and back stops at the doors, between their casings: none across their feet.
  const wt0 = HOUSE.x - HOUSE.w / 2 - 0.17, wt1 = HOUSE.x + HOUSE.w / 2 + 0.17;
  const doorGaps = { [-1]: [-0.49, 0.49], [1]: [0.06, 1.18] } as Record<number, [number, number]>; // the back door's; the front door's (DPOST / 2 to its outer casing)
  for (const s of [-1, 1]) {
    const [g0, g1] = doorGaps[s];
    for (const [a, b] of [[wt0, g0], [g1, wt1]]) shell.add(new THREE.BoxGeometry(b - a, 0.18, 0.12), T, M((a + b) / 2, fl + 0.09, zc + s * (HOUSE.d / 2 + 0.11)));
    shell.add(new THREE.BoxGeometry(0.12, 0.18, HOUSE.d + 0.34), T, M(HOUSE.x + s * (HOUSE.w / 2 + 0.11), fl + 0.09, zc));
  }
  // The front wall: the living room's window; the door, and to its left a square of stained glass as wide as the door,
  // the pair centered under one head and sharing the post between them; the study's window. Both fit within the entrance.
  const DWD = 1.06, DPOST = 0.12, dcx = (DPOST + DWD) / 2, doorTop = fl + 2.2; // the door's width, the shared post's, the door's center
  walled(front, "x", zf, x0, x1, fl, top, [{ a: -4.35, b: -3.25, lo: fl + 0.6, hi: fl + 2.4 }, { a: -dcx - DWD / 2, b: -DPOST / 2, lo: doorTop - DWD, hi: doorTop }, { a: DPOST / 2, b: dcx + DWD / 2, lo: fl, hi: doorTop }, { a: 3.15, b: 4.25, lo: fl + 0.75, hi: fl + 2.4 }], S);
  window3(front, "x", zf + 0.12, -3.8, fl + 0.6, fl + 2.4, 1.1, 1, 0.241);
  window3(front, "x", zf + 0.12, 3.7, fl + 0.75, fl + 2.4, 1.1, 1, 0.241);
  front.add(new THREE.BoxGeometry(DWD, 2.2, 0.08), MATS.door(), M(dcx, fl + 1.1, zf + 0.04));
  for (let i = -1; i <= 1; i++) front.add(new THREE.BoxGeometry(0.2, 0.34, 0.03), windowMat(), M(dcx + i * 0.24, fl + 1.86, zf + 0.09));
  front.add(new THREE.SphereGeometry(0.04, 8, 6), MAT.brass(), M(dcx + DWD / 2 - 0.1, fl + 1.05, zf + 0.12));
  front.add(new THREE.BoxGeometry(DWD, DWD, 0.03), MATS.stained(), M(-dcx, doorTop - DWD / 2, zf));
  const outer = dcx + DWD / 2 + 0.07;
  front.add(new THREE.BoxGeometry(DPOST, 2.4, 0.1), T, M(0, fl + 1.2, zf + 0.12)); // the shared post
  front.add(new THREE.BoxGeometry(0.14, 2.4, 0.1), T, M(outer, fl + 1.2, zf + 0.12));
  front.add(new THREE.BoxGeometry(0.14, DWD + 0.2, 0.1), T, M(-outer, doorTop - DWD / 2 + 0.1, zf + 0.12));
  front.add(new THREE.BoxGeometry(DWD + 0.3, 0.07, 0.18), T, M(-dcx, doorTop - DWD - 0.03, zf + 0.15)); // the glass's sill
  front.add(new THREE.BoxGeometry(2 * outer + 0.4, 0.22, 0.14), T, M(0, fl + 2.38, zf + 0.12)); // one head over both
  // Inside, the pair is cased in white: a post between, jambs at either side, a head, and a stool under the glass.
  const inZ = zf - 0.11 - 0.025, wood = std({ color: 0xf8f6f0, roughness: 0.5 }); // white, like every door's inside
  front.add(new THREE.BoxGeometry(DPOST, doorTop - fl, 0.05), wood, M(0, (fl + doorTop) / 2, inZ));
  front.add(new THREE.BoxGeometry(0.08, doorTop - fl, 0.05), wood, M(dcx + DWD / 2 + 0.04, (fl + doorTop) / 2, inZ));
  front.add(new THREE.BoxGeometry(0.08, DWD + 0.04, 0.05), wood, M(-dcx - DWD / 2 - 0.04, doorTop - DWD / 2 - 0.02, inZ));
  front.add(new THREE.BoxGeometry(2 * (dcx + DWD / 2) + 0.24, 0.12, 0.05), wood, M(0, doorTop + 0.06, inZ));
  front.add(new THREE.BoxGeometry(DWD + 0.16, 0.04, 0.12), wood, M(-dcx, doorTop - DWD - 0.02, zf - 0.11 - 0.06));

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
  // The porch roof: a shed from the front wall down to the beam, open beneath to its rafters and the boards they carry.
  // Its pitch is low, so where it meets the house it tucks in under the front gable's bargeboards. It lifts away with the
  // house's roof, so the front rooms show from the front too.
  const KP = 0.17, over = 0.45, prun = PORCH + over, pyA = fl + 2.83 + KP * (PORCH - 0.4), pslope = Math.atan(KP);
  roofB.add(new THREE.BoxGeometry(PW + 0.8, 0.14, Math.hypot(prun, prun * KP)), R, M(HOUSE.x, pyA - (KP * prun) / 2, zf + prun / 2, pslope, 0, 0), 2);
  roofB.add(new THREE.BoxGeometry(PW + 0.8, 0.02, Math.hypot(prun, prun * KP)), MAT.wood(), M(HOUSE.x, pyA - (KP * prun) / 2 - 0.08, zf + prun / 2, pslope, 0, 0));
  // Its trim: across the front, out to the side boards' outer faces, and up each side from the front board's outer face to
  // the house, so they meet at the corners.
  roofB.add(new THREE.BoxGeometry(PW + 0.86, 0.2, 0.06), T, M(HOUSE.x, pyA - KP * prun - 0.06, zf + prun + 0.02));
  const prs = prun + 0.05;
  for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.06, 0.2, Math.hypot(prs, prs * KP)), T, M(s * (PW / 2 + 0.4), pyA - (KP * prs) / 2 - 0.06, zf + prs / 2, pslope, 0, 0));
  // The rafters, from the front wall over the beam and out past it to their tails.
  for (let x = -PW / 2 - 0.1; x <= PW / 2 + 0.15; x += 0.6) roofB.add(new THREE.BoxGeometry(0.07, 0.12, Math.hypot(prun, prun * KP)), MATS.rafter(), M(x, pyA - (KP * prun) / 2 - 0.15, zf + prun / 2, pslope, 0, 0));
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
  // Its chains, up to the roof's boards between the rafters.
  const chainTop = pyA - KP * 1.0 - 0.09;
  for (const s of [-1, 1]) front.add(new THREE.CylinderGeometry(0.008, 0.008, chainTop - fl - 0.52, 4), MAT.brass(), M(3.0 + s * 0.85, (chainTop + fl + 0.52) / 2, pz0 + 1.0));
  front.add(new THREE.BoxGeometry(1.1, 0.02, 0.6), MATS.fabric(), M(dcx, fl + 0.01, pz0 + 0.55)); // the doormat, centered on the door

  // The roof: a front gable, its ridge running front to back, at the old pitch, with wide eaves on rafter tails, and
  // bargeboards and knee braces at each gable end. Over the attic floor, four rooms, each lit by a wide gabled dormer:
  // two on the east slope and two on the west.
  const K = 0.62, eave = 0.7, run = HOUSE.w / 2 + eave, eaveY = top - eave * K, ridgeY = eaveY + run * K, slope = Math.atan(K), len = Math.hypot(run, run * K);
  const roofAt = (x: number) => ridgeY - Math.abs(x - HOUSE.x) * K;
  const rl = HOUSE.d + 1.2;
  // The two roof slopes are laid below, with the dormers, so they can leave room for them.
  roofB.add(new THREE.BoxGeometry(0.3, 0.06, rl), R, M(HOUSE.x, ridgeY + 0.05, zc), 2); // the ridge, capped in shingles
  for (let z = zb - 0.3; z <= zf + 0.35; z += 0.6) for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.55, 0.14, 0.07), MATS.rafter(), M(HOUSE.x + s * (run - 0.25), eaveY - 0.1, z, 0, 0, -s * slope));
  for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.06, 0.2, rl), T, M(HOUSE.x + s * (run + 0.02), eaveY - 0.02, zc));
  for (const [ez, dir] of [[zf, 1], [zb, -1]] as const) {
    // The gable wall in siding, a ganged window into the upstairs hall, a vent, the bargeboards and the knee braces.
    const tri = new THREE.Shape([new THREE.Vector2(x0, top), new THREE.Vector2(x1, top), new THREE.Vector2(HOUSE.x, ridgeY - 0.1)]);
    // Open through its two windows, so they show the upstairs hall and rooms rather than the siding.
    for (const [wa, wb] of GABLE_WINS) tri.holes.push(new THREE.Path([new THREE.Vector2(wa, top + 0.85), new THREE.Vector2(wb, top + 0.85), new THREE.Vector2(wb, top + 2.25), new THREE.Vector2(wa, top + 2.25)]));
    roofB.add(new THREE.ExtrudeGeometry(tri, { depth: 0.2, bevelEnabled: false }), S, M(0, 0, ez - 0.1), 0.5);
    for (const [wa, wb] of GABLE_WINS) window3(roofB, "x", ez + dir * 0.11, (wa + wb) / 2, top + 0.85, top + 2.25, wb - wa, dir);
    roofB.add(new THREE.BoxGeometry(0.7, 0.36, 0.08), T, M(HOUSE.x, ridgeY - 0.85, ez + dir * 0.14));
    for (let i = 0; i < 3; i++) roofB.add(new THREE.BoxGeometry(0.56, 0.04, 0.05), MATS.bronze(), M(HOUSE.x, ridgeY - 0.95 + i * 0.1, ez + dir * 0.19));
    const gz = ez + dir * 0.6;
    roofB.add(new THREE.ExtrudeGeometry(bargeboard(run + 0.05, ridgeY - 0.12, K, 0.15), { depth: 0.08, bevelEnabled: false }), T, M(HOUSE.x, 0, gz + dir * 0.02 - 0.04));
    for (const s of [-1, 1]) {
      // Rising from the wall up and out to the bargeboard's underside, its outer end the higher
      for (const bx of [2.4, 5.4]) roofB.add(new THREE.BoxGeometry(0.12, 0.12, 0.85), T, M(HOUSE.x + s * bx, roofAt(bx) - 0.42, ez + dir * 0.32, -dir * 0.7, 0, 0));
    }
  }
  // The two chimneys of red brick, one each side of the hall in the wall between the front rooms and the center ones,
  // about a meter out from the hall, rising through the roof's slopes; each has four wide fireplaces, one into each room
  // it stands between, upstairs and down. Slim stacks over broad fireplaces.
  const XF = -10.6, XR = -15.4, CH = 2.8, CW = 0.8, CD = 0.8, cz0 = XF, stackTop = ridgeY + 0.75, stackY = top + 1.9;
  for (const s of [-1, 1]) {
    roofB.add(new THREE.BoxGeometry(CW, stackTop - stackY, CD), MATS.brick(), M(s * CH, (stackTop + stackY) / 2, cz0), 0.6);
    roofB.add(new THREE.BoxGeometry(CW + 0.16, 0.1, CD + 0.16), MATS.brick(), M(s * CH, stackTop - 0.2, cz0), 0.6);
    roofB.add(new THREE.BoxGeometry(CW - 0.3, 0.06, CD - 0.3), MATS.soot(), M(s * CH, stackTop + 0.01, cz0));
    home.chimneys.push([s * CH, stackTop + 0.15, cz0]);
  }
  const FW = 1.96;
  /** A fireplace built out from a wall's face. In the frame f, x runs along the wall and +z out into the room, from the
   *  wall's face at the floor: a brick breast bw wide and depth deep (none if 0), its whole face below the mantel in
   *  the room's mosaic, the firebox with a fire at fx along it, a long mantel from ma to mb, and a hearth in front
   *  tiled in the same mosaic. H is the mantel's height; the firebox grows with it. */
  const fireplaceAt = (b: Batch, f: THREE.Matrix4, bw: number, depth: number, fx: number, ma: number, mb: number, tiled: THREE.Material, H: number) => {
    const k = H / 1.12, at = (x: number, y: number, z: number) => f.clone().multiply(M(x, y, z));
    if (depth > 0) b.add(new THREE.BoxGeometry(bw, H - 0.04, depth), MATS.brick(), at(0, (H - 0.04) / 2, depth / 2), 0.6);
    b.add(new THREE.BoxGeometry(bw - 0.12, H - 0.16, 0.03), tiled, at(0, 0.06 + (H - 0.16) / 2, depth + 0.015), 1.5);
    b.add(new THREE.BoxGeometry(1.05, 0.6 * k, 0.04), MATS.soot(), at(fx, 0.06 + 0.3 * k, depth + 0.04));
    b.add(new THREE.BoxGeometry(0.6, 0.18, 0.06), MATS.fire(), at(fx, 0.2, depth + 0.07));
    for (const j of [-1, 1]) b.add(new THREE.CylinderGeometry(0.045, 0.045, 0.72, 8), MAT.darkWood(), at(fx, 0.14, depth + 0.09 + j * 0.03).multiply(M(0, 0, 0, 0, j * 0.15, Math.PI / 2)));
    b.add(new THREE.BoxGeometry(mb - ma, 0.09, 0.3), MAT.darkWood(), at((ma + mb) / 2, H, depth + 0.1));
    b.add(new THREE.BoxGeometry(bw, 0.06, 0.5), tiled, at(0, 0.03, depth + 0.25), 1.5);
  };
  /** A fireplace on one side of a chimney (facing +z from the wall when d is 1, on the hall's side s), its firebox
   *  centered on the stack: a breast twice the stack's width, cut back to inner on the hall's side where a wall stands
   *  there, the mantel then running to that wall. */
  const fireplace = (b: Batch, s: number, y: number, d: number, tiled: THREE.Material, H: number, inner?: number) => {
    const xa = inner ?? CH - FW / 2, xb = CH + FW / 2, bx = (s * (xa + xb)) / 2;
    const loc = (wx: number) => (wx - bx) * d; // a world x to the frame's x (the frame turns round when d is -1)
    const m1 = loc(s * (inner ?? xa - 0.12)), m2 = loc(s * (xb + 0.12));
    fireplaceAt(b, M(bx, y, XF + d * 0.06, 0, d > 0 ? 0 : Math.PI, 0), xb - xa, 0.44, loc(s * CH), Math.min(m1, m2), Math.max(m1, m2), tiled, H);
  };
  // The dormers: wide, with a pair of windows each and a gable of their own, framing the upstairs rooms.
  const dormers = new Batch();
  // Each reaches from its outer end back to the wall below it, the front one to the chimney's wall (half the stack within
  // it), the back one to the wall behind the center room.
  const dFace = HOUSE.w / 2 - 0.5, dy1 = top + 2.45, dRise = 0.9, DS = [[XF, zc + 6.3], [zc - 6.7, XR]]; // the front and back rooms upstairs
  const DZ = DS.map(([a, b]) => (a + b) / 2);
  for (const s of [-1, 1]) for (const [za, zb2] of DS) {
    const dz = (za + zb2) / 2, DW = zb2 - za;
    const xi = (ridgeY - dy1) / K - 0.2, xr = (ridgeY - dy1 - dRise) / K;
    // Hollow, so its windows look into the room: a face open at its two windows, a cheek wall each side down to the
    // roof's slope, plaster within, and a flat plaster ceiling.
    const PL = MATS.plaster(), holes = [-0.75, 0.75].map((u) => ({ a: dz + u - 0.575, b: dz + u + 0.575, lo: top + 0.75, hi: dy1 - 0.2 }));
    wall(dormers, "z", s * dFace, za - 0.07, zb2 + 0.07, top + 0.1, dy1, holes, S, 0.14, 0.5);
    wall(dormers, "z", s * (dFace - 0.076), za + 0.07, zb2 - 0.07, top + 0.1, dy1, holes, PL, 0.01, 0.8);
    const xc = (ridgeY - dy1) / K; // where the roof's slope rises to the dormer's ceiling
    const cheek = new THREE.Shape([new THREE.Vector2(s * dFace, dy1), new THREE.Vector2(s * dFace, roofAt(dFace)), new THREE.Vector2(s * xc, dy1)]);
    for (const [zw, k] of [[za, 1], [zb2, -1]] as const) {
      dormers.add(new THREE.ExtrudeGeometry(cheek, { depth: 0.14, bevelEnabled: false }), S, M(0, 0, zw - 0.07), 0.5);
      dormers.add(new THREE.ExtrudeGeometry(cheek, { depth: 0.01, bevelEnabled: false }), PL, M(0, 0, zw + k * 0.075 - (k < 0 ? 0.01 : 0)), 0.8);
    }
    dormers.add(new THREE.BoxGeometry(dFace - xi, 0.12, DW), PL, M(s * (xi + dFace) / 2, dy1 - 0.06, dz));
    for (const u of [-0.75, 0.75]) window3(dormers, "z", s * (dFace + 0.08), dz + u, top + 0.75, dy1 - 0.2, 1.15, s, 0.161);
    const sh = new THREE.Shape([new THREE.Vector2(-DW / 2 - 0.25, 0), new THREE.Vector2(DW / 2 + 0.25, 0), new THREE.Vector2(0, dRise)]);
    dormers.add(new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false }), S, M(s * (dFace - 0.05), dy1, dz, 0, (s * Math.PI) / 2, 0), 0.5);
    const hs = DW / 2 + 0.3, da = Math.atan2(dRise + 0.05, hs), dl = Math.hypot(hs, dRise + 0.05), xo = dFace + 0.35;
    for (const k of [-1, 1]) {
      dormers.add(new THREE.BoxGeometry(xo - xr, 0.12, dl), R, M(s * (xo + xr) / 2, dy1 + dRise / 2 + 0.04, dz + (k * hs) / 2, k * da, 0, 0), 2);
      // The trim along the roof's edge each side, as along the main roof's eaves: from where it meets the main roof out to
      // the bargeboard, its top and bottom edges level with the bargeboard's at the eave
      const bv = 0.11 * Math.hypot(1, (dRise + 0.05) / hs), fTop = dy1 - 0.085 + bv, fBot = dy1 - 0.085 - bv;
      dormers.add(new THREE.BoxGeometry(xo + 0.02 - xc, fTop - fBot, 0.06), T, M((s * (xo + 0.02 + xc)) / 2, (fTop + fBot) / 2, dz + k * (hs + 0.02)));
      // A knee brace, rising from the face up and out to the bargeboard at 40 degrees, cut plumb at both ends: against
      // the face, and at its outer end inside the bargeboard's front, its top tucked up behind the bargeboard.
      const bu = DW / 2 - 0.15, bLow = dy1 - 0.085 - bv + (hs - bu) * ((dRise + 0.05) / hs); // the bargeboard's bottom there
      const bxF = dFace + 0.07, bxO = dFace + 0.385, bRise = (bxO - bxF) * Math.tan(0.7), bT = 0.11 / Math.cos(0.7), yT = bLow + 0.15;
      const brace = new THREE.Shape([
        new THREE.Vector2(s * bxF, yT - bRise - bT), new THREE.Vector2(s * bxO, yT - bT),
        new THREE.Vector2(s * bxO, yT), new THREE.Vector2(s * bxF, yT - bRise),
      ]);
      dormers.add(new THREE.ExtrudeGeometry(brace, { depth: 0.11, bevelEnabled: false }), T, M(0, 0, dz + k * bu - 0.055));
    }
    // Its bargeboards, one piece, so they meet at the peak.
    dormers.add(new THREE.ExtrudeGeometry(bargeboard(hs, dy1 + dRise - 0.035, (dRise + 0.05) / hs, 0.11), { depth: 0.08, bevelEnabled: false }), T, M(s * (xo + 0.02) - 0.04, 0, dz, 0, Math.PI / 2, 0));
  }
  const dormerG = dormers.build();
  // The roof's two slopes, whole but where each dormer stands: there only from the ridge down to its ceiling, and the
  // eave below its face.
  {
    const slab = (s: number, xa: number, xb: number, z0: number, z1: number) =>
      roofB.add(new THREE.BoxGeometry((xb - xa) / Math.cos(slope), 0.16, z1 - z0), R, M(HOUSE.x + (s * (xa + xb)) / 2, roofAt((xa + xb) / 2), (z0 + z1) / 2, 0, 0, -s * slope), 2);
    const xc = (ridgeY - dy1) / K, spans = [...DS].sort((a, b) => a[0] - b[0]);
    for (const s of [-1, 1]) {
      let z = zc - rl / 2;
      for (const [za, zb2] of spans) {
        slab(s, 0, run, z, za);
        slab(s, 0, xc, za, zb2);
        slab(s, dFace - 0.1, run, za, zb2);
        z = zb2;
      }
      slab(s, 0, run, z, zc + rl / 2);
    }
  }

  // ---- Inside, downstairs: an entrance room inside the front door, the hall from it to the back, the stair up along it, and three rooms each side:
  // front, center and back. West: the living room, the dining room, the kitchen. East: a study, the bedroom, and at the
  // back a bathroom with the laundry (off the hall) and a corner bathroom reached only from the bedroom. A brick chimney
  // stands in the wall between the front and center rooms each side of the hall, with a fireplace into each, and a door
  // beside it joins them.
  const P = MATS.plaster();
  inside.add(new THREE.BoxGeometry(HOUSE.w - 0.3, 0.05, HOUSE.d - 0.3), MATS.floor(), M(HOUSE.x, fl + 0.025, zc));
  inside.add(new THREE.BoxGeometry(5.4, 0.052, XR - zb - 0.12), MATS.checker(), M(-3.6, fl + 0.03, (XR + zb) / 2), 1.2);
  inside.add(new THREE.BoxGeometry(5.0, 0.052, XR - zb - 0.12), MATS.bathTile(), M(3.85, fl + 0.03, (XR + zb) / 2), 1.5);
  // A wide entrance room inside the front door, in the hall's red: the living room's east wall stands west of the hall,
  // the fireplaces on either side of it cut back to its line; a cased doorway in white leads from it back into the hall,
  // and a cased doorway at its west end into the dining room.
  const LW = -2.06, HW = -0.8, HE = 1.3; // the living room's east wall; the hall's west and east walls
  walled(inside, "z", HW, zb, XF, fl, top, [{ a: -18.4, b: -17.4, lo: fl, hi: fl + 2.1 }], P, 0.12, 0);
  walled(inside, "z", LW, XF, zf, fl, top, [{ a: -7.4, b: -5.9, lo: fl, hi: fl + 2.3 }], P, 0.12, 0); // the living room's east wall, a doorway to the entrance
  // The living room's far wall, to the dining room, is thicker, into the room, to hold a pocket door: a wide, tall
  // doorway, the door sliding out of the wall from the left to close it, its pocket running into the outside wall.
  const XF2 = XF + 0.05, PD = [-5.44, -4.45] as const, pdTop = fl + 2.5;
  walled(inside, "x", XF2, x0, LW, fl, top, [{ a: PD[0], b: PD[1], lo: fl, hi: pdTop }], P, 0.22, 0);
  const HD = [-0.4, 0.9] as const, hdTop = fl + 2.2; // the doorway from the entrance room into the hall
  const ED = [-1.805, -1.055] as const, edTop = fl + 2.1; // the doorway from the entrance room into the dining room, room for its casing either side
  walled(inside, "x", XF, HW, HE, fl, top, [{ a: HD[0], b: HD[1], lo: fl, hi: hdTop }], P, 0.12, 0);
  walled(inside, "z", HE, zb, zf, fl, top, [{ a: -16.5, b: -15.6, lo: fl, hi: fl + 2.1 }, { a: -13.6, b: -12.7, lo: fl, hi: fl + 2.1 }, { a: -7.1, b: -6.2, lo: fl, hi: fl + 2.1 }], P, 0.12, 0);
  walled(inside, "x", XF, LW, HW, fl, top, [{ a: ED[0], b: ED[1], lo: fl, hi: edTop }], P, 0.12, 0); // the entrance to the dining room
  walled(inside, "x", XF, HE, x1, fl, top, [{ a: 4.3, b: 5.1, lo: fl, hi: fl + 2.1 }], P, 0.12, 0); // study to bedroom
  walled(inside, "x", XR, x0, HW, fl, top, [{ a: -6.05, b: -5.15, lo: fl, hi: fl + 2.2 }, { a: -2.17, b: -0.94, lo: fl, hi: fl + 2.2 }], P, 0.12, 0); // dining room to kitchen, at its west end; the closet's opening
  walled(inside, "x", XR, HE, x1, fl, top, [{ a: 4.82, b: 5.58, lo: fl, hi: fl + 2.1 }], P, 0.12, 0); // bedroom to its bathroom, centered on the bath
  walled(inside, "z", 4.0, zb, XR, fl, top, [], P, 0.12, 0); // between the two bathrooms
  for (let i = 0; i < 14; i++) inside.add(new THREE.BoxGeometry(0.95, 0.21, 0.28), MAT.wood(), M(-0.27, fl + 0.11 + i * 0.214, -12.24 - i * 0.26));
  inside.add(new THREE.BoxGeometry(0.05, 0.9, 3.8), MAT.darkWood(), M(0.24, fl + 2.1, -13.91, Math.atan2(3.0, 3.64), 0, 0));
  // The chimneys' lower stories and their four fireplaces.
  for (const s of [-1, 1]) {
    inside.add(new THREE.BoxGeometry(CW, top - fl, CD), MATS.brick(), M(s * CH, (fl + top) / 2, cz0), 0.6);
    // Each mosaic in its room's color with brighter ones mixed in: the living room's blues; the study's purples; the
    // dining room's tans with amber, rust and teal; the bedroom's yellows with marigold and blue.
    if (s > 0) fireplace(inside, s, fl, 1, tile(0xb59ad0, 0x7b3fb0, 0xc46ad6, 0xd8c29c), 1.6);
    fireplace(inside, s, fl, -1, s < 0 ? tile(0xc29f6e, 0xd9822b, 0x9a4a2c, 0x2f8c7a) : tile(0xf0c94a, 0xf5a623, 0x3d6fd1, 0xffe58a), 1.6, s < 0 ? -LW + 0.06 : undefined);
  }
  // The living room's corner by the chimney is closed off by a wall at 45°, in the room's blue, just hiding the stack;
  // its fireplace spans that wall.
  {
    const cx = LW - 0.06, cz = XF2 + 0.11, dd = 1.5, n = Math.SQRT1_2; // the corner's inside, and how far the wall runs along each side, just clear of the stack
    const mxw = cx - dd / 2, mzw = cz + dd / 2; // the middle of the angled wall's face
    inside.add(new THREE.BoxGeometry(dd * Math.SQRT2 + 0.1, top - fl, 0.1), paint(0xbcd9ee), M(mxw + n * 0.05, (fl + top) / 2, mzw - n * 0.05, 0, -Math.PI / 4, 0));
    // A cap over the closed-off corner at the ceiling, so the stack stays hidden from above too.
    const tri = new THREE.Shape([new THREE.Vector2(cx, -cz), new THREE.Vector2(cx - dd - 0.1, -cz), new THREE.Vector2(cx, -cz - dd - 0.1)]);
    inside.add(new THREE.ShapeGeometry(tri).rotateX(-Math.PI / 2), P, M(0, top - 0.02, 0));
    const fw = dd * Math.SQRT2; // the fireplace spans the whole wall
    fireplaceAt(inside, M(mxw, fl, mzw, 0, -Math.PI / 4, 0), fw, 0.1, 0, -fw / 2, fw / 2, tile(0xbcd9ee, 0x2f6fe0, 0x17b3d6, 0xf2a93b), 1.6);
  }
  // Each room's own walls: paint, or the study's floral paper, on its side of every wall, the openings cut through.
  const ext = (along: "x" | "z", at: number) => (along === "x" ? at === zb || at === zf : at === x0 || at === x1);
  const skin = (b: Batch, rooms: [number, number, number, number, THREE.Material][], y0: number, y1: number) => {
    for (const [ax, bx, az, bz, mat] of rooms) {
      const ht = (along: "x" | "z", at: number) => (ext(along, at) || (along === "x" && Math.abs(at - XF2) < 0.01) ? 0.11 : 0.06);
      const sides: ["x" | "z", number, number, number, number][] = [["x", az, ax, bx, 1], ["x", bz, ax, bx, -1], ["z", ax, az, bz, 1], ["z", bx, az, bz, -1]];
      for (const [along, at, a, bb, dir] of sides) {
        const perp = along === "x" ? "z" : "x", lo = a + ht(perp, a), hi = bb - ht(perp, bb);
        const holes = plan
          .filter((w) => w.along === along && Math.abs(w.at - at) < 0.06 && w.b > a && w.a < bb) // the thicker far wall's holes reach the dining room's side too
          .flatMap((w) => w.holes)
          .filter((h) => h.b > lo && h.a < hi)
          .map((h) => ({ ...h, a: Math.max(h.a, lo), b: Math.min(h.b, hi) }));
        wall(b, along, at + dir * (ht(along, at) + 0.006), lo, hi, y0, y1, holes, mat, 0.01, 0.8);
      }
    }
  };
  skin(inside, [
    [x0, LW, XF2, zf, paint(0xbcd9ee)], // the living room, light blue
    [x0, HW, XR, XF, paint(0xc29f6e)], // the dining room, tan
    [x0, HW, zb, XR, paint(0xf6f3ec)], // the kitchen, white
    [HE, x1, XF, zf, MATS.floral()], // the study, purple and tan floral paper
    [HE, x1, XR, XF, paint(0xf0c94a)], // the bedroom, yellow
    [HE, 4.0, zb, XR, paint(0xcfe7e2)], // the bathroom and laundry, pale aqua
    [4.0, x1, zb, XR, paint(0xf2e6be)], // the corner bathroom, butter
    [HW, HE, zb, XF, paint(0x5a1618)], // the hall, a deep dark red
    [LW, HE, XF, zf, paint(0x5a1618)], // the entrance room, the same red
  ], fl, top);
  // Every doorway off the hall and the entrance is cased in white, both faces: jambs and a head standing proud of the
  // wall.
  const casing = INSIDE_TRIM();
  const cased = (along: "x" | "z", w: number, a: number, b: number, hi: number, jw = 0.08, deep = 0.22) => {
    const box = (len: number, h: number, c: number, y: number) =>
      inside.add(along === "x" ? new THREE.BoxGeometry(len, h, deep) : new THREE.BoxGeometry(deep, h, len), casing, along === "x" ? M(c, y, w) : M(w, y, c));
    for (const [c, k] of [[a, -1], [b, 1]]) box(jw, hi - fl + 0.02, c + (k * jw) / 2, fl + (hi - fl) / 2);
    box(b - a + 2 * jw + 0.08, 0.12, (a + b) / 2, hi + 0.06);
  };
  cased("x", XF, HD[0], HD[1], hdTop, 0.1);
  cased("x", XF, ED[0], ED[1], edTop);
  cased("z", HW, -18.4, -17.4, fl + 2.1); // to the kitchen
  cased("z", LW, -7.4, -5.9, fl + 2.3); // to the living room
  cased("x", XF2, PD[0], PD[1], pdTop, 0.08, 0.32); // the living room to the dining room, its pocket door's opening
  for (const [a, b] of [[-16.5, -15.6], [-13.6, -12.7], [-7.1, -6.2]]) cased("z", HE, a, b, fl + 2.1); // to the bath, the bedroom, the study
  // An open closet in the dining room, on the east end of its back wall: no door, the opening cased in white, its back
  // set into the kitchen (white on the kitchen's side, tan within), and wooden shelves across it.
  {
    const ca = -2.17, cb = -0.94, back = XR - 0.62, cTop = fl + 2.2, tan = paint(0xc29f6e), white = paint(0xf6f3ec);
    inside.add(new THREE.BoxGeometry(cb - ca + 0.14, top - fl, 0.08), white, M((ca + cb) / 2, (fl + top) / 2, back - 0.04));
    inside.add(new THREE.BoxGeometry(0.08, top - fl, XR - back), white, M(ca - 0.04, (fl + top) / 2, (XR + back) / 2));
    inside.add(new THREE.BoxGeometry(cb - ca, top - fl, 0.01), tan, M((ca + cb) / 2, (fl + top) / 2, back + 0.006));
    inside.add(new THREE.BoxGeometry(0.01, top - fl, XR - back), tan, M(ca + 0.006, (fl + top) / 2, (XR + back) / 2));
    inside.add(new THREE.BoxGeometry(0.01, top - fl, XR - back), tan, M(cb - 0.006, (fl + top) / 2, (XR + back) / 2));
    for (const y of [0.42, 0.86, 1.3, 1.74]) inside.add(new THREE.BoxGeometry(cb - ca - 0.02, 0.035, XR - back - 0.04), MAT.wood(), M((ca + cb) / 2, fl + y, (XR + back) / 2 + 0.02));
    for (const x of [ca, cb]) inside.add(new THREE.BoxGeometry(0.08, cTop - fl + 0.02, 0.22), casing, M(x + (x === ca ? -0.04 : 0.04), fl + (cTop - fl) / 2, XR));
    inside.add(new THREE.BoxGeometry(cb - ca + 0.24, 0.12, 0.22), casing, M((ca + cb) / 2, cTop + 0.06, XR));
  }
  // Living room (front, west): a sofa under the front window facing the fire, an armchair, and the coffee table set for
  // a game between them.
  const LX = -4.5, LZ = -7.75;
  inside.add(new THREE.BoxGeometry(2.0, 0.02, 2.2), MATS.rug(), M(LX, fl + 0.06, LZ));
  inside.add(new RoundedBoxGeometry(1.3, 0.12, 0.75, 2, 0.04), MAT.darkWood(), M(LX, fl + 0.46, LZ));
  for (const [dx, dz] of [[-0.55, -0.3], [0.55, -0.3], [-0.55, 0.3], [0.55, 0.3]]) inside.add(new THREE.BoxGeometry(0.07, 0.4, 0.07), MAT.darkWood(), M(LX + dx, fl + 0.2, LZ + dz));
  inside.add(new THREE.BoxGeometry(0.5, 0.012, 0.5), MATS.board(), M(LX - 0.15, fl + 0.53, LZ));
  for (let i = 0; i < 5; i++) inside.add(new THREE.BoxGeometry(0.07, 0.006, 0.1), MAT.paint(), M(LX + 0.4 + i * 0.012, fl + 0.535 + i * 0.006, LZ + 0.2 + i * 0.03, 0, i * 0.3));
  inside.add(new THREE.CylinderGeometry(0.04, 0.035, 0.1, 10), ENAMEL.coral, M(LX + 0.4, fl + 0.58, LZ - 0.25));
  sofa(inside, LX, fl, -6.45, Math.PI, 2.0);
  sofa(inside, -5.75, fl, LZ - 0.2, Math.PI / 2, 0.95);
  inside.add(lathe([[0.18, 0], [0.04, 0.05], [0.03, 1.5], [0.24, 1.5], [0.16, 1.8], [0.02, 1.8]], 10), MAT.brass(), M(-5.95, fl, -6.05));
  bookcase(inside, x0 + 0.3, fl, -9.85, Math.PI / 2, 1.2, 1.9);
  // Dining room (center, west): a table for six by the fire, a low sideboard under the two west windows, and a lamp over it.
  const DX = -3.4, DZ0 = -13.0;
  inside.add(new THREE.BoxGeometry(1.8, 0.06, 0.95), MAT.darkWood(), M(DX, fl + 0.76, DZ0));
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.38, 0.38]) inside.add(new THREE.BoxGeometry(0.07, 0.73, 0.07), MAT.darkWood(), M(DX + dx, fl + 0.365, DZ0 + dz));
  const chair = (x: number, z: number, ry: number) => {
    const at = (dy: number, dz: number) => M(x, fl + dy, z, 0, ry).multiply(M(0, 0, dz));
    inside.add(new THREE.BoxGeometry(0.44, 0.05, 0.44), MAT.wood(), at(0.46, 0));
    inside.add(new THREE.BoxGeometry(0.44, 0.5, 0.05), MAT.wood(), at(0.72, -0.2));
    for (const lx of [-0.19, 0.19]) for (const lz of [-0.19, 0.19]) inside.add(new THREE.BoxGeometry(0.04, 0.44, 0.04), MAT.wood(), at(0.22, lz).multiply(M(lx, 0, 0)));
  };
  for (const dx of [-0.45, 0.45]) { chair(DX + dx, DZ0 - 0.72, 0); chair(DX + dx, DZ0 + 0.72, Math.PI); }
  chair(DX - 1.15, DZ0, Math.PI / 2);
  chair(DX + 1.15, DZ0, -Math.PI / 2);
  inside.add(new THREE.BoxGeometry(0.45, 0.6, 2.4), MAT.darkWood(), M(x0 + 0.33, fl + 0.3, DZ0 + 0.35));
  lampAt(inside, x0 + 0.33, fl + 0.6, DZ0 + 1.2);
  inside.add(new THREE.BoxGeometry(3.0, 0.02, 2.0), MATS.rug(), M(DX, fl + 0.06, DZ0));
  inside.add(new THREE.CylinderGeometry(0.006, 0.006, 0.6, 4), MATS.rubber(), M(DX, top - 0.3, DZ0));
  inside.add(lathe([[0.02, 0], [0.22, -0.08], [0.3, -0.24]], 18).scale(1, -1, 1), MAT.brass(), M(DX, top - 0.6, DZ0));
  inside.add(new THREE.SphereGeometry(0.09, 10, 8), INSIDE(), M(DX, top - 0.78, DZ0));
  // Kitchen (back, west): counters along the back wall under its three windows, the sink under the west window,
  // the range on the front wall, an island, and the appliances in their colors.
  const counter = (x: number, z: number, w: number, d: number) => {
    inside.add(new THREE.BoxGeometry(w, 0.86, d), MAT.paint(), M(x, fl + 0.43, z));
    inside.add(new THREE.BoxGeometry(w + 0.04, 0.05, d + 0.04), MAT.wood(), M(x, fl + 0.885, z));
  };
  const KB = zb + 0.45, KZ = -17.45, RZ = XR - 0.42; // the counters along the back wall; the island; the range
  counter(-2.55, KB, 2.9, 0.65);
  counter(-4.96, KB, 0.68, 0.65);
  counter(-5.95, -17.4, 0.65, 2.1);
  counter(-3.45, RZ + 0.03, 0.6, 0.65);
  counter(-3.3, KZ, 1.8, 0.9);
  inside.add(new THREE.BoxGeometry(0.4, 0.04, 0.8), MAT.chrome(), M(-5.95, fl + 0.9, -17.45));
  inside.add(lathe([[0.02, 0], [0.02, 0.28], [0.14, 0.32]], 8), MAT.chrome(), M(-6.15, fl + 0.9, -17.45, 0, Math.PI));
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
    // Against the kitchen's front wall, facing back into the room.
    const at = (dx: number, dy: number, dz: number) => M(-4.3, fl + dy, RZ, 0, Math.PI).multiply(M(dx, 0, dz));
    const flat = M(0, 0, 0, Math.PI / 2, 0, 0);
    b.add(new RoundedBoxGeometry(0.95, 0.9, 0.68, 3, 0.06), ENAMEL.cherry, at(0, 0.45, 0));
    b.add(new RoundedBoxGeometry(0.95, 0.24, 0.12, 2, 0.04), ENAMEL.cherry, at(0, 1.02, -0.3));
    b.add(new THREE.BoxGeometry(0.7, 0.3, 0.02), windowMat(), at(0, 0.45, 0.35));
    for (let i = 0; i < 4; i++) b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), MAT.chrome(), at(-0.3 + i * 0.2, 0.82, 0.35).multiply(flat));
    for (const [dx, dz] of [[-0.22, -0.15], [0.22, -0.15], [-0.22, 0.15], [0.22, 0.15]]) b.add(new THREE.TorusGeometry(0.09, 0.012, 4, 16), MATS.rubber(), at(dx, 0.91, dz).multiply(flat));
    b.add(new THREE.CylinderGeometry(0.12, 0.1, 0.18, 14), ENAMEL.aqua, at(0.22, 1.0, -0.15));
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
  // Study (front, east): a desk on the hall wall with the garden's dashboard on its screen, a reading chair by the fire,
  // and books.
  inside.add(new THREE.BoxGeometry(0.7, 0.06, 1.6), MAT.darkWood(), M(1.75, fl + 0.76, -8.5));
  for (const k of [-1, 1]) inside.add(new THREE.BoxGeometry(0.66, 0.74, 0.06), MAT.darkWood(), M(1.75, fl + 0.37, -8.5 + k * 0.76));
  inside.add(new THREE.BoxGeometry(0.04, 0.5, 0.8), MATS.screen(), M(1.5, fl + 1.12, -8.5));
  inside.add(new THREE.BoxGeometry(0.06, 0.2, 0.06), MAT.brass(), M(1.52, fl + 0.86, -8.5));
  sofa(inside, 2.45, fl, -8.5, -Math.PI / 2, 0.6);
  sofa(inside, 4.4, fl, -8.9, Math.PI + 0.97, 0.8);
  bookcase(inside, x1 - 0.3, fl, -6.6, -Math.PI / 2, 1.6, 1.9);
  inside.add(new THREE.BoxGeometry(1.8, 0.02, 2.0), MATS.rug(), M(3.8, fl + 0.06, -8.2));
  // Bedroom (center, east): the bed against the east wall under its window between nightstands, an armchair by the
  // fire, a dresser by the hall door, and the door through to its own bathroom.
  bed(inside, 5.3, fl, -13.0, -Math.PI / 2, 1.64, MATS.quilt());
  for (const s of [-1, 1]) {
    inside.add(new THREE.BoxGeometry(0.4, 0.55, 0.5), MAT.darkWood(), M(6.05, fl + 0.28, -13.0 + s * 1.15));
    lampAt(inside, 6.05, fl + 0.55, -13.0 + s * 1.15);
  }
  inside.add(new THREE.BoxGeometry(0.5, 0.95, 1.0), MAT.darkWood(), M(1.66, fl + 0.48, -12.05));
  inside.add(new THREE.BoxGeometry(1.6, 0.02, 1.8), MATS.rug(), M(3.9, fl + 0.06, -13.0));
  sofa(inside, 3.4, fl, -13.0, -0.38, 0.85);
  // Bathroom and laundry (back, east, off the hall): a pedestal sink and a toilet, a glass shower, and the washer and
  // dryer in enamel under the back window.
  const sink = (b: Batch, x: number, y: number, z: number, ry: number) => {
    const at = (dx: number, dy: number, dz: number) => M(x, y + dy, z, 0, ry).multiply(M(dx, 0, dz));
    b.add(lathe([[0.12, 0], [0.07, 0.1], [0.06, 0.7], [0.1, 0.78]], 14), MATS.porcelain(), at(0, 0, 0));
    b.add(new RoundedBoxGeometry(0.56, 0.14, 0.44, 2, 0.05), MATS.porcelain(), at(0, 0.84, 0.04));
    b.add(lathe([[0.015, 0], [0.015, 0.16], [0.07, 0.2]], 8), MAT.chrome(), at(0, 0.91, -0.12));
    b.add(new THREE.BoxGeometry(0.5, 0.65, 0.03), MAT.chrome(), at(0, 1.5, -0.2)); // a mirror
  };
  const toilet = (b: Batch, x: number, y: number, z: number, ry: number) => {
    const at = (dx: number, dy: number, dz: number) => M(x, y + dy, z, 0, ry).multiply(M(dx, 0, dz));
    b.add(lathe([[0.13, 0], [0.11, 0.2], [0.18, 0.38], [0.19, 0.42]], 16), MATS.porcelain(), at(0, 0, 0.08).scale(new THREE.Vector3(1, 1, 1.25)));
    b.add(new THREE.TorusGeometry(0.16, 0.035, 6, 20).scale(1, 1.3, 1), MAT.wood(), at(0, 0.44, 0.1).multiply(M(0, 0, 0, Math.PI / 2, 0, 0)));
    b.add(new RoundedBoxGeometry(0.46, 0.4, 0.2, 2, 0.04), MATS.porcelain(), at(0, 0.72, -0.2));
  };
  /** A clawfoot tub on brass feet, long along x when ry is 0, with its tap at the +x end. */
  const tub = (b: Batch, x: number, y: number, z: number, ry: number) => {
    const at = (dx: number, dy: number, dz: number) => M(x, y + dy, z, 0, ry).multiply(M(dx, 0, dz));
    b.add(lathe([[0, 0], [0.34, 0.02], [0.38, 0.5], [0.4, 0.56], [0.36, 0.56], [0.32, 0.14], [0, 0.12]], 20).scale(2.1, 1, 1), MATS.porcelain(), at(0, 0.12, 0));
    for (const dx of [-0.55, 0.55]) for (const dz of [-0.2, 0.2]) b.add(new THREE.SphereGeometry(0.06, 8, 6), MAT.brass(), at(dx, 0.07, dz));
    b.add(lathe([[0.015, 0], [0.015, 0.25], [0.09, 0.3]], 8), MAT.brass(), at(0.75, 0.66, 0));
  };
  sink(inside, 3.65, fl, -15.95, -Math.PI / 2);
  toilet(inside, 3.62, fl, -16.75, -Math.PI / 2);
  inside.add(new THREE.BoxGeometry(0.98, 0.1, 0.98), MATS.porcelain(), M(3.45, fl + 0.05, -17.65));
  for (const [dx, dz, w, ry] of [[-0.49, 0, 0.98, Math.PI / 2], [0, 0.49, 0.98, 0]] as const) inside.add(new THREE.BoxGeometry(w, 1.9, 0.02), MATS.mesh(), M(3.45 + dx, fl + 1.05, -17.65 + dz, 0, ry));
  inside.add(lathe([[0.02, 0], [0.02, 0.3], [0.08, 0.34]], 8), MAT.chrome(), M(3.88, fl + 1.75, -17.65, 0, 0, Math.PI / 2));
  inside.add(new THREE.BoxGeometry(0.7, 0.03, 0.45), MATS.fabric(), M(2.5, fl + 0.06, -16.4));
  const machine = (id: string, x: number, m: THREE.Material) =>
    kitchen.add(appliance(id, (b) => {
      const z = zb + 0.48;
      b.add(new RoundedBoxGeometry(0.68, 0.9, 0.66, 3, 0.05), m, M(x, fl + 0.45, z));
      b.add(new THREE.TorusGeometry(0.2, 0.035, 8, 24), MAT.chrome(), M(x, fl + 0.42, z + 0.34));
      b.add(new THREE.CircleGeometry(0.19, 24), windowMat(), M(x, fl + 0.42, z + 0.335));
      b.add(new THREE.BoxGeometry(0.6, 0.12, 0.04), MATS.trim(), M(x, fl + 0.8, z + 0.33));
      b.add(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 10), MAT.chrome(), M(x + 0.2, fl + 0.8, z + 0.36, Math.PI / 2, 0, 0));
    }));
  machine("washer-sky", 1.85, ENAMEL.sky);
  machine("dryer-butter", 2.6, ENAMEL.butter);
  // The corner bathroom (back, east, through the bedroom): a clawfoot tub under the back window, a vanity under the
  // east one, and a toilet.
  tub(inside, 5.3, fl, -18.65, 0);
  inside.add(new THREE.BoxGeometry(0.5, 0.82, 1.1), MAT.darkWood(), M(6.1, fl + 0.41, -16.5));
  inside.add(new THREE.BoxGeometry(0.54, 0.05, 1.14), MATS.porcelain(), M(6.1, fl + 0.85, -16.5));
  inside.add(lathe([[0.015, 0], [0.015, 0.2], [0.07, 0.24]], 8), MAT.chrome(), M(6.28, fl + 0.87, -16.5, 0, Math.PI));
  toilet(inside, 6.05, fl, -17.6, -Math.PI / 2);
  inside.add(new THREE.BoxGeometry(0.9, 0.03, 0.6), MATS.fabric(), M(4.9, fl + 0.06, -17.3));
  for (const y of [1.0, 1.4]) inside.add(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), MAT.brass(), M(4.1, fl + y, -16.2, Math.PI / 2, 0, 0));
  inside.add(new THREE.BoxGeometry(0.03, 0.5, 0.5), MATS.linen(), M(4.12, fl + 1.15, -16.2));
  for (const [x, z] of [[LX, LZ], [DX, DZ0], [-3.7, KZ], [3.7, -8.2], [3.7, -13.0], [4.0, -17.45]]) home.roomLights.push(new THREE.Vector3(x, fl + 2.2, z));

  // ---- Upstairs, under the roof: a hall over the stair, and three rooms each side behind knee walls, the front and back
  // ones opening out to the dormers, the center ones (one with each chimney's second fireplace) lit by skylights.
  const attic = new Batch(), au = top + 0.12;
  const hole = { x0: -0.75, x1: 0.25, z0: -15.81, z1: -12.11 };
  const slab = (ax: number, bx: number, az: number, bz: number) => attic.add(new THREE.BoxGeometry(bx - ax, 0.12, bz - az), MATS.floor(), M((ax + bx) / 2, top + 0.06, (az + bz) / 2));
  slab(x0 + 0.15, x1 - 0.15, hole.z1, zf - 0.15);
  slab(x0 + 0.15, x1 - 0.15, zb + 0.15, hole.z0);
  slab(x0 + 0.15, hole.x0, hole.z0, hole.z1);
  slab(hole.x1, x1 - 0.15, hole.z0, hole.z1);
  attic.add(new THREE.BoxGeometry(0.05, 0.9, hole.z1 - hole.z0), MAT.darkWood(), M(hole.x1, au + 0.45, (hole.z0 + hole.z1) / 2));
  const knee = 4.6, kneeH = roofAt(knee) - 0.12 - au;
  const ceil = (x: number) => (x >= knee ? au + kneeH : roofAt(x) - 0.15);
  /** The wall across one side of the house at z, from the hall out to the knee wall and up to the roof's slope, with
   *  a door from xa to xb if given. */
  const crossWall = (s: number, z: number, door?: [number, number], mat: THREE.Material = P, z0 = z - 0.05, depth = 0.1, x0w = 1.3, x1w = knee) => {
    const parts: [number, number, number][] = door ? [[x0w, door[0], au], [door[0], door[1], au + 2.05], [door[1], x1w, au]] : [[x0w, x1w, au]];
    for (const [xa, xb, ya] of parts) {
      const sh = new THREE.Shape([new THREE.Vector2(s * xa, ya), new THREE.Vector2(s * xb, ya), new THREE.Vector2(s * xb, ceil(xb)), new THREE.Vector2(s * xa, ceil(xa))]);
      attic.add(new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }), mat, M(0, 0, z0));
    }
  };
  /** A thin skin of a room's color over the inside of a gable end at z, from xa to xb up to the roof's slope, with the
   *  gable's windows cut through it. */
  const gableSkin = (xa: number, xb: number, z: number, mat: THREE.Material) => {
    const pts = [new THREE.Vector2(xa, au), new THREE.Vector2(xb, au), new THREE.Vector2(xb, ceil(Math.abs(xb)))];
    if (xa < 0 && xb > 0) pts.push(new THREE.Vector2(0, ceil(0)));
    pts.push(new THREE.Vector2(xa, ceil(Math.abs(xa))));
    const sh = new THREE.Shape(pts);
    for (const [wa, wb] of GABLE_WINS) {
      const a = Math.max(wa, xa + 0.02), b = Math.min(wb, xb - 0.02);
      if (b - a > 0.05) sh.holes.push(new THREE.Path([new THREE.Vector2(a, top + 0.85), new THREE.Vector2(b, top + 0.85), new THREE.Vector2(b, top + 2.25), new THREE.Vector2(a, top + 2.25)]));
    }
    attic.add(new THREE.ExtrudeGeometry(sh, { depth: 0.01, bevelEnabled: false }), mat, M(0, 0, z));
  };
  const hallUp = paint(0xf39c4b); // the upstairs hall, tangerine
  const mb2 = paint(0xf7a8c8); // the corner bathroom upstairs, pink
  // The back east upstairs is two bathrooms, as below: one off the hall, and one in the corner reached only from the
  // music room, by a short passage along its wall (the roof leaves headroom for a door only near the hall).
  const PZ = -16.3, PX = 4.0;
  gableSkin(-1.25, 1.25, zf - 0.111, hallUp);
  gableSkin(-1.25, 1.25, zb + 0.101, hallUp);
  // The hall's gable windows, trimmed inside rather than showing the siding: jambs and a head lining each opening through
  // the wall to the glass, a stool standing into the hall with an apron under it, and casings on the hall's side, one
  // between the pair.
  for (const [ez, dir] of [[zf, 1], [zb, -1]] as const) {
    const zin = ez - dir * 0.111, lo = top + 0.85, hi = top + 2.25, h = hi - lo, TR = INSIDE_TRIM();
    const at = (x: number, y: number, d: number) => M(x, y, zin + dir * d); // d: out from the hall's face toward the glass
    const W0 = GABLE_WINS[0][0], W1 = GABLE_WINS[GABLE_WINS.length - 1][1];
    for (const [wa, wb] of GABLE_WINS) {
      for (const x of [wa + 0.012, wb - 0.012]) attic.add(new THREE.BoxGeometry(0.024, h, 0.215), TR, at(x, (lo + hi) / 2, 0.1075));
      attic.add(new THREE.BoxGeometry(wb - wa, 0.024, 0.215), TR, at((wa + wb) / 2, hi - 0.012, 0.1075));
    }
    attic.add(new THREE.BoxGeometry(W1 - W0 + 0.16, 0.035, 0.27), TR, at(0, lo, 0.08));
    attic.add(new THREE.BoxGeometry(W1 - W0 + 0.08, 0.1, 0.02), TR, at(0, lo - 0.068, -0.01));
    for (const x of [W0 - 0.045, W1 + 0.045]) attic.add(new THREE.BoxGeometry(0.09, h + 0.1, 0.02), TR, at(x, (lo + hi + 0.1) / 2, -0.01));
    attic.add(new THREE.BoxGeometry(0.12, h, 0.02), TR, at(0, (lo + hi) / 2, -0.01));
    attic.add(new THREE.BoxGeometry(W1 - W0 + 0.18, 0.1, 0.02), TR, at(0, hi + 0.05, -0.01));
  }
  for (const s of [-1, 1]) {
    // Knee walls, broken where the dormers open the front and back rooms out to their windows.
    const gaps = DS.map(([a, b]) => [a, b]).sort((a, b) => a[0] - b[0]);
    let z = zb + 0.15;
    for (const [g0, g1] of [...gaps, [zf - 0.15, zf]]) {
      if (g0 - z > 0.05) attic.add(new THREE.BoxGeometry(0.1, kneeH, g0 - z), P, M(s * knee, au + kneeH / 2, (z + g0) / 2));
      z = g1;
    }
    // The hall's walls, with a door into the front and back rooms each side, and into the music room on the east; the
    // sewing room on the west, beside the stair's opening, is reached through the art studio.
    const doors = [s > 0 ? { a: -17.25, b: -16.45, lo: au, hi: au + 2.05 } : { a: -16.6, b: -15.7, lo: au, hi: au + 2.05 }, { a: -10.3, b: -9.4, lo: au, hi: au + 2.05 }];
    if (s > 0) doors.push({ a: -13.9, b: -13.0, lo: au, hi: au + 2.05 });
    wall(attic, "z", s * 1.3, zb + 0.15, zf - 0.15, au, au + 2.6, doors, P, 0.1, 0);
    // The walls across: the chimney's, between the front and center rooms, and behind the center room.
    crossWall(s, XF);
    const backDoor: [number, number] = s < 0 ? [1.8, 2.5] : [2.0, 2.6]; // the art studio to the sewing room; the music room to the corner bath
    crossWall(s, XR, backDoor);
    // Fun colors: each room's on its side of every wall, the hall's on the hall's side.
    const [mf, mc, mb] = s < 0 ? [paint(0xf8d651), paint(0xf4998a), paint(0xa9d65f)] : [paint(0xc6b3ec), paint(0x4fb3a9), paint(0x86d3ea)];
    const gapHoles = gaps.map(([g0, g1]) => ({ a: g0, b: g1, lo: au - 1, hi: au + 9 }));
    const backs: [number, number, THREE.Material][] = s < 0 ? [[zb + 0.15, XR - 0.05, mb]] : [[zb + 0.15, PZ - 0.05, mb], [PZ + 0.05, XR - 0.05, mb2]];
    for (const [a, b, m] of [[XF + 0.05, zf - 0.15, mf], [XR + 0.05, XF - 0.05, mc], ...backs] as [number, number, THREE.Material][]) {
      const clip = (hs: Opening[]) => hs.filter((h) => h.b > a && h.a < b).map((h) => ({ ...h, a: Math.max(h.a, a), b: Math.min(h.b, b) }));
      wall(attic, "z", s * 1.356, a, b, au, au + 2.6, clip(doors), m, 0.01, 0.8);
      wall(attic, "z", s * (knee - 0.056), a, b, au, au + kneeH, clip(gapHoles), m, 0.01, 0.8);
    }
    wall(attic, "z", s * 1.244, zb + 0.15, zf - 0.15, au, au + 2.6, doors, hallUp, 0.01, 0.8);
    crossWall(s, XF, undefined, mf, XF + 0.051, 0.01, 1.35, knee - 0.05);
    crossWall(s, XF, undefined, mc, XF - 0.061, 0.01, 1.35, knee - 0.05);
    crossWall(s, XR, backDoor, mc, XR + 0.051, 0.01, 1.35, knee - 0.05);
    crossWall(s, XR, backDoor, s < 0 ? mb : mb2, XR - 0.061, 0.01, 1.35, knee - 0.05);
    gableSkin(Math.min(s * 1.5, s * (knee - 0.05)), Math.max(s * 1.5, s * (knee - 0.05)), zf - 0.111, mf);
    if (s < 0) gableSkin(-(knee - 0.05), -1.5, zb + 0.101, mb);
    else { gableSkin(1.5, PX - 0.05, zb + 0.101, mb); gableSkin(PX + 0.05, knee - 0.05, zb + 0.101, mb2); }
    // The chimney's upper story and its two fireplaces.
    attic.add(new THREE.BoxGeometry(CW, stackY - top, CD), MATS.brick(), M(s * CH, (top + stackY) / 2, cz0), 0.6);
    fireplace(attic, s, au, 1, s < 0 ? tile(0xf8d651, 0xff8c1a, 0x3a66c4, 0xff5a5f) : tile(0xc6b3ec, 0x8a5cf5, 0xd36ac2, 0x5fc9a8), 1.32);
    fireplace(attic, s, au, -1, s < 0 ? tile(0xf4998a, 0xff5a5f, 0x2a8c88, 0xffb347) : tile(0x4fb3a9, 0x14d0bd, 0x1d6fa3, 0xf08a5d), 1.32);
    // A skylight over each center room.
    const sx = 3.7, sy = roofAt(sx) + 0.12;
    roofB.add(new THREE.BoxGeometry(1.0, 0.06, 1.2), MATS.trim(), M(s * sx, sy, (XF + XR) / 2, 0, 0, -s * slope));
    roofB.add(new THREE.BoxGeometry(0.86, 0.02, 1.06), windowMat(), M(s * sx, sy + 0.035, (XF + XR) / 2, 0, 0, -s * slope));
  }
  // Front west: a children's room, two beds under quilts, a desk in the dormer and a toy chest.
  bed(attic, -2.8, au, -6.65, -Math.PI / 2, 0.95, ENAMEL.sky);
  bed(attic, -2.8, au, -8.05, -Math.PI / 2, 0.95, ENAMEL.coral);
  attic.add(new THREE.BoxGeometry(1.4, 0.02, 0.9), MATS.rug(), M(-3.0, au + 0.02, -9.15));
  attic.add(new THREE.BoxGeometry(0.6, 0.05, 1.3), MAT.wood(), M(-5.35, au + 0.74, DZ[0]));
  for (const k of [-1, 1]) attic.add(new THREE.BoxGeometry(0.55, 0.72, 0.05), MAT.wood(), M(-5.35, au + 0.36, DZ[0] + k * 0.6));
  lampAt(attic, -5.4, au + 0.76, DZ[0] - 0.4);
  attic.add(new RoundedBoxGeometry(0.8, 0.45, 0.45, 2, 0.05), ENAMEL.butter, M(-4.15, au + 0.23, -6.3, 0, Math.PI / 2));
  // Front east: a guest room, a double bed, a dresser, and an armchair in the dormer.
  bed(attic, 2.55, au, -8.0, Math.PI / 2, 1.5, MATS.quilt());
  sofa(attic, 5.25, au, DZ[0], -Math.PI / 2, 0.85);
  attic.add(new THREE.BoxGeometry(1.2, 0.85, 0.48), MAT.darkWood(), M(2.6, au + 0.43, zf - 0.45));
  lampAt(attic, 2.2, au + 0.85, zf - 0.45);
  // Center west: a sewing room by the fire, a worktable with a sewing machine and fabric, and a dress form.
  attic.add(new THREE.BoxGeometry(1.6, 0.06, 0.8), MAT.wood(), M(-3.4, au + 0.76, -13.7));
  for (const dx of [-0.75, 0.75]) for (const dz of [-0.35, 0.35]) attic.add(new THREE.BoxGeometry(0.05, 0.74, 0.05), MAT.wood(), M(-3.4 + dx, au + 0.37, -13.7 + dz));
  attic.add(new RoundedBoxGeometry(0.42, 0.28, 0.2, 3, 0.07), ENAMEL.mint, M(-3.6, au + 0.94, -13.7));
  for (const [i, m] of [ENAMEL.cherry, ENAMEL.butter, ENAMEL.sky].entries()) attic.add(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 10), m, M(-2.9, au + 0.86, -13.9 + i * 0.16, 0, 0, Math.PI / 2));
  sofa(attic, -3.6, au, -13.0, Math.PI, 0.5);
  attic.add(lathe([[0.02, 0], [0.18, 0.02], [0.03, 0.05], [0.03, 0.85], [0.15, 0.95], [0.2, 1.2], [0.16, 1.45], [0.06, 1.55], [0, 1.58]], 14), MATS.linen(), M(-2.1, au, -12.3));
  // Back west: an art studio, an easel in the dormer's light and a table of paints.
  const ex = -5.1, ez = DZ[1];
  for (const k of [-1, 1]) attic.add(new THREE.BoxGeometry(0.04, 1.7, 0.04), MAT.wood(), M(ex, au + 0.85, ez + k * 0.32, 0, 0, 0.12).multiply(M(0, 0, 0, k * 0.15, 0, 0)));
  attic.add(new THREE.BoxGeometry(0.04, 1.6, 0.04), MAT.wood(), M(ex - 0.3, au + 0.8, ez, 0, 0, -0.2));
  attic.add(new THREE.BoxGeometry(0.03, 0.7, 0.9), MATS.painting(), M(ex + 0.06, au + 1.2, ez, 0, 0, 0.12));
  attic.add(new THREE.BoxGeometry(1.2, 0.06, 0.7), MAT.wood(), M(-2.6, au + 0.76, -18.2));
  for (const dx of [-0.55, 0.55]) for (const dz of [-0.3, 0.3]) attic.add(new THREE.BoxGeometry(0.05, 0.74, 0.05), MAT.wood(), M(-2.6 + dx, au + 0.37, -18.2 + dz));
  for (const [i, m] of [ENAMEL.cherry, ENAMEL.butter, ENAMEL.sky, ENAMEL.mint, ENAMEL.coral].entries()) attic.add(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 10), m, M(-3.0 + i * 0.18, au + 0.85, -18.3 + (i % 2) * 0.15));
  attic.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14), MAT.wood(), M(-2.6, au + 0.6, -17.5));
  attic.add(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 6), MAT.wood(), M(-2.6, au + 0.3, -17.5));
  // Center east: a reading and music room by the fire, an upright piano, books, and an armchair.
  attic.add(new THREE.BoxGeometry(1.5, 1.25, 0.6), MAT.darkWood(), M(3.0, au + 0.63, XR + 0.36));
  attic.add(new THREE.BoxGeometry(1.4, 0.04, 0.25), MATS.linen(), M(3.0, au + 0.76, XR + 0.74));
  attic.add(new THREE.BoxGeometry(0.6, 0.5, 0.36), MAT.darkWood(), M(3.0, au + 0.25, XR + 1.36));
  bookcase(attic, 1.55, au, -12.45, Math.PI / 2, 1.0, 1.3);
  sofa(attic, 3.75, au, -12.4, -0.9, 0.85);
  // Back east: two bathrooms over the two below. The walls between them rise to the dormer's ceiling (the whole back
  // room lies under the dormer, but for a strip by the gable).
  const dTop = dy1 - 0.12, hD = (x: number) => Math.max(roofAt(x) - 0.15, dTop);
  const xq = (ridgeY - 0.15 - dTop) / K; // where the roof's slope meets the dormer's ceiling
  for (const [z0, m] of [[PZ - 0.05, paint(0x86d3ea)], [PZ, mb2]] as [number, THREE.Material][]) {
    const sh = new THREE.Shape([new THREE.Vector2(1.35, au), new THREE.Vector2(PX + 0.05, au), new THREE.Vector2(PX + 0.05, dTop), new THREE.Vector2(xq, dTop), new THREE.Vector2(1.35, hD(1.35))]);
    attic.add(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), m, M(0, 0, z0));
  }
  for (const [x, m] of [[PX - 0.025, paint(0x86d3ea)], [PX + 0.025, mb2]] as [number, THREE.Material][]) {
    attic.add(new THREE.BoxGeometry(0.05, dTop - au, PZ - 0.05 - DS[1][0]), m, M(x, (au + dTop) / 2, (DS[1][0] + PZ - 0.05) / 2));
    attic.add(new THREE.BoxGeometry(0.05, ceil(PX) - au, DS[1][0] - zb - 0.15), m, M(x, (au + ceil(PX)) / 2, (zb + 0.15 + DS[1][0]) / 2));
  }
  attic.add(new THREE.BoxGeometry(4.4, 0.012, XR - zb - 0.3), MATS.bathTile(), M(3.55, au + 0.006, (XR + zb) / 2 - 0.05), 1.5);
  // Off the hall: a pedestal sink and a toilet on the hall wall, and a glass shower in the back corner.
  sink(attic, 1.65, au, -18.85, Math.PI / 2);
  toilet(attic, 1.62, au, -17.95, Math.PI / 2);
  attic.add(new THREE.BoxGeometry(0.98, 0.1, 0.98), MATS.porcelain(), M(3.45, au + 0.05, -18.8));
  for (const [dx, dz, w, ry] of [[-0.49, 0, 0.98, Math.PI / 2], [0, 0.49, 0.98, 0]] as const) attic.add(new THREE.BoxGeometry(w, 1.9, 0.02), MATS.mesh(), M(3.45 + dx, au + 1.05, -18.8 + dz, 0, ry));
  attic.add(lathe([[0.02, 0], [0.02, 0.3], [0.08, 0.34]], 8), MAT.chrome(), M(3.88, au + 1.75, -18.8, 0, 0, Math.PI / 2));
  for (const y of [1.0, 1.4]) attic.add(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), MAT.brass(), M(3.1, au + y, PZ - 0.1, 0, 0, Math.PI / 2));
  attic.add(new THREE.BoxGeometry(0.5, 0.5, 0.03), MATS.linen(), M(3.1, au + 1.15, PZ - 0.12));
  attic.add(new THREE.BoxGeometry(0.7, 0.03, 0.45), MATS.fabric(), M(2.4, au + 0.02, -17.6));
  // The corner bathroom, through the passage from the music room: a clawfoot tub under the dormer's windows, a vanity
  // on the wall between the two, and a toilet.
  tub(attic, 5.15, au, DZ[1], -Math.PI / 2);
  attic.add(new THREE.BoxGeometry(0.5, 0.82, 1.0), MAT.darkWood(), M(4.32, au + 0.41, -18.75));
  attic.add(new THREE.BoxGeometry(0.54, 0.05, 1.04), MATS.porcelain(), M(4.32, au + 0.85, -18.75));
  attic.add(lathe([[0.015, 0], [0.015, 0.2], [0.07, 0.24]], 8), MAT.chrome(), M(4.12, au + 0.87, -18.75));
  attic.add(new THREE.BoxGeometry(0.03, 0.6, 0.45), MAT.chrome(), M(4.07, au + 1.45, -18.75)); // a mirror
  toilet(attic, 5.5, au, -15.85, -Math.PI / 2);
  for (const y of [1.0, 1.4]) attic.add(new THREE.CylinderGeometry(0.015, 0.015, 0.6, 6), MAT.brass(), M(3.0, au + y, XR - 0.1, 0, 0, Math.PI / 2));
  attic.add(new THREE.BoxGeometry(0.5, 0.5, 0.03), MATS.linen(), M(3.0, au + 1.15, XR - 0.12));
  attic.add(new THREE.BoxGeometry(1.4, 0.03, 0.5), MATS.fabric(), M(3.2, au + 0.02, -15.85));
  home.roomLights.push(new THREE.Vector3(4.9, au + 1.5, -16.6));
  for (const s of [-3.0, 3.0]) for (const z of [-8.0, -13.0, -17.45]) home.roomLights.push(new THREE.Vector3(s, au + 1.5, z));

  // ---- The screened porch on the back: a deck off the hall, screens between posts over a sided kick wall, a screen door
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
  roofB.add(new THREE.BoxGeometry(bw + 0.92, 0.2, 0.06), T, M(bcx, byA - KP * brun - 0.06, bz0 - brun - 0.02));
  // Trim up each side of its roof, from the back board's outer face to the house, as along the front porch's and the
  // dormers' roofs, meeting the back board at the corners.
  const brs = brun + 0.05;
  for (const s of [-1, 1]) roofB.add(new THREE.BoxGeometry(0.06, 0.2, Math.hypot(brs, brs * KP)), T, M(bcx + s * (bw / 2 + 0.43), byA - (KP * brs) / 2 - 0.06, bz0 - brs / 2, -pslope, 0, 0));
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
  {
    // The living room's pocket door: white, six panels a side, sliding out of the far wall from the left to close.
    const pd = new Batch(), w = PD[1] - PD[0] + 0.02, h = pdTop - fl - 0.01, white = std({ color: 0xf8f6f0, roughness: 0.5 }), inset = std({ color: 0xe6e0d2, roughness: 0.5 });
    pd.add(new THREE.BoxGeometry(w, h, 0.04), white, M(0, h / 2, 0));
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++)
      pd.add(new THREE.BoxGeometry(w / 3 - 0.16, h * 0.36, 0.012), inset, M(-w / 3 + (i * w) / 3, h * (0.27 + j * 0.46), side * 0.024));
    pd.add(new THREE.BoxGeometry(0.03, 0.16, 0.05), MAT.brass(), M(w / 2 - 0.06, 1.0, 0)); // the pull at its leading edge
    const door = pd.build();
    door.name = "pocket-door";
    insideG.add(door);
    const shut = (PD[0] + PD[1]) / 2 + 0.01, away = shut - (PD[1] - PD[0]);
    home.movers.push(mover((t) => door.position.set(away + (shut - away) * t, fl, XF2), 1.6, 3));
  }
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
  const S = MATS.siding(), T = MATS.trim();
  b.add(new THREE.BoxGeometry(w + 0.2, 0.9, d + 0.2), MATS.concrete(), M(x, fl - 0.45, z));
  wall(b, "x", zb, x0, x1, fl, top, [{ a: x - 1.2, b: x + 1.2, lo: fl + 1.4, hi: fl + 2.4 }], S);
  wall(b, "z", x0, zb, zf, fl, top, [{ a: z - 1, b: z + 0.6, lo: fl + 1.2, hi: fl + 2.4 }], S);
  wall(b, "z", x1, zb, zf, fl, top, [{ a: z - 1.4, b: z - 0.4, lo: fl, hi: fl + 2.2 }], S);
  window3(b, "x", zb - 0.12, x, fl + 1.4, fl + 2.4, 2.4, -1, 0.23);
  window3(b, "z", x0 - 0.12, z - 0.2, fl + 1.2, fl + 2.4, 1.6, -1, 0.23);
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
    // Bargeboards across the end of the roof's overhang, its edge hidden behind them, meeting at the peak.
    const out = zz === zf ? 1 : -1;
    roof.add(new THREE.ExtrudeGeometry(bargeboard(run + 0.02, top + rise - 0.34, rise / run, 0.14), { depth: 0.08, bevelEnabled: false }), T, M(x, 0, zz + out * 0.64 - 0.04));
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
  {
    // The rolling door: four cream sections with a row of glass in the top one, unrolling from the header.
    const gd = new Batch(), gw = 5.6, gh = 2.6, cream = MATS.trim();
    gd.add(new THREE.BoxGeometry(gw, gh, 0.05), cream, M(0, -gh / 2, 0));
    for (let i = 1; i < 4; i++) gd.add(new THREE.BoxGeometry(gw, 0.03, 0.07), MATS.rubber(), M(0, -i * (gh / 4), 0));
    for (let i = 0; i < 6; i++) gd.add(new THREE.BoxGeometry(0.7, 0.32, 0.06), windowMat(), M(-gw / 2 + 0.47 + i * 0.93, -gh / 8, 0.005));
    const door = gd.build();
    door.position.set(x, fl + gh, zf - 0.02);
    door.name = "garage-door";
    g.add(door);
    home.movers.push(mover((t) => { door.visible = t > 0.01; door.scale.y = Math.max(0.01, t); }, 4, 3));
  }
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
    // Wound so the faces look up: wound the other way they faced down, were culled from above, and the grass showed through.
    if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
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
  // A tall bronze post on a stone base, crossed below the lantern by a black bar, east to west, with a black ball at each end.
  const b = new Batch(), up = 0.8, black = std({ color: 0x151515, roughness: 0.35, metalness: 0.4 });
  b.add(new THREE.BoxGeometry(0.3, 0.2, 0.3), MAT.stone(), M(0, 0.1, 0));
  b.add(new THREE.BoxGeometry(0.11, 1.7 + up, 0.11), MATS.bronze(), M(0, 1.05 + up / 2, 0));
  const by = 2.4 - 0.2032, bh = 0.45 - 0.0762; // the bar's height, 8 in below where it first was, and its half-length, 3 in shorter each side
  b.add(new THREE.BoxGeometry(2 * bh, 0.045, 0.045), black, M(0, by, 0));
  for (const dx of [-bh, bh]) b.add(new THREE.SphereGeometry(0.0575, 12, 8), black, M(dx, by, 0)); // balls 11.5 cm across
  b.add(new THREE.BoxGeometry(0.3, 0.42, 0.3), MATS.amber(), M(0, 2.1 + up, 0));
  for (const [dx, dz] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) b.add(new THREE.BoxGeometry(0.03, 0.46, 0.03), MATS.bronze(), M(dx, 2.1 + up, dz));
  b.add(new THREE.ConeGeometry(0.3, 0.16, 4).rotateY(Math.PI / 4), MATS.bronze(), M(0, 2.4 + up, 0));
  b.add(new THREE.BoxGeometry(0.36, 0.04, 0.36), MATS.bronze(), M(0, 1.88 + up, 0));
  const g = b.build();
  g.userData.light = [0, 2.1 + up, 0];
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

/** A wooden dock where the gravel lane meets the lake: plank decking on two stringers over pairs of posts, a wider landing
 *  at the end with a bench, and a rowboat tied alongside. */
function dock() {
  const g = new THREE.Group(), b = new Batch();
  const deck = snowable(null, 0x8e7c66, 0.85), post = std({ color: 0x5e4c3c, roughness: 0.9 });
  const { x, z0, z1, w } = DOCK, top = LAKE_Y + 0.62, land = z1 - 3.2;
  // Posts in pairs every two meters, down into the lake bed; the landing's corners stand up past the deck as bollards.
  const postAt = (px: number, pz: number, up = 0) => {
    const foot = Math.min(heightAt(px, pz), LAKE_Y) - 0.4, h = top + up - foot;
    b.add(new THREE.CylinderGeometry(0.09, 0.1, h, 8), post, M(px, foot + h / 2, pz));
  };
  for (let z = z0 + 0.4; z < land; z += 2) for (const s of [-1, 1]) postAt(x + s * (w / 2 - 0.08), z);
  for (const s of [-1, 1]) for (const z of [land, z1 - 0.15]) postAt(x + s * (w / 2 + 0.7), z, 0.45);
  // Stringers under the planks, and the planks across them with narrow gaps.
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.08, 0.2, land - z0), post, M(x + s * (w / 2 - 0.2), top - 0.15, (z0 + land) / 2));
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.08, 0.2, z1 - land), post, M(x + s * (w / 2 + 0.6), top - 0.15, (land + z1) / 2));
  for (let z = z0 + 0.08; z < z1; z += 0.17) {
    const wide = z > land ? w + 1.6 : w;
    b.add(new THREE.BoxGeometry(wide, 0.045, 0.15), deck, M(x, top - 0.02, z, 0, (Math.sin(z * 37) * 0.008), 0));
  }
  // A bench across the landing's end, looking out over the lake.
  b.add(new THREE.BoxGeometry(1.6, 0.05, 0.4), deck, M(x, top + 0.45, z1 - 0.55));
  for (const s of [-1, 1]) b.add(new THREE.BoxGeometry(0.08, 0.45, 0.36), post, M(x + s * 0.68, top + 0.22, z1 - 0.55));
  // Cleats on the east edge, where the boat is tied.
  const cleat = std({ color: 0x2b2b2b, roughness: 0.4, metalness: 0.6 });
  for (const z of [land + 0.6, z1 - 0.9]) b.add(new THREE.BoxGeometry(0.06, 0.06, 0.26), cleat, M(x + w / 2 + 0.68, top + 0.04, z));
  g.add(b.build());
  const boat = rowboat();
  boat.position.set(x + w / 2 + 1.55, LAKE_Y - 0.02, (land + z1) / 2 - 0.3);
  boat.rotation.y = 0.04;
  g.add(boat);
  // The bow line, from the boat's bow ring to the cleat.
  const bow = new THREE.Vector3(x + w / 2 + 1.5, LAKE_Y + 0.32, (land + z1) / 2 + 1.35), to = new THREE.Vector3(x + w / 2 + 0.68, top + 0.06, z1 - 0.9);
  const len = bow.distanceTo(to), rope = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, len, 5), std({ color: 0xcdbb94, roughness: 1 }));
  rope.position.copy(bow).add(to).multiplyScalar(0.5);
  rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(bow).normalize());
  g.add(rope);
  return g;
}

/** A wooden rowboat, about 3.6 m long: a painted hull, varnished inside, with two thwarts and a pair of oars shipped. */
function rowboat() {
  const g = new THREE.Group(), L = 1.8, Wd = 0.66, D = 0.46;
  // The hull: the lower half of a sphere, drawn out long, pinched to a point at the bow and lifted there (a little sheer).
  const hull = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  const p = hull.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getZ(i), bow = Math.max(0, t);
    p.setXYZ(i, p.getX(i) * Wd * (1 - 0.62 * bow ** 1.6), p.getY(i) * D + 0.42 + 0.14 * bow ** 2 + 0.05 * Math.max(0, -t) ** 2, t * L);
  }
  hull.computeVertexNormals();
  const out = new THREE.Mesh(hull, std({ color: 0x264f42, roughness: 0.8 }));
  const varnish = MAT.wood().clone();
  varnish.color.setHex(0xc49a6a);
  varnish.side = THREE.BackSide;
  const inside = new THREE.Mesh(hull, varnish);
  // A white rubbing strake round the rim.
  const rim: THREE.Vector3[] = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2, t = Math.cos(a), bow = Math.max(0, t);
    rim.push(new THREE.Vector3(Math.sin(a) * Wd * (1 - 0.62 * bow ** 1.6), 0.42 + 0.14 * bow ** 2 + 0.05 * Math.max(0, -t) ** 2, t * L));
  }
  const strake = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 96, 0.03, 6, true), std({ color: 0xf3efe4, roughness: 0.5 }));
  for (const m of [out, inside, strake]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  const b = new Batch(), wood = MAT.wood();
  // Thwarts, sized to the hull's width where they sit.
  for (const z of [-0.55, 0.45]) {
    const half = Wd * Math.sqrt(1 - (z / L) ** 2) * (1 - 0.62 * Math.max(0, z / L) ** 1.6) * 0.86;
    b.add(new THREE.BoxGeometry(half * 2, 0.04, 0.26), wood, M(0, 0.3, z));
  }
  // The oars, shipped along the thwarts, blades toward the stern.
  for (const s of [-1, 1]) {
    b.add(new THREE.CylinderGeometry(0.022, 0.022, 2.4, 6), wood, M(s * 0.3, 0.38, -0.05, Math.PI / 2, s * 0.05, 0));
    b.add(new THREE.BoxGeometry(0.15, 0.015, 0.5), wood, M(s * 0.3 + s * 0.06, 0.38, -1.3, 0, s * 0.05, 0));
  }
  // The bow ring.
  b.add(new THREE.TorusGeometry(0.045, 0.01, 6, 12), std({ color: 0x8a7a5a, metalness: 0.7, roughness: 0.4 }), M(0, 0.52, L * 0.96));
  g.add(b.build());
  return g;
}

/** The driveway's gravel and the gravel lane, the paved road across it, a stop sign, a road sign, the mailbox, and the dock. */
function roads() {
  const g = new THREE.Group();
  // The driveway's gravel and the gravel lane it meets (makeDriveway), and the paved road across the lane.
  g.add(makeDriveway());
  g.add(ribbon([[-700, CROSS_Z], [700, CROSS_Z]], 7, 3, 0.075, MATS.road(), 12));
  // Where the lane crosses it, the pavement again, finer and a little higher, so the lane's edges can't rise through it:
  // from x = 32 to 56, 24 m, two whole 12 m repeats lined up with the long length's (from -700), so its dashes match.
  g.add(ribbon([[32, CROSS_Z], [56, CROSS_Z]], 7, 0.5, 0.09, MATS.road(), 12));
  g.add(dock());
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
/** The lantern posts: by the porch steps, along the walk and the drive, by the patio, and at the kitchen garden's far end */
export const LAMP_SPOTS = [[-1.9, 2.95], [1.9, 2.95], [9.2, 3.6], [13.9, 0.3], [18.1, 9.6], [25.4, 17.0], [33.5, 21.5], [42.4, 23.8], [-9.6, 4.3], [0.9, 13.6]] as const;
/** Benches (x, z, turn): at the far end of the kitchen garden's middle path, looking back up it to the house; by the pond; and by the drive */
export const BENCH_SPOTS = [[0, 14.4, Math.PI], [-12.6, 9.6, 0.9], [11.8, 6.2, -Math.PI / 2 + 0.2]] as const;

export function buildHome(): Home {
  const home: Home = { group: new THREE.Group(), cutaway: [], attic: [], lamps: [], roomLights: [], chimneys: [], appliances: [], umbrella: null, pads: [], perch: new THREE.Vector3(), movers: [] };
  home.group.add(bungalow(home), garage(home), patio(home), raisedBeds(), roads());
  for (const [x, z] of LAMP_SPOTS) {
    const l = lanternPost();
    l.position.set(x, heightAt(x, z), z);
    home.group.add(l);
    home.lamps.push(new THREE.Vector3(x, heightAt(x, z) + 2.9, z));
  }
  for (const [x, z, ry] of BENCH_SPOTS) {
    const b = missionBench();
    b.position.set(x, heightAt(x, z), z);
    b.rotation.y = ry;
    home.group.add(b);
  }
  return home;
}
