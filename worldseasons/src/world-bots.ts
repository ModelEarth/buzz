import * as THREE from "three/webgpu";
import { MAT } from "./world-kit";
import { heightAt } from "./world-land";

// The caretaker bots. Every one has a friendly animal form in the shared bot finish: mostly white, softly glossy ceramic,
// warm natural wood panels, joints and trim, and small brushed brass details, with rounded shapes, big expressive eyes and
// soft accent lights. They walk, glide on legs or hover, with no wheels or tracks, and each wears a thin status ring that
// glows green when active and amber when charging. Their forms follow the caretaker bots in the builder's Gardens theme.

export type BotKind = "tortoise" | "heron" | "beetle" | "firefly" | "crane" | "hummingbird" | "rabbit" | "hedgehog" | "owl";

export const BOT_KINDS: readonly Readonly<{ id: BotKind; name: string; job: string; icon: string; price: number }>[] = [
  { id: "tortoise", name: "Tortoise Planter", job: "Plants seeds from a brass carousel on its back", icon: "🐢", price: 1450 },
  { id: "heron", name: "Heron Waterer", job: "Waters with a fine mist from its beak, on stilt legs", icon: "🪿", price: 1180 },
  { id: "beetle", name: "Beetle Feeder", job: "Hovers low, feeding plants from a glass hopper", icon: "🪲", price: 690 },
  { id: "firefly", name: "Firefly Weeders", job: "A pair of palm-sized weeders with blinking lights", icon: "✨", price: 420 },
  { id: "crane", name: "Crane Harvester", job: "A tall tripod walker that picks fruit into woven baskets", icon: "🧺", price: 2400 },
  { id: "hummingbird", name: "Hummingbird Drone", job: "Hovers to give single drops of water to each plant", icon: "🐦", price: 380 },
  { id: "rabbit", name: "Rabbit Pruner", job: "Hops through the beds, trimming and deadheading", icon: "🐇", price: 860 },
  { id: "hedgehog", name: "Hedgehog Sweeper", job: "Sweeps the gravel walks with its wooden bristles", icon: "🦔", price: 540 },
  { id: "owl", name: "Owl Night Watch", job: "Perches on a lamp post; its eyes light the garden at night", icon: "🦉", price: 610 },
];
export const botKind = (id: string) => BOT_KINDS.find((b) => b.id === id);

const sph = (r: number, sx = 1, sy = 1, sz = 1, part = false) => {
  const g = new THREE.SphereGeometry(r, 28, 18, 0, Math.PI * 2, 0, part ? Math.PI / 2 : Math.PI);
  g.scale(sx, sy, sz);
  return g;
};
const cyl = (r0: number, r1: number, h: number, seg = 14) => new THREE.CylinderGeometry(r1, r0, h, seg);
const put = (parent: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  o.rotation.set(rx, ry, rz);
  o.castShadow = true;
  parent.add(o);
  return o;
};

/** Two big eyes facing +x: glossy dark domes in wooden rims, with a bright glint and a soft teal iris light. */
function eyes(parent: THREE.Object3D, x: number, y: number, spread: number, r: number, lit?: THREE.Material[]) {
  const iris = new THREE.MeshStandardMaterial({ color: 0x8ff0ff, emissive: 0x5fd8f0, emissiveIntensity: 0.5 });
  lit?.push(iris);
  for (const s of [-1, 1]) {
    const e = new THREE.Group();
    e.position.set(x, y, s * spread);
    e.rotation.y = -s * 0.35;
    put(e, sph(r), MAT.eye());
    put(e, new THREE.TorusGeometry(r * 0.62, r * 0.09, 6, 24), iris, r * 0.62, 0, 0, 0, Math.PI / 2);
    put(e, sph(r * 0.24), MAT.glint(), r * 0.78, r * 0.38, -s * r * 0.2);
    put(e, new THREE.TorusGeometry(r * 1.02, r * 0.16, 8, 28), MAT.wood(), r * 0.15, 0, 0, 0, Math.PI / 2);
    e.name = "eye";
    parent.add(e);
  }
}

function ring(parent: THREE.Object3D, r: number, y: number, sx = 1, sz = 1) {
  const m = put(parent, new THREE.TorusGeometry(r, 0.011 + r * 0.012, 6, 48), MAT.ringActive(), 0, y, 0, Math.PI / 2);
  m.scale.set(sx, sz, 1);
  m.castShadow = false;
  m.name = "ring";
  return m;
}

/** A leg that swings from its hip: wood above a brass knee, ceramic below, and a padded wooden foot. */
function leg(parent: THREE.Object3D, x: number, y: number, z: number, len: number, thick: number) {
  const hip = new THREE.Group();
  hip.position.set(x, y, z);
  put(hip, sph(thick * 1.25), MAT.brass());
  put(hip, cyl(thick, thick * 0.9, len * 0.5), MAT.wood(), 0, -len * 0.25);
  put(hip, sph(thick * 1.05), MAT.brass(), 0, -len * 0.5);
  put(hip, cyl(thick * 0.95, thick * 0.8, len * 0.5), MAT.ceramic(), 0, -len * 0.75);
  put(hip, sph(thick * 1.5, 1.3, 0.55, 1.2), MAT.wood(), thick * 0.3, -len);
  parent.add(hip);
  return hip;
}

type Parts = { legs: THREE.Object3D[]; wings: THREE.Object3D[]; head?: THREE.Object3D; tool?: THREE.Object3D; glow: THREE.Material[]; hover: number };

function tortoise(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  put(g, sph(0.44, 1, 0.62, 0.8, true), MAT.ceramic(), 0, 0.17);
  put(g, sph(0.45, 1, 0.16, 0.82), MAT.wood(), 0, 0.17);
  for (const [x, z, r] of [[0, 0, 0.12], [0.2, 0.13, 0.08], [0.2, -0.13, 0.08], [-0.2, 0.13, 0.08], [-0.2, -0.13, 0.08]] as const)
    put(g, sph(r, 1, 0.25, 1), MAT.wood(), x, 0.17 + 0.27 * Math.sqrt(1 - (x * x + z * z) / 0.15), z);
  // The brass seed carousel on top, with a glass cap.
  put(g, cyl(0.1, 0.09, 0.07, 20), MAT.brass(), -0.04, 0.47);
  put(g, sph(0.08, 1, 0.8, 1, true), MAT.glass(), -0.04, 0.5);
  const head = new THREE.Group();
  head.position.set(0.47, 0.22, 0);
  put(head, cyl(0.06, 0.05, 0.14), MAT.wood(), -0.06, 0, 0, 0, 0, Math.PI / 2);
  put(head, sph(0.12, 1.2, 0.95, 1), MAT.ceramic(), 0.05, 0.04);
  eyes(head, 0.13, 0.08, 0.065, 0.045, p.glow);
  const dib = put(head, cyl(0.012, 0.004, 0.22, 8), MAT.brass(), 0.1, -0.1);
  dib.name = "dibber";
  p.tool = dib;
  g.add(head);
  p.head = head;
  for (const [x, z] of [[0.24, 0.23], [0.24, -0.23], [-0.24, 0.23], [-0.24, -0.23]]) p.legs.push(leg(g, x, 0.17, z, 0.17, 0.045));
  ring(g, 0.45, 0.17, 1, 0.82);
  put(g, sph(0.035), MAT.accent(), -0.42, 0.22, 0);
  return p;
}

function heron(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  const body = new THREE.Group();
  body.position.y = 1.0;
  g.add(body);
  put(body, sph(0.26, 1, 0.6, 0.55), MAT.ceramic());
  for (const s of [-1, 1]) {
    const w = put(body, sph(0.22, 1.2, 0.45, 0.18), MAT.wood(), -0.05, 0.03, s * 0.13, 0, 0, -0.2);
    p.wings.push(w);
  }
  put(body, new THREE.ConeGeometry(0.08, 0.22, 12), MAT.wood(), -0.3, 0.02, 0, 0, 0, Math.PI / 2 + 0.3);
  const neck: [number, number][] = [[0.18, 0.1], [0.24, 0.3], [0.17, 0.48], [0.24, 0.62]];
  for (let i = 0; i < neck.length - 1; i++) {
    const [x0, y0] = neck[i], [x1, y1] = neck[i + 1];
    put(body, cyl(0.04, 0.035, Math.hypot(x1 - x0, y1 - y0)), MAT.ceramic(), (x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, -Math.atan2(x1 - x0, y1 - y0));
    put(body, sph(0.045), MAT.brass(), x1, y1);
  }
  const head = new THREE.Group();
  head.position.set(0.27, 0.68, 0);
  put(head, sph(0.08, 1.3, 0.85, 0.85), MAT.ceramic());
  put(head, new THREE.ConeGeometry(0.025, 0.3, 10), MAT.brass(), 0.22, -0.01, 0, 0, 0, -Math.PI / 2);
  eyes(head, 0.06, 0.03, 0.05, 0.03, p.glow);
  const mist = put(head, sph(0.03), MAT.accent(), 0.38, -0.01);
  mist.name = "mist";
  p.tool = mist;
  body.add(head);
  p.head = head;
  for (const s of [-1, 1]) p.legs.push(leg(g, 0, 0.92, s * 0.08, 0.92, 0.02));
  ring(body, 0.27, 0, 1, 0.6);
  return p;
}

function beetle(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0.35 };
  put(g, sph(0.3, 1, 0.42, 0.75), MAT.ceramic());
  for (const s of [-1, 1]) put(g, sph(0.27, 1, 0.42, 0.38, true), MAT.wood(), -0.04, 0.02, s * 0.11);
  put(g, cyl(0.1, 0.1, 0.16, 20), MAT.glass(), -0.02, 0.2);
  put(g, cyl(0.085, 0.085, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xc8a060, roughness: 0.9 }), -0.02, 0.17);
  put(g, cyl(0.11, 0.11, 0.025, 20), MAT.brass(), -0.02, 0.29);
  const head = new THREE.Group();
  head.position.set(0.27, 0.02, 0);
  put(head, sph(0.1, 1, 0.8, 1.1), MAT.ceramic());
  eyes(head, 0.08, 0.04, 0.06, 0.04, p.glow);
  for (const s of [-1, 1]) put(head, new THREE.TorusGeometry(0.08, 0.008, 5, 16, Math.PI * 0.7), MAT.brass(), 0.05, 0.08, s * 0.04, 0, s * 0.3, 0);
  g.add(head);
  p.head = head;
  put(g, cyl(0.07, 0.07, 0.01, 20), MAT.accent(), 0, -0.125);
  ring(g, 0.3, 0, 1, 0.75);
  return p;
}

function fireflyOne(g: THREE.Group, off: number, p: Parts) {
  const f = new THREE.Group();
  f.position.z = off;
  put(f, sph(0.06, 1.2, 0.7, 0.9), MAT.ceramic(), 0, 0.06);
  put(f, sph(0.04, 1, 0.5, 1.2), MAT.wood(), -0.01, 0.09);
  const tail = new THREE.MeshStandardMaterial({ color: 0xf6ffb0, emissive: 0xd8ff6a, emissiveIntensity: 1 });
  p.glow.push(tail);
  put(f, sph(0.022), tail, -0.07, 0.06);
  eyes(f, 0.06, 0.075, 0.025, 0.018);
  for (const s of [-1, 1]) for (const k of [-1, 0, 1]) put(f, cyl(0.004, 0.003, 0.08, 4), MAT.brass(), k * 0.035, 0.03, s * 0.05, s * 0.9, 0, 0);
  for (const s of [-1, 1]) put(f, cyl(0.004, 0.002, 0.05, 4), MAT.brass(), 0.09, 0.06, s * 0.012, 0, 0, -1);
  ring(f, 0.065, 0.06, 1.2, 0.9);
  g.add(f);
  p.legs.push(f);
}
function firefly(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  fireflyOne(g, -0.16, p);
  fireflyOne(g, 0.16, p);
  return p;
}

function crane(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  const body = new THREE.Group();
  body.position.y = 1.75;
  g.add(body);
  put(body, sph(0.3, 1, 0.7, 0.75), MAT.ceramic());
  put(body, sph(0.3, 1.02, 0.2, 0.77), MAT.wood());
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(0.1, -0.05, s * 0.24);
    put(arm, cyl(0.025, 0.02, 0.45, 8), MAT.wood(), 0.12, -0.2, 0, 0, 0, 0.5);
    put(arm, sph(0.035), MAT.brass(), 0.24, -0.4);
    const basket = put(arm, new THREE.CylinderGeometry(0.13, 0.09, 0.16, 16, 1, true), MAT.wood(), 0.3, -0.5);
    (basket.material as THREE.Material).side = THREE.DoubleSide;
    put(arm, new THREE.TorusGeometry(0.13, 0.012, 5, 20), MAT.brass(), 0.3, -0.42, 0, Math.PI / 2);
    body.add(arm);
    p.wings.push(arm);
  }
  put(body, cyl(0.04, 0.035, 0.5), MAT.ceramic(), 0.25, 0.3, 0, 0, 0, -0.5);
  const head = new THREE.Group();
  head.position.set(0.38, 0.55, 0);
  put(head, sph(0.09, 1.3, 0.9, 0.9), MAT.ceramic());
  put(head, new THREE.ConeGeometry(0.02, 0.18, 8), MAT.brass(), 0.17, 0, 0, 0, 0, -Math.PI / 2);
  put(head, sph(0.05, 1, 0.5, 1), new THREE.MeshStandardMaterial({ color: 0xc8463a, roughness: 0.5 }), -0.02, 0.07);
  eyes(head, 0.07, 0.03, 0.055, 0.032, p.glow);
  body.add(head);
  p.head = head;
  for (const [x, z] of [[0.12, 0.2], [0.12, -0.2], [-0.24, 0]]) p.legs.push(leg(g, x, 1.65, z, 1.62, 0.028));
  ring(body, 0.31, -0.02, 1, 0.75);
  return p;
}

function hummingbird(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 1.3 };
  put(g, sph(0.08, 1.4, 0.7, 0.7), MAT.ceramic());
  put(g, sph(0.06, 1.4, 0.4, 0.75), MAT.wood(), -0.02, 0.03);
  put(g, new THREE.ConeGeometry(0.008, 0.16, 8), MAT.brass(), 0.17, 0.01, 0, 0, 0, -Math.PI / 2);
  put(g, new THREE.ConeGeometry(0.035, 0.1, 10), MAT.wood(), -0.13, 0, 0, 0, 0, Math.PI / 2 + 0.2);
  eyes(g, 0.08, 0.025, 0.035, 0.022, p.glow);
  const wingMat = new THREE.MeshPhysicalMaterial({ color: 0xfaf8f2, roughness: 0.25, transparent: true, opacity: 0.7, clearcoat: 1, side: THREE.DoubleSide });
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.position.set(0.01, 0.04, s * 0.04);
    put(w, sph(0.1, 0.45, 0.06, 1), wingMat, 0, 0, s * 0.09);
    g.add(w);
    p.wings.push(w);
  }
  ring(g, 0.085, 0, 1.4, 0.75);
  return p;
}

function rabbit(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  const body = new THREE.Group();
  body.position.y = 0.24;
  g.add(body);
  put(body, sph(0.2, 1.1, 0.95, 0.85), MAT.ceramic());
  put(body, sph(0.08), MAT.ceramic(), -0.22, 0.04);
  put(body, sph(0.2, 0.9, 0.5, 0.88), MAT.wood(), -0.03, -0.1);
  const head = new THREE.Group();
  head.position.set(0.17, 0.2, 0);
  put(head, sph(0.12, 1.05, 0.95, 1), MAT.ceramic());
  for (const s of [-1, 1]) {
    put(head, sph(0.05, 0.5, 2.6, 0.9), MAT.ceramic(), -0.03, 0.2, s * 0.055, s * 0.15, 0, -0.15);
    put(head, sph(0.032, 0.3, 2.2, 0.6), MAT.wood(), -0.005, 0.2, s * 0.058, s * 0.15, 0, -0.15);
  }
  put(head, sph(0.018), MAT.brass(), 0.12, -0.02);
  eyes(head, 0.08, 0.04, 0.065, 0.04, p.glow);
  body.add(head);
  p.head = head;
  const shears = put(body, cyl(0.008, 0.008, 0.1, 6), MAT.brass(), 0.18, -0.08, 0, 0, 0, 1.2);
  p.tool = shears;
  for (const [x, z, r] of [[0.1, 0.07, 0.04], [0.1, -0.07, 0.04]] as const) p.legs.push(put(g, sph(r, 1.3, 0.7, 1), MAT.wood(), x, 0.03, z));
  for (const s of [-1, 1]) p.legs.push(put(g, sph(0.07, 1.6, 0.6, 0.9), MAT.wood(), -0.12, 0.05, s * 0.1));
  ring(body, 0.21, -0.04, 1.1, 0.85);
  return p;
}

function hedgehog(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  put(g, sph(0.24, 1.15, 0.75, 0.9, true), MAT.ceramic(), 0, 0.07);
  // Wooden bristles in rows down the back.
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 * 3;
    const t = (i % 9) / 9;
    const x = -0.18 + t * 0.32, z = Math.sin(a) * 0.15;
    const y = 0.07 + 0.18 * Math.sqrt(Math.max(0, 1 - (x * x) / 0.08 - (z * z) / 0.05));
    put(g, new THREE.ConeGeometry(0.025, 0.09, 6), MAT.wood(), x, y + 0.03, z, z * 2, 0, 0.5 - x);
  }
  const head = new THREE.Group();
  head.position.set(0.24, 0.12, 0);
  put(head, new THREE.ConeGeometry(0.09, 0.2, 18), MAT.ceramic(), 0.06, 0, 0, 0, 0, -Math.PI / 2);
  put(head, sph(0.022), MAT.brass(), 0.17, 0);
  eyes(head, 0.0, 0.05, 0.06, 0.03, p.glow);
  g.add(head);
  p.head = head;
  const brush = put(g, cyl(0.06, 0.07, 0.04, 16), MAT.wood(), 0.16, 0.02, 0, 0, 0, 0);
  p.tool = brush;
  for (const [x, z] of [[0.12, 0.12], [0.12, -0.12], [-0.12, 0.12], [-0.12, -0.12]]) p.legs.push(leg(g, x, 0.08, z, 0.08, 0.022));
  ring(g, 0.25, 0.075, 1.15, 0.9);
  return p;
}

function owl(g: THREE.Group): Parts {
  const p: Parts = { legs: [], wings: [], glow: [], hover: 0 };
  put(g, sph(0.15, 0.95, 1.4, 1), MAT.ceramic(), 0, 0.22);
  for (const s of [-1, 1]) p.wings.push(put(g, sph(0.12, 0.6, 1.3, 0.3), MAT.wood(), -0.02, 0.2, s * 0.13));
  const head = new THREE.Group();
  head.position.set(0, 0.44, 0);
  put(head, sph(0.14, 0.95, 0.85, 1.05), MAT.ceramic());
  put(head, cyl(0.12, 0.12, 0.02, 24), MAT.wood(), 0.11, 0, 0, 0, 0, Math.PI / 2);
  for (const s of [-1, 1]) put(head, new THREE.ConeGeometry(0.035, 0.1, 8), MAT.wood(), 0, 0.12, s * 0.08, s * 0.4, 0, 0);
  put(head, new THREE.ConeGeometry(0.015, 0.04, 6), MAT.brass(), 0.14, -0.03, 0, 0, 0, -Math.PI / 2 - 0.4);
  const big = new THREE.MeshStandardMaterial({ color: 0xfff2c8, emissive: 0xffd88a, emissiveIntensity: 0.2 });
  p.glow.push(big);
  for (const s of [-1, 1]) {
    put(head, new THREE.TorusGeometry(0.05, 0.008, 6, 24), big, 0.125, 0.01, s * 0.055, 0, Math.PI / 2);
  }
  eyes(head, 0.12, 0.01, 0.055, 0.04);
  g.add(head);
  p.head = head;
  for (const s of [-1, 1]) put(g, sph(0.035, 1.4, 0.5, 1), MAT.brass(), 0.03, 0.02, s * 0.05);
  ring(g, 0.15, 0.1, 0.95, 1);
  return p;
}

const BUILD: Record<BotKind, (g: THREE.Group) => Parts> = { tortoise, heron, beetle, firefly, crane, hummingbird, rabbit, hedgehog, owl };
const SPEED: Record<BotKind, number> = { tortoise: 0.32, heron: 0.45, beetle: 0.6, firefly: 0.55, crane: 0.38, hummingbird: 1.6, rabbit: 0.9, hedgehog: 0.4, owl: 1.2 };

export type Zone = { x: number; z: number; r: number };

/** One bot: its body, and what it's doing (walking to a spot, then working there for a while). */
export class Bot {
  readonly root = new THREE.Group();
  private body = new THREE.Group();
  private parts: Parts;
  private pos = new THREE.Vector2();
  private heading = Math.random() * Math.PI * 2;
  private target = new THREE.Vector2();
  private wait = Math.random() * 3;
  private phase = Math.random() * 10;
  private seed = Math.random() * 100;
  charging = false;

  constructor(readonly kind: BotKind, private zone: Zone, private ok: (x: number, z: number) => boolean = () => true, private perch?: THREE.Vector3) {
    this.parts = BUILD[kind](this.body);
    this.root.add(this.body);
    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).receiveShadow = true; });
    const a = Math.random() * Math.PI * 2, d = Math.random() * zone.r * 0.8;
    this.pos.set(zone.x + Math.cos(a) * d, zone.z + Math.sin(a) * d);
    this.target.copy(this.pos);
    this.root.userData.bot = kind;
  }

  setCharging(on: boolean) {
    this.charging = on;
    this.root.traverse((o) => { if (o.name === "ring") (o as THREE.Mesh).material = on ? MAT.ringCharging() : MAT.ringActive(); });
  }

  /** Moves the bot's zone, for a bot that's placed in the garden and then moved. */
  setZone(z: Zone) {
    this.zone = z;
    this.pos.set(z.x, z.z);
    this.target.copy(this.pos);
  }

  private pick() {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2, d = Math.sqrt(Math.random()) * this.zone.r;
      const x = this.zone.x + Math.cos(a) * d, z = this.zone.z + Math.sin(a) * d;
      if (this.ok(x, z)) { this.target.set(x, z); return; }
    }
    this.target.set(this.zone.x, this.zone.z);
  }

  update(dt: number, t: number, night: boolean, origin?: THREE.Object3D) {
    const P = this.parts;
    const k = this.kind;
    let moving = false;
    if (this.charging) {
      // Resting on the pad: a slow breath, and the ring glows amber.
      this.body.position.y = Math.sin(t * 1.2 + this.seed) * 0.004;
    } else if (this.perch && Math.sin(t * 0.05 + this.seed) < 0.75) {
      // The owl on its lamp post, turning its head to look round.
      this.pos.set(this.perch.x, this.perch.z);
      if (P.head) P.head.rotation.y = Math.sin(t * 0.4 + this.seed) * 1.1;
    } else if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) this.pick();
    } else {
      const dx = this.target.x - this.pos.x, dz = this.target.y - this.pos.y;
      const d = Math.hypot(dx, dz);
      if (d < 0.08) {
        this.wait = k === "hummingbird" ? 1 + Math.random() * 2 : k === "owl" ? 4 : 2.5 + Math.random() * 5;
      } else {
        const want = Math.atan2(-dz, dx);
        let da = want - this.heading;
        while (da > Math.PI) da -= Math.PI * 2;
        while (da < -Math.PI) da += Math.PI * 2;
        this.heading += da * Math.min(1, dt * 3);
        const turnSlow = Math.max(0.15, 1 - Math.abs(da));
        const step = Math.min(d, SPEED[k] * turnSlow * dt);
        this.pos.x += (dx / d) * step;
        this.pos.y += (dz / d) * step;
        this.phase += step * (k === "heron" || k === "crane" ? 4 : k === "rabbit" ? 5 : 14);
        moving = true;
      }
    }
    const working = !moving && !this.charging && this.wait > 0;
    // Where that is in the world (a placed bot moves inside its own spot).
    let wx = this.pos.x, wz = this.pos.y;
    if (origin) {
      const c = Math.cos(origin.rotation.y), s = Math.sin(origin.rotation.y);
      wx = origin.position.x + this.pos.x * c + this.pos.y * s;
      wz = origin.position.z - this.pos.x * s + this.pos.y * c;
    }
    let y = heightAt(wx, wz);
    if (this.perch && !this.charging && Math.sin(t * 0.05 + this.seed) < 0.75) y = this.perch.y;
    let hover = P.hover;
    if (k === "owl" && !(this.perch && Math.sin(t * 0.05 + this.seed) < 0.75)) hover = 2.4;
    if (hover) y += hover + Math.sin(t * 2.1 + this.seed) * (k === "hummingbird" ? 0.06 : 0.03);
    if (k === "rabbit" && moving) y += Math.abs(Math.sin(this.phase)) * 0.12;
    this.root.position.set(this.pos.x, y - (origin ? origin.position.y : 0), this.pos.y);
    this.root.rotation.y = this.heading;
    if (k === "beetle" || k === "hummingbird") this.body.rotation.z = moving ? -0.15 : 0;

    // Legs swing as they walk; wings flutter; heads bob and dip to work.
    P.legs.forEach((l, i) => {
      const side = i % 2 ? 1 : -1;
      const ph = this.phase + (i === 1 || i === 2 ? Math.PI : 0);
      if (k === "firefly") l.position.y = moving ? Math.abs(Math.sin(this.phase * 2 + i * 1.6)) * 0.01 : 0;
      else if (k === "rabbit") l.rotation.z = moving ? Math.sin(this.phase) * 0.5 * side : 0;
      else l.rotation.z = moving ? Math.sin(ph) * (k === "heron" || k === "crane" ? 0.35 : 0.5) : l.rotation.z * 0.9;
    });
    P.wings.forEach((w, i) => {
      const s = i ? 1 : -1;
      if (k === "hummingbird") w.rotation.x = Math.sin(t * 60 + i * Math.PI) * 0.9 * s;
      else if (k === "owl") w.rotation.x = hover > 1 ? Math.sin(t * 9) * 0.6 * s : 0;
      else if (k === "crane") w.rotation.z = working ? Math.sin(t * 2 + i) * 0.4 : 0;
      else w.rotation.x = Math.sin(t * 1.5 + i) * 0.04 * s;
    });
    if (P.head && !this.perch) {
      const dip = working ? (k === "heron" ? -0.4 : -0.25) * (0.5 + 0.5 * Math.sin(t * 2 + this.seed)) : 0;
      P.head.rotation.z += (dip - P.head.rotation.z) * Math.min(1, dt * 4);
      P.head.rotation.y = working ? Math.sin(t * 0.8 + this.seed) * 0.3 : 0;
    }
    if (P.tool) P.tool.visible = k !== "tortoise" || working;
    // Blinks now and then; lights brighten at night and the fireflies blink.
    const blink = Math.sin(t * 0.9 + this.seed * 3) > 0.985 ? 0.15 : 1;
    this.body.traverse((o) => { if (o.name === "eye") o.scale.y = blink; });
    for (const m of P.glow) {
      const mm = m as THREE.MeshStandardMaterial;
      mm.emissiveIntensity = k === "firefly" ? (night ? 1.6 : 0.8) * (0.4 + 0.6 * Math.max(0, Math.sin(t * 4 + this.seed))) : k === "owl" ? (night ? 4 : 0.2) : night ? 1.2 : 0.5;
    }
  }
}

/** The garden's own crew: about twelve at work and two charging at the dock. */
export function fleet(ok: (x: number, z: number) => boolean, owlPerch: THREE.Vector3, pads: readonly { x: number; z: number }[]) {
  const plan: [BotKind, Zone][] = [
    ["tortoise", { x: -9.5, z: -9, r: 3 }],
    ["tortoise", { x: 8.5, z: 0.5, r: 3 }],
    ["heron", { x: 12.6, z: 4.5, r: 3.6 }],
    ["beetle", { x: -12.5, z: 9, r: 4 }],
    ["firefly", { x: 9.2, z: -9, r: 2.8 }],
    ["crane", { x: 10.4, z: -12.6, r: 2.4 }],
    ["hummingbird", { x: 14, z: 9, r: 5 }],
    ["hummingbird", { x: -14, z: 6, r: 5 }],
    ["rabbit", { x: -6, z: 8.5, r: 4.5 }],
    ["hedgehog", { x: 0, z: 9, r: 1 }],
  ];
  const bots = plan.map(([k, z]) => new Bot(k, z, k === "hedgehog" ? (x) => Math.abs(x) < 0.9 : ok));
  // The hedgehog keeps to the main walk.
  bots[bots.length - 1].setZone({ x: 0, z: 6, r: 9 });
  bots.push(new Bot("owl", { x: owlPerch.x, z: owlPerch.z, r: 6 }, ok, owlPerch));
  for (const [i, k] of (["tortoise", "hedgehog"] as BotKind[]).entries()) {
    const p = pads[i * 2];
    const b = new Bot(k, { x: p.x, z: p.z, r: 0 });
    b.setCharging(true);
    bots.push(b);
  }
  return bots;
}
