import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as THREE from "three/webgpu";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { color, hash, instanceIndex, mix, normalWorld, positionLocal, sin, smoothstep, texture, time, uniform, uv, vec3, positionWorld } from "three/tsl";
import { Batch, M, MAT, TEX, fbm, noise, rng } from "./world-kit";
import { BACK_PORCH, BEDS, BORDERS, DRIVE, GARAGE, HOUSE, LAKE_Y, OUTFLOW, PATIO, PORCH, POND, RILL, STREAM, TOWERS, TRAMPOLINE, WALK, groundColors, heightAt, lineDist, roadDist, wildMask } from "./world-land";

// The garden's plants: specimen and woodland trees built from limbs and sprays of leaf cards, spruces, drifts of
// wildflowers in the meadows, the porch borders' roses and lavender, the kitchen garden's vegetables, and the
// forests on the far hills. Their colors follow the season through a few shared materials.

export type TreeType = "oak" | "beech" | "cherry" | "magnolia" | "maple" | "willow" | "birch" | "conifer" | "yew" | "shrub";
export const DECIDUOUS: readonly TreeType[] = ["oak", "beech", "cherry", "magnolia", "maple", "willow", "birch", "shrub"];

/** One leaf material per kind of tree, tinted by season. */
export const FOLIAGE = {} as Record<TreeType, THREE.MeshStandardMaterial>;
for (const t of ["oak", "beech", "cherry", "magnolia", "maple", "willow", "birch", "conifer", "yew", "shrub"] as TreeType[]) {
  FOLIAGE[t] = new THREE.MeshStandardMaterial({ map: TEX.leaf(), alphaTest: 0.5, side: THREE.DoubleSide, color: 0x4f7a32, roughness: 0.82 });
}

/** Leaf colors by season: [color, color2] blended per tree type. */
export const FOLIAGE_SEASON: Record<string, Partial<Record<TreeType, number>>> = {
  spring: { oak: 0x86b04a, beech: 0x6e3b3a, cherry: 0xf6c6d6, magnolia: 0xf8e3ea, maple: 0x92b850, willow: 0xa9c867, birch: 0x9cc25a, conifer: 0x2e4a2c, yew: 0x2c4228, shrub: 0x5b8a3a },
  summer: { oak: 0x4f7a2e, beech: 0x5a2c30, cherry: 0x557f34, magnolia: 0x4f7a34, maple: 0x4a7a2c, willow: 0x7a9e48, birch: 0x6a9a3c, conifer: 0x2a4428, yew: 0x263c24, shrub: 0x456e2c },
  fall: { oak: 0xa5652a, beech: 0xb5622a, cherry: 0xc0452e, magnolia: 0xb58a3c, maple: 0xc23a22, willow: 0xc9a43a, birch: 0xe0b43a, conifer: 0x2c4429, yew: 0x263c24, shrub: 0x8a5a2a },
  winter: { oak: 0x6e5a40, beech: 0x7a5a3a, cherry: 0x6a5a48, magnolia: 0x6a5a48, maple: 0x6a5a48, willow: 0x8a7a4a, birch: 0x7a6a50, conifer: 0x2c4029, yew: 0x263a24, shrub: 0x4a5a34 },
};

/** Snow settles on upward faces of what uses this: hedges and the roofs. */
export function snowable(base: THREE.Texture | null, tint: number, rough = 0.9, uvScale?: number) {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: rough });
  const c = base ? texture(base, uvScale ? positionWorld.xz.mul(uvScale) : uv()).rgb.mul(color(tint)) : color(tint);
  const flat = smoothstep(0.35, 0.8, normalWorld.y);
  m.colorNode = mix(c, vec3(0.94, 0.96, 1), groundColors.snow.mul(flat));
  return m;
}

export const HEDGE = (() => {
  const m = new THREE.MeshStandardNodeMaterial({ roughness: 0.95 });
  const leaf = texture(TEX.detail(), positionWorld.xz.mul(1.3).add(positionWorld.y)).r;
  const c = mix(color(0x1f3519), color(0x3f5e2c), leaf);
  m.colorNode = mix(c, vec3(0.94, 0.96, 1), groundColors.snow.mul(smoothstep(0.35, 0.8, normalWorld.y)));
  return m;
})();

const UP = new THREE.Vector3(0, 1, 0);
function limbGeo(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number) {
  const dir = b.clone().sub(a);
  const len = dir.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 7, 1, true);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}

/** A spray of leaf cards round a point, with normals pointing out from the crown so it shades like a soft volume. */
function sprays(centers: { c: THREE.Vector3; r: number }[], r: () => number, card: number, crown: THREE.Vector3, hang = false) {
  const pos: number[] = [], nor: number[] = [], uvs: number[] = [];
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const quad = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
  for (const { c, r: cr } of centers) {
    const k = Math.round(8 + cr * 7);
    for (let i = 0; i < k; i++) {
      const p = new THREE.Vector3((r() - 0.5) * 2, (r() - 0.5) * 2, (r() - 0.5) * 2).normalize().multiplyScalar(Math.cbrt(r()) * cr * 0.75).add(c);
      if (hang) e.set((r() - 0.5) * 0.3, r() * Math.PI, (r() - 0.5) * 0.3);
      else e.set(r() * Math.PI, r() * Math.PI, r() * Math.PI);
      q.setFromEuler(e);
      const s = card * (0.75 + r() * 0.5);
      const sy = hang ? s * 2.4 : s;
      for (const [qx, qy] of quad) {
        v.set(qx * s, qy * sy - (hang ? sy * 0.4 : 0), 0).applyQuaternion(q).add(p);
        pos.push(v.x, v.y, v.z);
        n.copy(v).sub(crown).normalize().multiplyScalar(0.75).add(new THREE.Vector3(0, 0.45, 0)).normalize();
        nor.push(n.x, n.y, n.z);
        uvs.push(qx + 0.5, qy + 0.5);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  return g;
}

/** A broadleaf tree: a trunk, limbs that fork twice, and sprays of leaves at their ends. Size 1 is about 9 m tall. */
export function broadleaf(type: TreeType, seed: number, size = 1) {
  const r = rng(seed);
  const bark = new Batch();
  const barkMat = type === "birch" ? MAT.birch() : MAT.bark();
  const H = (type === "willow" ? 2.4 : type === "magnolia" || type === "cherry" ? 1.8 : 2.8) * size * (0.9 + r() * 0.25);
  const R = 0.26 * size;
  const top = new THREE.Vector3((r() - 0.5) * 0.4 * size, H, (r() - 0.5) * 0.4 * size);
  bark.add(limbGeo(new THREE.Vector3(0, -0.3, 0), top, R * 1.15, R * 0.72), barkMat);
  // Root flare.
  bark.add(new THREE.ConeGeometry(R * 1.9, R * 2.4, 8, 1, true), barkMat, M(0, R * 0.6, 0));
  const centers: { c: THREE.Vector3; r: number }[] = [];
  const spread = type === "willow" ? 3.2 : type === "birch" ? 1.6 : type === "cherry" || type === "magnolia" ? 2.6 : 3.4;
  const limbs = type === "birch" ? 4 : 5 + Math.floor(r() * 2);
  const crown = new THREE.Vector3(0, H + spread * 0.55 * size, 0);
  for (let i = 0; i < limbs; i++) {
    const a = (i / limbs) * Math.PI * 2 + r() * 0.6;
    const rise = type === "birch" ? 2.6 : type === "willow" ? 0.9 : 1.3 + r() * 0.8;
    const start = top.clone().lerp(new THREE.Vector3(0, H * 0.75, 0), r() * 0.5);
    const end = start.clone().add(new THREE.Vector3(Math.cos(a) * spread * size * (0.7 + r() * 0.4), rise * size * (0.8 + r() * 0.5), Math.sin(a) * spread * size * (0.7 + r() * 0.4)));
    bark.add(limbGeo(start, end, R * 0.55, R * 0.26), barkMat);
    for (let j = 0; j < 3; j++) {
      const b = (r() - 0.5) * 1.6 + a;
      const mid = start.clone().lerp(end, 0.55 + j * 0.2);
      const tip = mid.clone().add(new THREE.Vector3(Math.cos(b) * size * (0.9 + r()), size * (0.4 + r() * 0.9) * (type === "willow" ? 0.4 : 1), Math.sin(b) * size * (0.9 + r())));
      bark.add(limbGeo(mid, tip, R * 0.22, R * 0.07), barkMat);
      centers.push({ c: tip, r: size * (type === "birch" ? 0.9 : 1.25 + r() * 0.5) });
    }
    centers.push({ c: end, r: size * (1.3 + r() * 0.4) });
  }
  // Fill the top of the crown.
  for (let i = 0; i < 4; i++) centers.push({ c: crown.clone().add(new THREE.Vector3((r() - 0.5) * 2.4 * size, (r() - 0.2) * 1.4 * size, (r() - 0.5) * 2.4 * size)), r: size * 1.5 });
  const g = bark.build(true, true);
  const leaves = new THREE.Mesh(sprays(centers, r, (type === "willow" ? 0.75 : 1.05) * size, crown, type === "willow"), FOLIAGE[type]);
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  leaves.name = "leaves";
  g.add(leaves);
  g.userData.type = type;
  return g;
}

/** A conifer: a tall Italian cypress column ("cypress"), a clipped yew cone ("yew"), or a woodland spruce ("spruce"). */
export function conifer(kind: "cypress" | "yew" | "spruce", seed: number, size = 1) {
  const r = rng(seed);
  const g = new THREE.Group();
  if (kind === "yew") {
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.9 * size, 2.6 * size, 18, 6), HEDGE);
    m.position.y = 1.3 * size;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.28 * size, 12, 8), HEDGE);
    ball.position.y = 2.75 * size;
    g.add(m, ball);
    m.castShadow = ball.castShadow = true;
    m.receiveShadow = true;
    return g;
  }
  const H = (kind === "cypress" ? 8.5 : 10) * size * (0.85 + r() * 0.3);
  const bark = new Batch();
  bark.add(new THREE.CylinderGeometry(0.08 * size, 0.24 * size, H * 0.92, 7, 1, true), MAT.bark(), M(0, H * 0.46, 0));
  const centers: { c: THREE.Vector3; r: number }[] = [];
  const n = kind === "cypress" ? 14 : 18;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const y = H * (0.12 + t * 0.86);
    const rad = kind === "cypress" ? size * 0.95 * Math.sin(Math.PI * (0.25 + t * 0.7)) : size * 2.4 * (1 - t * 0.92);
    const ring = kind === "cypress" ? 1 : 3;
    for (let k = 0; k < ring; k++) {
      const a = (k / ring) * Math.PI * 2 + i;
      centers.push({ c: new THREE.Vector3(Math.cos(a) * rad * 0.45, y, Math.sin(a) * rad * 0.45), r: Math.max(0.35 * size, rad * (kind === "cypress" ? 0.95 : 0.7)) });
    }
  }
  const b = bark.build();
  g.add(b);
  const leaves = new THREE.Mesh(sprays(centers, r, 0.8 * size, new THREE.Vector3(0, H * 0.5, 0)), FOLIAGE.conifer);
  leaves.castShadow = leaves.receiveShadow = true;
  g.add(leaves);
  g.userData.type = "conifer";
  return g;
}

/** Instances gathered by geometry and material, each with its own color, then built into instanced meshes. */
function collector() {
  const lists = new Map<THREE.BufferGeometry, Map<THREE.Material, { m: THREE.Matrix4[]; c: THREE.Color[] }>>();
  const e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    add(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, col = 0xffffff, rx = 0, ry = 0, rz = 0) {
      let byMat = lists.get(geo);
      if (!byMat) lists.set(geo, (byMat = new Map()));
      let l = byMat.get(mat);
      if (!l) byMat.set(mat, (l = { m: [], c: [] }));
      l.m.push(new THREE.Matrix4().compose(p.set(x, y, z), q.setFromEuler(e.set(rx, ry, rz, "YXZ")), s.set(sx, sy, sz)));
      l.c.push(new THREE.Color(col));
    },
    build(name: string, shadows: boolean) {
      const g = new THREE.Group();
      g.name = name;
      for (const [geo, byMat] of lists) for (const [mat, l] of byMat) {
        const im = new THREE.InstancedMesh(geo, mat, l.m.length);
        l.m.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, l.c[i]); });
        im.castShadow = shadows;
        im.receiveShadow = true;
        g.add(im);
      }
      return g;
    },
  };
}

/** What grows in each of the kitchen garden's 24 beds, row by row from the house, west to east. */
export const CROPS = [
  "tomato", "lettuce", "sunflower", "carrot", "pepper", "cabbage",
  "beans", "strawberry", "marigold", "kale", "corn", "chard",
  "pumpkin", "onion", "lavender", "eggplant", "zinnia", "herbs",
  "squash", "lettuce", "tomato", "sunflower", "strawberry", "potato",
] as const;

/** The flower borders along the porch (roses, lavender, coneflowers), and the kitchen garden: each of its beds a crop of
 *  its own, from low lettuces, carrots and strawberries to beans on poles, corn and sunflowers. Leaves and stalks are
 *  `shrubs`; flowers and fruit are `blooms`, shown in spring and summer. */
export function bedPlanting() {
  const r = rng(77);
  const leafy = collector(), bright = collector();
  const LEAF = sprays([{ c: new THREE.Vector3(0, 0.45, 0), r: 0.55 }], rng(3), 0.42, new THREE.Vector3(0, 0.2, 0));
  const SPH = new THREE.IcosahedronGeometry(1, 1);
  const CYL = new THREE.CylinderGeometry(1, 1, 1, 6).translate(0, 0.5, 0);
  const CONE = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0);
  const VEG = new THREE.MeshStandardMaterial({ roughness: 0.7 }), FRUIT = new THREE.MeshStandardMaterial({ roughness: 0.35 }), SH = FOLIAGE.shrub;
  const j = (v = 0.06) => (r() - 0.5) * v;
  // The borders: leafy clumps with blooms.
  const flowers = [0xc8243a, 0xe86a8a, 0xf5ead8, 0x9a6fc4, 0xb38ad8, 0xe0703a];
  let n = 0;
  for (const [x0, x1, z0, z1] of BORDERS) for (let x = x0 + 0.45; x < x1 - 0.2; x += 0.8) for (let z = z0 + 0.4; z < z1 - 0.2; z += 0.8) {
    const px = x + j(0.2), pz = z + j(0.2), py = heightAt(px, pz) - 0.05, s = 0.75 + r() * 0.4, col = flowers[(n++ >> 2) % flowers.length];
    leafy.add(LEAF, SH, px, py, pz, s, s, s, 0xffffff, 0, r() * 6);
    for (let k = 0; k < 7; k++) { const a = r() * 6.28, d = r() * 0.42 * s; bright.add(SPH, FRUIT, px + Math.cos(a) * d, py + (0.35 + r() * 0.45) * s, pz + Math.sin(a) * d, 0.075, 0.075, 0.075, new THREE.Color(col).offsetHSL(0, 0, j(0.08)).getHex()); }
  }
  // The beds.
  BEDS.forEach(([x0, x1, z0, z1], bi) => {
    const y = heightAt((x0 + x1) / 2, (z0 + z1) / 2) + 0.33;
    const grid = (nx: number, nz: number, f: (x: number, z: number, i: number) => void) => {
      let i = 0;
      for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) f(x0 + 0.1 + ((a + 0.5) * (x1 - x0 - 0.2)) / nx + j(), z0 + 0.1 + ((b + 0.5) * (z1 - z0 - 0.2)) / nz + j(), i++);
    };
    const bush = (x: number, z: number, s: number) => leafy.add(LEAF, SH, x, y - 0.05, z, s, s, s, 0xffffff, 0, r() * 6);
    const fruit = (x: number, z: number, s: number, n: number, sx: number, sy: number, cols: number[], lo = 0.2, hi = 0.6) => {
      for (let k = 0; k < n; k++) { const a = r() * 6.28, d = (0.12 + r() * 0.25) * s; bright.add(SPH, FRUIT, x + Math.cos(a) * d, y + (lo + r() * (hi - lo)) * s, z + Math.sin(a) * d, sx, sy, sx, cols[k % cols.length]); }
    };
    const stalk = (x: number, z: number, h: number, rad: number, col: number, tx = 0, tz = 0) => leafy.add(CYL, VEG, x, y, z, rad, h, rad, col, tx, 0, tz);
    switch (CROPS[bi]) {
      case "tomato": grid(2, 3, (x, z) => { stalk(x, z, 1.15, 0.015, 0x7a5a3a); bush(x, z, 0.7 + r() * 0.15); fruit(x, z, 1, 6, 0.05, 0.045, [0xd8321e, 0xe0482a, 0xe89a2a], 0.25, 0.8); }); break;
      case "lettuce": grid(3, 5, (x, z, i) => { leafy.add(SPH, VEG, x, y + 0.05, z, 0.15, 0.1, 0.15, i % 3 === 1 ? 0x8a3a44 : 0x8cc85a, 0, r() * 6); leafy.add(SPH, VEG, x, y + 0.02, z, 0.19, 0.05, 0.19, i % 3 === 1 ? 0x6a8a3a : 0x6fae48); }); break;
      case "cabbage": grid(2, 3, (x, z) => { leafy.add(SPH, VEG, x, y + 0.03, z, 0.27, 0.07, 0.27, 0x6f9a6a); leafy.add(SPH, VEG, x, y + 0.14, z, 0.18, 0.16, 0.18, 0x9cc0a2); }); break;
      case "kale": grid(2, 4, (x, z) => { stalk(x, z, 0.25, 0.02, 0x5a7a4a); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.28 + r(); leafy.add(SPH, VEG, x + Math.cos(a) * 0.09, y + 0.3, z + Math.sin(a) * 0.09, 0.07, 0.17, 0.04, 0x3e6a4a, 0.6 * Math.sin(a), a, 0.6 * Math.cos(a)); } }); break;
      case "corn": grid(2, 4, (x, z) => { stalk(x, z, 1.75, 0.025, 0x6f9a3a); for (let k = 0; k < 4; k++) leafy.add(CONE, VEG, x, y + 0.4 + k * 0.3, z, 0.05, 0.75, 0.015, 0x5f8f34, 0, k * 1.7 + r(), 1.0); bright.add(SPH, FRUIT, x + 0.05, y + 1.0, z, 0.04, 0.12, 0.04, 0xf2d36b, 0, 0, -0.3); bright.add(CONE, VEG, x, y + 1.75, z, 0.04, 0.22, 0.04, 0xd9b86a); }); break;
      case "sunflower": grid(2, 3, (x, z) => { const h = 1.6 + r() * 0.5; stalk(x, z, h, 0.025, 0x5f8f34); bush(x, z, 0.45); bright.add(CYL, FRUIT, x, y + h, z + 0.04, 0.2, 0.04, 0.2, 0xf2c230, 1.2); bright.add(CYL, FRUIT, x, y + h + 0.005, z + 0.06, 0.09, 0.05, 0.09, 0x5a3a1e, 1.2); }); break;
      case "carrot": grid(4, 6, (x, z) => { for (let k = 0; k < 3; k++) leafy.add(CONE, VEG, x + j(0.05), y, z + j(0.05), 0.035, 0.28 + r() * 0.08, 0.035, 0x5f9a3a, j(0.5), 0, j(0.5)); bright.add(CONE, FRUIT, x, y - 0.03, z, 0.03, 0.06, 0.03, 0xe8701a); }); break;
      case "onion": grid(4, 6, (x, z) => { bright.add(SPH, FRUIT, x, y + 0.03, z, 0.05, 0.04, 0.05, 0xd8b88a); for (let k = 0; k < 3; k++) leafy.add(CYL, VEG, x, y, z, 0.01, 0.36 + r() * 0.1, 0.01, 0x6f9a8a, j(0.5), 0, j(0.5)); }); break;
      case "pumpkin": case "squash": {
        const sq = CROPS[bi] === "squash";
        grid(1, 2, (x, z) => { bush(x, z, 0.95); for (let k = 0; k < 3; k++) leafy.add(CYL, VEG, x + j(0.6), y + 0.15, z + j(0.8), 0.2, 0.015, 0.2, 0x4f7a2e, j(0.4), 0, j(0.4)); fruit(x, z, 1.4, sq ? 4 : 2, sq ? 0.06 : 0.17, sq ? 0.14 : 0.13, sq ? [0xf2c230, 0x5a7a2e] : [0xe0702a], 0.05, 0.12); });
        break;
      }
      case "beans": grid(1, 2, (x, z) => { for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + 0.4; leafy.add(CYL, VEG, x + Math.cos(a) * 0.32, y, z + Math.sin(a) * 0.32, 0.015, 1.85, 0.015, 0x8a6a42, -Math.sin(a) * 0.17, 0, Math.cos(a) * 0.17); } leafy.add(LEAF, SH, x, y + 0.1, z, 0.5, 1.6, 0.5); fruit(x, z, 1, 10, 0.015, 0.08, [0x4f8a2a, 0xf5ead8, 0xd8342a], 0.4, 1.6); }); break;
      case "strawberry": grid(3, 5, (x, z) => { leafy.add(SPH, VEG, x, y + 0.04, z, 0.14, 0.07, 0.14, 0x4f8a3a); fruit(x, z, 0.6, 3, 0.028, 0.035, [0xd8242a, 0xf5ead8], 0.02, 0.1); }); break;
      case "lavender": grid(3, 4, (x, z) => { leafy.add(SPH, VEG, x, y + 0.08, z, 0.18, 0.12, 0.18, 0x8aa48a); for (let k = 0; k < 6; k++) bright.add(CONE, FRUIT, x + j(0.2), y + 0.12, z + j(0.2), 0.022, 0.34, 0.022, 0x8a62c4, j(0.6), 0, j(0.6)); }); break;
      case "pepper": grid(2, 3, (x, z) => { bush(x, z, 0.55); fruit(x, z, 0.8, 4, 0.045, 0.075, [0xd8321e, 0xf2c230, 0x3f8a2a, 0xe8901a], 0.25, 0.6); }); break;
      case "eggplant": grid(2, 3, (x, z) => { bush(x, z, 0.62); fruit(x, z, 0.8, 3, 0.05, 0.09, [0x4a2a5a], 0.15, 0.45); }); break;
      case "chard": grid(3, 4, (x, z) => { for (let k = 0; k < 4; k++) { const a = (k / 4) * 6.28 + r(); const tx = -Math.sin(a) * 0.3, tz = Math.cos(a) * 0.3; leafy.add(CYL, VEG, x, y, z, 0.012, 0.3, 0.012, [0xc8322c, 0xf2c230, 0xe07ab4, 0xf08a3c][k], tx, 0, tz); leafy.add(SPH, VEG, x + Math.cos(a) * 0.1, y + 0.36, z + Math.sin(a) * 0.1, 0.07, 0.14, 0.03, 0x3f6a34, tx, a, tz); } }); break;
      case "marigold": grid(3, 5, (x, z) => { leafy.add(SPH, VEG, x, y + 0.08, z, 0.13, 0.1, 0.13, 0x4f8a3a); fruit(x, z, 0.5, 4, 0.05, 0.04, [0xe8901a, 0xf2c230, 0xd8642a], 0.3, 0.4); }); break;
      case "zinnia": grid(3, 4, (x, z) => { stalk(x, z, 0.55, 0.01, 0x4f7a2e); leafy.add(SPH, VEG, x, y + 0.12, z, 0.12, 0.1, 0.12, 0x4f8a3a); bright.add(CYL, FRUIT, x, y + 0.55, z, 0.07, 0.03, 0.07, [0xe0287a, 0xf08a3c, 0xd8242a, 0xf5c6d6][Math.floor(r() * 4)]); }); break;
      case "herbs": grid(3, 4, (x, z, i) => { const c = [0x5aa83a, 0x7a9a6a, 0x3f7a3a, 0x9ab07a][i % 4]; leafy.add(SPH, VEG, x, y + 0.08, z, 0.13, 0.12 + r() * 0.06, 0.13, c, 0, r() * 6); if (i % 4 === 3) fruit(x, z, 0.5, 3, 0.03, 0.03, [0xb38ad8], 0.3, 0.45); }); break;
      case "potato": grid(2, 3, (x, z) => { leafy.add(SPH, VEG, x, y, z, 0.2, 0.08, 0.2, 0x6a4a2e); bush(x, z, 0.5); fruit(x, z, 0.7, 4, 0.03, 0.03, [0xf5ead8, 0xb38ad8], 0.5, 0.7); }); break;
    }
  });
  return { shrubs: leafy.build("bed-plants", true), blooms: bright.build("blooms", false) };
}

/** A blade of grass, 1 high, tapering to a point; its normals face up so it shades like the ground. */
function bladeGeo() {
  const pos: number[] = [], uvs: number[] = [], nor: number[] = [];
  const seg = 4;
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, w = 0.05 * (1 - t * 0.92);
    pos.push(-w, t, 0, w, t, 0);
    uvs.push(0, t, 1, t);
    nor.push(0, 1, 0, 0, 1, 0);
  }
  const idx: number[] = [];
  for (let i = 0; i < seg; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}

export const grassColors = { base: uniform(new THREE.Color(0x3f5a22)), tip: uniform(new THREE.Color(0x9bb25a)) };

const sway = (amp: number) => {
  const phase = hash(instanceIndex).mul(6.283);
  const k = uv().y.mul(uv().y);
  return vec3(sin(time.mul(1.6).add(phase).add(positionWorld.x.mul(0.15))).mul(amp).mul(k), 0, sin(time.mul(1.2).add(phase.mul(1.7))).mul(amp * 0.6).mul(k));
};

/** Wildflowers in drifts across the meadows past the lawn (no long grass: the ground's own color is the meadow). */
export function meadow() {
  const r = rng(101);
  const spots: [number, number][] = [];
  const want = 9000;
  for (let i = 0; i < want * 8 && spots.length < want; i++) {
    const x = (r() - 0.5) * 120, z = (r() - 0.5) * 110 + 6;
    const w = wildMask(x, z);
    if (w < 0.35 || r() > w) continue;
    if (noise(x * 0.16 + 4, z * 0.16) < 0.4) continue; // in drifts, with meadow between them
    if (Math.min(lineDist(x, z, STREAM), lineDist(x, z, OUTFLOW)) < 0.6 || lineDist(x, z, RILL) < 0.35 || Math.hypot(x - POND.x, z - POND.z) < POND.r + 0.3) continue;
    if (lineDist(x, z, DRIVE) < 2.4 || roadDist(x, z) < 5 || heightAt(x, z) < LAKE_Y + 0.3) continue;
    spots.push([x, z]);
  }
  // Poppies, cornflowers, oxeye daisies, buttercups, lavender, coneflower pinks and goldenrod.
  const palette = [0xd8342a, 0x3f62d8, 0xf6f2e4, 0xf2c230, 0x9c7ad6, 0xe07ab4, 0xe0a428];
  const head = new THREE.IcosahedronGeometry(0.07, 1);
  head.scale(1, 0.55, 1);
  const fm = new THREE.MeshStandardNodeMaterial({ roughness: 0.6 });
  fm.positionNode = positionLocal.add(vec3(sin(time.mul(1.6).add(hash(instanceIndex).mul(6.283))).mul(0.04), 0, 0));
  const flowers = new THREE.InstancedMesh(head, fm, spots.length);
  const sm = new THREE.MeshStandardNodeMaterial({ roughness: 0.9 });
  sm.colorNode = color(0x4f6f2a);
  sm.positionNode = positionLocal.add(sway(0.04));
  const stemGeo = new THREE.CylinderGeometry(0.006, 0.009, 1, 3, 2, true);
  stemGeo.translate(0, 0.5, 0);
  const stems = new THREE.InstancedMesh(stemGeo, sm, spots.length);
  // Low leaves at each clump's foot, so a drift reads as plants and not floating dots.
  const leafGeo = sprays([{ c: new THREE.Vector3(0, 0.1, 0), r: 0.14 }], rng(8), 0.14, new THREE.Vector3(0, 0, 0));
  const leaves = new THREE.InstancedMesh(leafGeo, FOLIAGE.shrub, spots.length);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  spots.forEach(([x, z], i) => {
    const drift = Math.floor(fbm(x * 0.12, z * 0.12, 2) * palette.length * 1.6) % palette.length;
    const pick = r() < 0.75 ? drift : Math.floor(r() * palette.length);
    const h = 0.22 + r() * 0.4;
    const y = heightAt(x, z);
    m.compose(new THREE.Vector3(x, y + h, z), q.setFromEuler(e.set(0, r() * 6, 0)), new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + r() * 0.6));
    flowers.setMatrixAt(i, m);
    flowers.setColorAt(i, c.setHex(palette[pick]).offsetHSL(0, 0, (r() - 0.5) * 0.06));
    m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, h, 1));
    stems.setMatrixAt(i, m);
    m.compose(new THREE.Vector3(x, y - 0.02, z), q, new THREE.Vector3(1, 1, 1).multiplyScalar(0.8 + r() * 0.8));
    leaves.setMatrixAt(i, m);
  });
  flowers.frustumCulled = stems.frustumCulled = leaves.frustumCulled = false;
  leaves.receiveShadow = true;
  const wild = new THREE.Group();
  wild.add(flowers, stems);
  wild.name = "wildflowers";
  return { leaves, wild };
}

/** The forests on the hills, as instances: broadleaf crowns (tinted by season) and conifers. */
export const farLeaf = new THREE.MeshStandardMaterial({ color: 0x4f7a32, roughness: 1 });
export function farForest() {
  const r = rng(202);
  const broad: THREE.Matrix4[] = [], con: THREE.Matrix4[] = [];
  for (let i = 0; i < 26000 && broad.length + con.length < 7000; i++) {
    const a = r() * Math.PI * 2, d = 52 + Math.pow(r(), 1.6) * 740;
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    const f = fbm(x * 0.018 + 3, z * 0.018 - 7, 4);
    if (f < 0.5 + r() * 0.08) continue;
    // Keep the near view south over the bank open, so the vista reads from the terrace.
    if (d < 90 && z / d > 0.35) continue;
    const y = heightAt(x, z);
    if (y < LAKE_Y + 0.6) continue;
    const s = (d < 90 ? 5 : 6) + r() * (d < 90 ? 5 : 8);
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), new THREE.Vector3(s * (0.8 + r() * 0.4), s, s * (0.8 + r() * 0.4)));
    (r() < 0.45 ? con : broad).push(m);
  }
  // A clumped, lumpy crown: three displaced lobes read as a tree, not a ball.
  const lobes: THREE.BufferGeometry[] = [];
  for (const [lx, ly, lz, lr] of [[0, 0.66, 0, 0.36], [0.2, 0.52, 0.08, 0.26], [-0.16, 0.56, -0.12, 0.27], [0.04, 0.86, 0.06, 0.22]] as const) {
    const lobe = new THREE.IcosahedronGeometry(lr, 2);
    const pos = lobe.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i), vy = pos.getY(i), vz = pos.getZ(i);
      const k = 1 + (fbm(vx * 9 + lx * 5, vz * 9 + vy * 7, 2) - 0.5) * 0.5;
      pos.setXYZ(i, vx * k + lx, vy * k * 0.85 + ly, vz * k + lz);
    }
    lobes.push(lobe.toNonIndexed());
  }
  const bGeo = mergeGeometries(lobes)!;
  bGeo.computeVertexNormals();
  const trunk = new THREE.CylinderGeometry(0.04, 0.06, 0.3, 5);
  trunk.translate(0, 0.15, 0);
  const cGeo = new THREE.ConeGeometry(0.28, 1.05, 7);
  cGeo.translate(0, 0.62, 0);
  const conMat = new THREE.MeshStandardMaterial({ color: 0x2a4026, roughness: 1 });
  const mk = (geo: THREE.BufferGeometry, mat: THREE.Material, list: THREE.Matrix4[]) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    const c = new THREE.Color();
    list.forEach((m, i) => { im.setMatrixAt(i, m); im.setColorAt(i, c.setScalar(0.75 + r() * 0.4)); });
    im.receiveShadow = true;
    im.castShadow = false;
    return im;
  };
  const g = new THREE.Group();
  g.add(mk(bGeo, farLeaf, broad), mk(cGeo, conMat, con), mk(trunk, MAT.bark(), broad));
  return g;
}

/** Where the woodland and specimen trees stand. Kept off the walks, the house and the view south. */
export function treePlan() {
  const list: { type: TreeType | "cypress" | "spruce" | "yew"; x: number; z: number; size: number; seed: number }[] = [
    { type: "oak", x: -12.2, z: -1.6, size: 1.2, seed: 1 }, // the big oak shading the patio's side of the lawn
    { type: "maple", x: -24, z: 15, size: 1.05, seed: 2 },
    { type: "cherry", x: -11.6, z: 6.8, size: 0.8, seed: 3 },
    { type: "cherry", x: 10.2, z: -22, size: 0.75, seed: 4 }, // a fruit tree behind the house, toward the garage
    { type: "magnolia", x: -10.4, z: -17.6, size: 0.9, seed: 5 },
    { type: "willow", x: -19.6, z: 9.6, size: 1.05, seed: 6 }, // over the pond
    { type: "birch", x: -21.4, z: -3.4, size: 0.95, seed: 7 },
    { type: "birch", x: -22.6, z: -0.2, size: 0.85, seed: 8 },
    { type: "beech", x: 24.6, z: -6.4, size: 1.1, seed: 9 },
    { type: "spruce", x: 22.4, z: -16.2, size: 1, seed: 10 },
  ];
  const clear = (x: number, z: number) =>
    Math.abs(x - HOUSE.x) > HOUSE.w / 2 + 3 || z < HOUSE.z - HOUSE.d / 2 - BACK_PORCH.d - 2.5 || z > HOUSE.front + PORCH + 2
      ? !(Math.abs(x - GARAGE.x) < GARAGE.w / 2 + 2.5 && Math.abs(z - GARAGE.z) < GARAGE.d / 2 + 4) && lineDist(x, z, DRIVE) > 4 && lineDist(x, z, WALK) > 2.5 && roadDist(x, z) > 6 && Math.hypot(x - PATIO.x, z - PATIO.z) > 4.5 && Math.min(lineDist(x, z, STREAM), lineDist(x, z, OUTFLOW)) > 1.6 && TOWERS.every((t) => Math.hypot(x - t.x, z - t.z) > 3.5) && Math.hypot(x - TRAMPOLINE.x, z - TRAMPOLINE.z) > TRAMPOLINE.r + 3
      : false;
  // The woods behind the house and up the hill, and stands along the sides, thinning toward the view south.
  const r = rng(303);
  for (let i = 0; i < 260 && list.length < 70; i++) {
    const x = (r() - 0.5) * 90, z = -18 - r() * 40 + (Math.abs(x) > 26 ? r() * 50 : 0);
    if (!clear(x, z) || list.some((t) => Math.hypot(t.x - x, t.z - z) < 4.4)) continue;
    const type = r() < 0.35 ? "spruce" : (["oak", "beech", "maple", "birch", "oak"] as const)[Math.floor(r() * 5)];
    list.push({ type, x, z, size: 0.9 + r() * 0.45, seed: 400 + i });
  }
  // A few down the slope, framing the valley, and along the road.
  for (const [x, z, t] of [[-26, 22, "oak"], [-32, 30, "spruce"], [30, 30, "maple"], [-22, 38, "birch"], [52, 8, "oak"], [52, 40, "maple"], [40, 62, "oak"], [56, 82, "spruce"]] as const) if (clear(x, z)) list.push({ type: t, x, z, size: 1.1, seed: Math.round(x * 7 + z) });
  return list;
}
