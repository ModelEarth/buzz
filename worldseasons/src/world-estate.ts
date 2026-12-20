import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { Batch, M, MAT, TEX, canvasTex, curveTube, gable, hipRoof, lathe, rng, windowMat } from "./world-kit";
import { HEDGE, broadleaf, snowable } from "./world-nature";
import { OUTFLOW, POND, RILL, STREAM, TOWERS, TRAMPOLINE, heightAt, streamRibbon, waterMaterial } from "./world-land";
import { buildHome, lanternPost, missionBench, type Home } from "./world-home";

// The garden's structures: the home and its grounds (world-home.ts), the two air-to-water units that feed the stream and
// the rill, and the Water from Air trailer, in a retro yet modern finish of ceramic, chrome, copper and glass. The pieces a person can
// place (bench, lamp, fountain, summerhouse, bird bath, pond, trampoline, the Water from Air stand) are here too.

/** Lamp and lantern glass: warm, brighter at night (emissiveIntensity set by season). */
export const GLOW = new THREE.MeshStandardMaterial({ color: 0xfff2d6, emissive: 0xffc46e, emissiveIntensity: 0.15, roughness: 0.3, transparent: true, opacity: 0.92 });
/** Falling and leaping water: the fountain's jets and the towers' trickles. */
export const JET = new THREE.MeshStandardMaterial({ color: 0xe4f6ff, emissive: 0x7fc4e0, emissiveIntensity: 0.25, roughness: 0.05, transparent: true, opacity: 0.5, depthWrite: false });
/** The soft cyan light on the condensers, that shows they're making water. */
export const CONDENSE = new THREE.MeshStandardMaterial({ color: 0xbff6ff, emissive: 0x52d8ff, emissiveIntensity: 1.6 });
const SLATE = snowable(TEX.shingle(), 0xffffff, 0.7);
const COPPER_ROOF = snowable(null, 0x6fa595, 0.5);
const WATER = waterMaterial(0, 0.6);
const STILL = waterMaterial(0, 0.35);

type V3 = readonly [number, number, number];

// ---------- Art Nouveau pieces ----------

/** A bench, craftsman style (Mission oak). Faces +z. */
export function bench(len = 1.6) {
  return missionBench(len);
}

/** A lantern post, craftsman style. */
export function lamp() {
  return lanternPost();
}

/** The fountain: a round stone basin, bronze lily pads, and a verdigris lily stem with a tulip bowl that spills water. */
export function fountain(scale = 1) {
  const b = new Batch();
  b.add(lathe([[2.95, 0], [3.05, 0.1], [3.05, 0.42], [2.95, 0.55], [2.78, 0.58], [2.7, 0.5], [2.68, 0.16], [0, 0.16]], 64), MAT.stone(), undefined, 0.6);
  b.add(new THREE.CylinderGeometry(2.69, 2.69, 0.02, 64), WATER, M(0, 0.46, 0));
  b.add(lathe([[0.55, 0.16], [0.4, 0.4], [0.22, 0.8], [0.15, 1.6], [0.22, 1.85], [0.55, 2.0], [0.78, 2.16], [0.74, 2.24], [0.2, 2.12], [0.1, 2.55], [0.26, 2.82], [0.34, 3.0], [0.3, 3.04], [0.04, 2.96]], 32), MAT.verdigrisCopper());
  b.add(new THREE.CylinderGeometry(0.7, 0.7, 0.02, 32), WATER, M(0, 2.17, 0));
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a);
    b.add(curveTube([[c * 0.3, 0.3, s * 0.3], [c * 0.75, 0.9, s * 0.75], [c * 0.6, 1.4, s * 0.6], [c * 0.3, 1.5, s * 0.3], [c * 0.38, 1.3, s * 0.38]], 0.045, 30, 6), MAT.verdigrisCopper());
    b.add(new THREE.CylinderGeometry(0.5, 0.5, 0.03, 20, 1, false, 0.4, Math.PI * 1.75), MAT.verdigrisCopper(), M(c * 1.8, 0.48, s * 1.8, 0, a));
  }
  const g = b.build();
  const jets = new THREE.Group();
  jets.name = "jet";
  const top = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.9, 10, 1, true), JET);
  top.position.y = 3.4;
  jets.add(top);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, c = Math.cos(a), s = Math.sin(a);
    jets.add(new THREE.Mesh(curveTube([[c * 0.76, 2.2, s * 0.76], [c * 1.1, 2.1, s * 1.1], [c * 1.5, 1.4, s * 1.5], [c * 1.75, 0.5, s * 1.75]], 0.022, 20, 5), JET));
  }
  g.add(jets);
  g.scale.setScalar(scale);
  return g;
}

/** A solar glass texture: dark blue cells with gold leading, for the dragonfly-wing roof. */
const solarTex = () => canvasTex(512, 256, (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#152a55");
  g.addColorStop(1, "#0d1a38");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = "rgba(214,178,98,.85)";
  c.lineWidth = 3;
  for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(0, h / 2); c.quadraticCurveTo(w * 0.5, (i / 8) * h, w, (i / 8) * h); c.stroke(); }
  for (let x = 0; x <= w; x += w / 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
});

/** The condenser: a mirror-polished onion dome with a crown of fins that turns slowly, and a soft cyan ring. */
function condenser(b: Batch, x: number, y: number, z: number, s = 1) {
  b.add(lathe([[0.22, 0], [0.55, 0.12], [0.72, 0.42], [0.66, 0.78], [0.38, 1.08], [0.12, 1.32], [0.03, 1.55]].map(([r, h]) => [r * s, h * s] as const), 40), MAT.chrome(), M(x, y, z));
  b.add(new THREE.TorusGeometry(0.6 * s, 0.035 * s, 8, 48), CONDENSE, M(x, y + 0.2 * s, z, Math.PI / 2, 0, 0));
  b.add(lathe([[0.06, 0], [0.1, 0.1], [0.03, 0.3], [0.05, 0.42], [0, 0.6]].map(([r, h]) => [r * s, h * s] as const), 10), MAT.brass(), M(x, y + 1.5 * s, z));
}
function fins(s = 1) {
  const b = new Batch();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    b.add(new THREE.BoxGeometry(0.42 * s, 0.03 * s, 0.11 * s), i % 2 ? MAT.chrome() : MAT.brass(), M(Math.cos(a) * 0.92 * s, 0, Math.sin(a) * 0.92 * s, 0, -a, 0.45));
  }
  b.add(new THREE.TorusGeometry(0.72 * s, 0.025 * s, 6, 48), MAT.brass(), M(0, 0, 0, Math.PI / 2, 0, 0));
  const g = b.build();
  g.name = "fins";
  return g;
}

/** An air-to-water unit, plain and compact: a glossy white cabinet on a concrete pad, a glass sight tube showing the
 *  water it has made, a fan housing with turning fins and a soft cyan ring on top, and a brass tap that trickles into the
 *  stream or rill beside it (local +x). About 2.6 m tall. */
export function airTower() {
  const b = new Batch();
  b.add(new RoundedBoxGeometry(1.7, 0.16, 1.4, 2, 0.05), MAT.stone(), M(0, 0.08, 0), 0.6);
  b.add(new RoundedBoxGeometry(1.0, 1.5, 0.8, 3, 0.12), MAT.ceramic(), M(0, 0.91, 0));
  b.add(new RoundedBoxGeometry(1.04, 0.1, 0.84, 2, 0.04), MAT.chrome(), M(0, 0.3, 0));
  // The sight tube on the front, and a brass rule at its foot and head.
  b.add(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 16, 1, true), MAT.glass(), M(-0.22, 1.0, 0.41));
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 16), MAT.waterGlass(), M(-0.22, 0.85, 0.41));
  for (const y of [0.55, 1.45]) b.add(new THREE.CylinderGeometry(0.085, 0.085, 0.04, 16), MAT.brass(), M(-0.22, y, 0.41));
  // The fan housing and the condenser's ring.
  b.add(new THREE.CylinderGeometry(0.48, 0.52, 0.5, 32), MAT.chrome(), M(0, 1.91, 0));
  b.add(new THREE.TorusGeometry(0.5, 0.025, 8, 40), CONDENSE, M(0, 1.8, 0, Math.PI / 2, 0, 0));
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.2, 10), MAT.brass(), M(0, 2.25, 0));
  // The tap.
  b.add(curveTube([[0.5, 0.75, 0], [0.62, 0.75, 0], [0.68, 0.62, 0]], 0.03, 12, 6), MAT.brass());
  const g = b.build();
  const f = fins(0.5);
  f.position.y = 2.2;
  g.add(f);
  const trickle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.03, 0.55, 8, 1, true), JET);
  trickle.position.set(0.68, 0.33, 0);
  trickle.name = "jet";
  g.add(trickle);
  return g;
}

/**
 * Water from Air, DorDare's stand: makes drinking water from the air and sells lemonade, cola, water and adult drinks.
 * Art Nouveau with a modern finish: a glossy white ceramic body on a stone plinth, wrapped by verdigris whiplash ironwork;
 * a fan of curved glass over the counter; a band of mirror-polished steel; dragonfly-wing solar glass on the roof; and at
 * one end a polished condenser tower whose fins turn slowly. Each end has a door that says "I dare you."
 */
export function waterStand() {
  const b = new Batch();
  const L = 5.6, D = 2.3, base = 0.45, H = 2.25, top = base + H, front = D / 2;
  b.add(new THREE.BoxGeometry(L + 0.3, base + 0.9, D + 0.3), MAT.stone(), M(0, (base - 0.9) / 2, 0), 0.6);
  b.add(new RoundedBoxGeometry(L, H, D, 3, 0.24), MAT.ceramic(), M(0, base + H / 2, 0));
  // The mirror band round the body, and a brass rule above it.
  b.add(new RoundedBoxGeometry(L + 0.04, 0.26, D + 0.04, 2, 0.1), MAT.chrome(), M(0, base + 0.5, 0));
  b.add(new RoundedBoxGeometry(L + 0.05, 0.04, D + 0.05, 1, 0.02), MAT.brass(), M(0, base + 0.68, 0));
  // Whiplash ironwork rising from each corner over the roof's edge.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = (sx * L) / 2, z = (sz * D) / 2;
    b.add(curveTube([[x, base, z], [x + sx * 0.12, base + 0.9, z + sz * 0.08], [x - sx * 0.05, base + 1.8, z], [x + sx * 0.15, top + 0.3, z + sz * 0.15], [x - sx * 0.25, top + 0.55, z - sz * 0.05], [x - sx * 0.35, top + 0.4, z - sz * 0.15]], 0.04, 40, 6), MAT.iron());
  }
  // The serving window: warm inside, a stained-glass transom above, and a brass counter.
  const cx = -0.45;
  b.add(new THREE.BoxGeometry(2.5, 1.0, 0.04), GLOW, M(cx, base + 1.35, front + 0.005));
  b.add(new THREE.BoxGeometry(2.5, 0.36, 0.05), MAT.stained(), M(cx, base + 2.05, front + 0.01));
  b.add(curveTube([[cx - 1.3, base + 0.85, front + 0.04], [cx - 1.32, base + 1.9, front + 0.04], [cx - 0.9, base + 2.3, front + 0.04], [cx, base + 2.4, front + 0.04], [cx + 0.9, base + 2.3, front + 0.04], [cx + 1.32, base + 1.9, front + 0.04], [cx + 1.3, base + 0.85, front + 0.04]], 0.04, 50, 6), MAT.iron());
  b.add(new RoundedBoxGeometry(2.9, 0.07, 0.58, 2, 0.03), MAT.brass(), M(cx, base + 0.85, front + 0.27));
  // Dispensers: lemonade, cola and water in glass, with brass taps; a three-handle tap for adult drinks; tall cups.
  const ct = base + 0.89, dz = front + 0.3;
  const jug = (x: number, col: number, op: number) => {
    b.add(new THREE.CylinderGeometry(0.13, 0.13, 0.42, 24), new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: op, roughness: 0.05, clearcoat: 1 }), M(x, ct + 0.23, dz));
    b.add(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 24), MAT.brass(), M(x, ct + 0.46, dz));
    b.add(new THREE.CylinderGeometry(0.11, 0.13, 0.04, 24), MAT.brass(), M(x, ct + 0.02, dz));
    b.add(new THREE.BoxGeometry(0.04, 0.05, 0.08), MAT.brass(), M(x, ct + 0.08, dz + 0.15));
  };
  jug(cx - 1.0, 0xf3dd5a, 0.85);
  jug(cx - 0.62, 0x4a2410, 0.9);
  jug(cx - 0.24, 0xcbeeff, 0.5);
  b.add(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 12), MAT.chrome(), M(cx + 0.3, ct + 0.21, dz - 0.05));
  b.add(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), MAT.chrome(), M(cx + 0.3, ct + 0.42, dz - 0.05, 0, 0, Math.PI / 2));
  [0xc0392b, 0x1f6fb2, 0xe2a400].forEach((c, i) => b.add(new THREE.BoxGeometry(0.05, 0.18, 0.05), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), M(cx + 0.12 + i * 0.18, ct + 0.54, dz - 0.05)));
  for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 14), MAT.ceramic(), M(cx + 0.7 + i * 0.15, ct + 0.08, dz + 0.08));
  // The fan of curved glass over the counter, on iron ribs.
  const fan = new THREE.CylinderGeometry(1.6, 1.6, 3.2, 24, 1, true, 0, 1.15);
  b.add(fan, MAT.glass(), M(cx, base + 1.25, front - 0.2, 0, 0, Math.PI / 2).multiply(M(0, 0, 0, 0, Math.PI / 2 - 0.05, 0)));
  for (let i = 0; i < 5; i++) {
    const x = cx - 1.55 + i * 0.775;
    b.add(curveTube([[x, base + 2.45, front], [x, base + 2.62, front + 0.5], [x, base + 2.55, front + 1.0], [x, base + 2.32, front + 1.32]], 0.025, 16, 5), MAT.iron());
  }
  // The sign, in stained glass, on an iron arch above the canopy.
  const sign = canvasTex(1024, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#f6e6bf");
    g.addColorStop(1, "#e2c48a");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#34574a";
    c.lineWidth = 10;
    c.strokeRect(8, 8, w - 16, h - 16);
    c.lineWidth = 6;
    for (const s of [-1, 1]) {
      c.beginPath();
      const x = w / 2 + s * w * 0.44;
      c.moveTo(x, h * 0.85);
      c.bezierCurveTo(x - s * 60, h * 0.6, x + s * 30, h * 0.3, x - s * 40, h * 0.15);
      c.stroke();
    }
    c.fillStyle = "#1f3d35";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "italic 700 110px Georgia, 'Times New Roman', serif";
    c.fillText("Water from Air", w / 2, h * 0.44);
    c.font = "600 42px Georgia, serif";
    c.fillText("DorDare · Lemonade · Cola · Water", w / 2, h * 0.8);
  });
  b.add(new THREE.PlaneGeometry(3.2, 0.8), new THREE.MeshStandardMaterial({ map: sign, emissive: 0xffd9a0, emissiveMap: sign, emissiveIntensity: 0.12, roughness: 0.3 }), M(cx, top + 0.62, front + 0.02));
  b.add(curveTube([[cx - 1.7, top - 0.05, front], [cx - 1.75, top + 0.6, front + 0.02], [cx - 1.2, top + 1.15, front + 0.02], [cx, top + 1.25, front + 0.02], [cx + 1.2, top + 1.15, front + 0.02], [cx + 1.75, top + 0.6, front + 0.02], [cx + 1.7, top - 0.05, front]], 0.04, 50, 6), MAT.iron());
  // Back: the long name.
  const back = canvasTex(1200, 240, (c, w, h) => {
    c.fillStyle = "#34574a";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d6b262";
    c.lineWidth = 6;
    c.strokeRect(12, 12, w - 24, h - 24);
    c.fillStyle = "#f4ead2";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "italic 700 92px Georgia, serif";
    c.fillText("Water from Air", w / 2, h * 0.42);
    c.font = "600 40px Georgia, serif";
    c.fillText("by DorDare · drinking water made from the air", w / 2, h * 0.78);
  });
  b.add(new THREE.PlaneGeometry(4.6, 0.92), new THREE.MeshStandardMaterial({ map: back, roughness: 0.4 }), M(0, base + 1.45, -front - 0.012, 0, Math.PI, 0));
  // The doors at each end.
  const doorTex = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = "#34574a";
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#d6b262";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(20, h - 20);
    c.lineTo(20, 120);
    c.quadraticCurveTo(w / 2, 10, w - 20, 120);
    c.lineTo(w - 20, h - 20);
    c.closePath();
    c.stroke();
    c.fillStyle = "#f4ead2";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.font = "italic 800 64px Georgia, serif";
    c.fillText("I dare", w / 2, h * 0.5);
    c.fillText("you.", w / 2, h * 0.63);
    c.fillStyle = "#d6b262";
    c.beginPath();
    c.arc(w - 46, h * 0.57, 12, 0, Math.PI * 2);
    c.fill();
  });
  for (const s of [1, -1]) b.add(new THREE.PlaneGeometry(0.95, 1.9), new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.4 }), M(s * (L / 2 + 0.012), base + 1.0, 0, 0, (s * Math.PI) / 2, 0));
  // Dragonfly-wing solar glass on the roof, either side of a brass spine.
  const wing = new THREE.Shape();
  wing.moveTo(0, 0);
  wing.bezierCurveTo(0.6, 0.55, 2.0, 0.7, 2.5, 0.35);
  wing.bezierCurveTo(2.7, 0.1, 2.2, -0.25, 1.4, -0.2);
  wing.bezierCurveTo(0.8, -0.2, 0.3, -0.12, 0, 0);
  const wingGeo = new THREE.ShapeGeometry(wing, 24);
  const solar = new THREE.MeshPhysicalMaterial({ map: solarTex(), roughness: 0.15, metalness: 0.3, clearcoat: 1, side: THREE.DoubleSide });
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.add(wingGeo, solar, M(-0.8 + k * 0.05, top + 0.18, 0, -Math.PI / 2 + s * 0.18, k > 0 ? 0 : Math.PI, 0).multiply(M(0, 0, 0, 0, 0, s > 0 ? 0 : 0)).multiply(new THREE.Matrix4().makeScale(1, s, 1)));
  b.add(new THREE.CylinderGeometry(0.06, 0.06, 4.6, 10), MAT.brass(), M(-0.8, top + 0.2, 0, 0, 0, Math.PI / 2));
  // The condenser tower at one end: a polished column up to the dome and its turning fins.
  const tx = L / 2 - 0.55;
  b.add(lathe([[0.3, 0], [0.24, 0.15], [0.16, 0.4], [0.14, 1.3], [0.2, 1.45]], 24), MAT.chrome(), M(tx, top, 0));
  condenser(b, tx, top + 1.45, 0, 0.85);
  const g = b.build();
  const f = fins(0.85);
  f.position.set(tx, top + 1.8, 0);
  g.add(f);
  return g;
}

/** A small Victorian summerhouse: six-sided, white clapboard with arched windows, under a bell roof of slate. */
export function summerhouse(seed = 1) {
  const r = rng(seed);
  const b = new Batch();
  b.add(new THREE.CylinderGeometry(1.75, 1.85, 0.5, 6), MAT.stone(), M(0, 0.05, 0, 0, Math.PI / 6, 0), 0.6);
  b.add(new THREE.CylinderGeometry(1.45, 1.45, 2.3, 6), MAT.clapboard(), M(0, 1.45, 0, 0, Math.PI / 6, 0), 0.5);
  b.add(new THREE.CylinderGeometry(1.6, 1.6, 0.18, 6), MAT.paint(), M(0, 2.6, 0, 0, Math.PI / 6, 0));
  const rb = new Batch();
  rb.add(lathe([[1.95, 0], [1.7, 0.3], [1.1, 0.9], [0.5, 1.6], [0.08, 2.2]], 6), SLATE, M(0, 2.66, 0, 0, Math.PI / 6, 0), 0.55);
  b.add(lathe([[0.08, 0], [0.13, 0.1], [0.04, 0.3], [0.09, 0.42], [0, 0.75]], 10), MAT.brass(), M(0, 4.8, 0));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const x = Math.sin(a) * 1.27, z = Math.cos(a) * 1.27;
    if (i === 0) {
      b.add(new THREE.BoxGeometry(0.85, 1.85, 0.08), MAT.darkWood(), M(x, 1.25, z, 0, a));
      b.add(new THREE.BoxGeometry(0.85, 0.3, 0.06), MAT.stained(), M(x, 2.33, z, 0, a));
    } else {
      b.add(new THREE.BoxGeometry(0.6, 1.1, 0.06), windowMat(), M(x, 1.6, z, 0, a));
      b.add(new THREE.BoxGeometry(0.76, 0.08, 0.12), MAT.paint(), M(x, 2.19, z, 0, a));
      b.add(new THREE.BoxGeometry(0.76, 0.07, 0.16), MAT.paint(), M(x, 1.02, z, 0, a));
    }
  }
  const g = b.build();
  g.add(rb.build());
  g.rotation.y = r() * 0.2;
  return g;
}

/** A bird bath: a turned stone pedestal and bowl, with a bird on its rim. */
export function birdbath() {
  const b = new Batch();
  b.add(lathe([[0.42, 0], [0.4, 0.1], [0.2, 0.25], [0.14, 0.6], [0.2, 0.85], [0.32, 0.95], [0.72, 1.1], [0.75, 1.2], [0.62, 1.18], [0, 1.08]], 32), MAT.stone(), undefined, 0.8);
  b.add(new THREE.CylinderGeometry(0.62, 0.62, 0.02, 28), WATER, M(0, 1.16, 0));
  const g = b.build();
  const bird = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 14, 10), new THREE.MeshStandardMaterial({ color: 0x5a6f8a, roughness: 0.7 }));
  body.scale.set(1.5, 1, 1);
  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshStandardMaterial({ color: 0xd98a4a, roughness: 0.8 }));
  breast.position.set(0.06, -0.02, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), body.material);
  head.position.set(0.12, 0.07, 0);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.05, 6), new THREE.MeshStandardMaterial({ color: 0x2a2a2a }));
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(0.19, 0.07, 0);
  bird.add(body, breast, head, beak);
  bird.position.set(0.66, 1.3, 0);
  bird.name = "bird";
  g.add(bird);
  return g;
}

/** A round trampoline, 3.7 m across: a galvanized frame on three W-shaped legs, a black jumping mat under a blue pad
 *  over the springs, a safety net on six foam-sleeved poles with a door opening toward +z, and a small ladder up to it.
 *  `foot` gives the ground's height under a point, relative to the middle, so each leg reaches the ground on a slope. */
export function trampoline(foot: (x: number, z: number) => number = () => 0) {
  const b = new Batch();
  const steel = new THREE.MeshStandardMaterial({ color: 0xb9c0c6, metalness: 0.8, roughness: 0.35 });
  const foam = new THREE.MeshStandardMaterial({ color: 0x1e1f22, roughness: 0.85 });
  const pad = new THREE.MeshStandardMaterial({ color: 0x2d6fd0, roughness: 0.6 });
  const matM = new THREE.MeshStandardMaterial({ color: 0x18181a, roughness: 0.95 });
  const up = new THREE.Vector3(0, 1, 0);
  const bar = (a: THREE.Vector3, c: THREE.Vector3, r: number, mat: THREE.Material) => {
    const d = c.clone().sub(a), len = d.length();
    const m = new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(up, d.normalize()), new THREE.Vector3(1, 1, 1));
    b.add(new THREE.CylinderGeometry(r, r, len, 10), mat, m);
  };
  const R = 1.83, Y = 0.9, at = (a: number, r: number, y: number) => new THREE.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
  // The frame, the mat and the pad over the springs.
  b.add(new THREE.TorusGeometry(R, 0.03, 8, 64), steel, M(0, Y, 0, Math.PI / 2, 0, 0));
  b.add(new THREE.CircleGeometry(1.58, 48), matM, M(0, Y - 0.01, 0, -Math.PI / 2, 0, 0));
  b.add(lathe([[1.86, Y - 0.02], [1.87, Y + 0.02], [1.84, Y + 0.05], [1.58, Y + 0.05], [1.55, Y + 0.02], [1.56, Y - 0.02]], 64), pad);
  // Three W-legs: two posts each, joined by a bar along the ground, and the enclosure's six poles rising from them.
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3, g = foot(Math.sin(a) * R, Math.cos(a) * R);
    bar(at(a, R, g - 0.1), at(a, R, Y), 0.024, steel);
    if (k % 2 === 0) {
      const a2 = a + Math.PI / 3, g2 = foot(Math.sin(a2) * R, Math.cos(a2) * R);
      bar(at(a, R, g + 0.03), at(a2, R, g2 + 0.03), 0.022, steel);
    }
    bar(at(a, 1.9, Y - 0.15), at(a, 1.9, Y + 1.85), 0.035, foam);
  }
  // The net's top rim, open over the door.
  const gap = 0.2;
  b.add(new THREE.TorusGeometry(1.88, 0.014, 6, 64, Math.PI * 2 - 2 * gap).rotateX(Math.PI / 2).rotateY(-Math.PI / 2 - gap), foam, M(0, Y + 1.8, 0));
  // A small ladder up to the door.
  const lf = foot(0, 2.4);
  for (const s of [-1, 1]) bar(new THREE.Vector3(s * 0.22, lf - 0.05, 2.42), new THREE.Vector3(s * 0.22, Y - 0.04, 2.0), 0.018, steel);
  for (let i = 1; i <= 2; i++) { const t = i / 3; b.add(new THREE.BoxGeometry(0.44, 0.025, 0.1), steel, M(0, lf + (Y - lf) * t, 2.42 - 0.42 * t)); }
  const g = b.build();
  // The net: a fine black mesh, see-through, open at the door.
  const net = canvasTex(64, 64, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.strokeStyle = "rgba(20,20,22,0.95)";
    c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
  });
  net.wrapS = net.wrapT = THREE.RepeatWrapping;
  net.repeat.set(90, 14);
  const netM = new THREE.MeshStandardMaterial({ map: net, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.9 });
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 1.88, 1.75, 64, 1, true, gap, Math.PI * 2 - 2 * gap), netM);
  mesh.position.y = Y + 0.93;
  mesh.name = "net";
  g.add(mesh);
  return g;
}

/** A pond: still water reflecting the sky, edged with river stones, with lily pads and a duck. */
export function pond(seed = 1) {
  const r = rng(seed);
  const b = new Batch();
  b.add(new THREE.CircleGeometry(2.05, 40), STILL, M(0, 0.05, 0, -Math.PI / 2, 0, 0));
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + r() * 0.1;
    const s = 0.22 + r() * 0.16;
    b.add(new THREE.DodecahedronGeometry(s, 1), MAT.stone(), M(Math.cos(a) * 2.15, 0.02, Math.sin(a) * 2.15, r(), r(), r(), 1, 0.6, 1), 1.5);
  }
  const pads = new THREE.MeshStandardMaterial({ color: 0x4a7a3a, roughness: 0.5 });
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, d = 0.6 + r() * 1.1;
    b.add(new THREE.CylinderGeometry(0.22, 0.22, 0.01, 16, 1, false, 0.3, 5.9), pads, M(Math.cos(a) * d, 0.065, Math.sin(a) * d, 0, r() * 6, 0));
  }
  const g = b.build();
  const duck = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0x8a7a62, roughness: 0.7 }));
  body.scale.set(1.5, 0.75, 1);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), new THREE.MeshPhysicalMaterial({ color: 0x1f5a3a, roughness: 0.3, clearcoat: 0.6 }));
  head.position.set(0.25, 0.2, 0);
  const bill = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.07), new THREE.MeshStandardMaterial({ color: 0xe0b23a }));
  bill.position.set(0.37, 0.18, 0);
  duck.add(body, head, bill);
  duck.position.y = 0.12;
  duck.name = "duck";
  g.add(duck);
  return g;
}

// ---------- the garden's fixed structures ----------

/** The conservatory: an iron-and-glass glasshouse with a barrel vault and a domed lantern, on a stone plinth. */
export type Estate = {
  group: THREE.Group;
  fins: THREE.Object3D[];
  jets: THREE.Object3D[];
  umbrella: THREE.Object3D | null;
  blooms: THREE.Object3D[];
  lamps: THREE.Vector3[];
  chimneys: number[][];
  home: Home;
};

/** Everything fixed in the garden: the home and its grounds, the air-to-water towers, the Water from Air trailer, the pond and the stream. */
export function buildEstate(): Estate {
  const group = new THREE.Group();
  const add = (o: THREE.Object3D, x = 0, z = 0, ry = 0, y?: number) => {
    o.position.set(x, y ?? heightAt(x, z), z);
    o.rotation.y = ry;
    group.add(o);
    return o;
  };
  const home = buildHome();
  group.add(home.group);
  // Each turned so its tap pours into the stream or the rill.
  TOWERS.forEach((t, i) => add(airTower(), t.x, t.z, i ? 2.36 : -1.9, heightAt(t.x, t.z) - 0.05));
  // The Water from Air trailer, parked by the driveway where it meets the road, its counter toward the drive.
  add(waterStand(), 38.5, 26.5, -0.35, heightAt(38.5, 26.5) + 0.02);
  add(pond(9), POND.x, POND.z, 0, heightAt(POND.x, POND.z) + 0.02);
  add(birdbath(), -7.6, 7.6, 0);
  // The trampoline in the backyard, its door and ladder toward the house.
  const T = TRAMPOLINE, ty = heightAt(T.x, T.z);
  add(trampoline((x, z) => heightAt(T.x + x, T.z + z) - ty), T.x, T.z, 0, ty);
  const s1 = new THREE.Mesh((STREAM_GEO ??= streamGeometry()), waterMaterial(1));
  s1.receiveShadow = true;
  group.add(s1);
  const fins: THREE.Object3D[] = [];
  const jets: THREE.Object3D[] = [];
  group.traverse((o) => { if (o.name === "fins") fins.push(o); if (o.name === "jet") jets.push(o); });
  return { group, fins, jets, umbrella: home.umbrella, blooms: [], lamps: home.lamps, chimneys: home.chimneys, home };
}

let STREAM_GEO: THREE.BufferGeometry | undefined;
function streamGeometry() {
  const a = streamRibbon([...STREAM, ...OUTFLOW], 1.05);
  const b = streamRibbon(RILL, 0.6);
  const pa = a.toNonIndexed(), pb = b.toNonIndexed();
  const g = new THREE.BufferGeometry();
  const cat = (k: string, n: number) => {
    const x = pa.attributes[k].array as Float32Array, y = pb.attributes[k].array as Float32Array;
    const out = new Float32Array(x.length + y.length);
    out.set(x);
    out.set(y, x.length);
    g.setAttribute(k, new THREE.BufferAttribute(out, n));
  };
  cat("position", 3);
  cat("normal", 3);
  cat("uv", 2);
  return g;
}

