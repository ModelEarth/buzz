import * as THREE from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

// The garden's shared kit: a seeded random, painted textures, the materials every part of the estate shares (the bots'
// ceramic, wood and brass finish, the Art Nouveau verdigris iron, polished chrome and copper), and a batcher that merges
// the fixed set into a few meshes, one per material, so the estate draws in a handful of calls.

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

// Value noise, for terrain, zones and drifts of flowers.
function hash2(x: number, z: number) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
export function noise(x: number, z: number) {
  const xi = Math.floor(x), zi = Math.floor(z);
  const xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, z: number, octaves = 4) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * noise(x * f, z * f);
    f *= 2.03;
    amp *= 0.5;
  }
  return sum;
}

/** A texture painted on a canvas. */
export function canvasTex(w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  paint(cv.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(cv);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

const speckle = (c: CanvasRenderingContext2D, w: number, h: number, n: number, colors: string[], r0: number, r1: number, seed = 1) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    c.fillStyle = colors[Math.floor(r() * colors.length)];
    c.globalAlpha = 0.25 + r() * 0.5;
    const s = r0 + r() * (r1 - r0);
    c.beginPath();
    c.ellipse(r() * w, r() * h, s, s * (0.5 + r() * 0.6), r() * 3, 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
};

const memo = <T,>(make: () => T) => {
  let v: T | undefined;
  return () => (v ??= make());
};

export const TEX = {
  /** Warm oak with a fine grain, for the bots' panels, benches, decks and the porch floor. */
  wood: memo(() => canvasTex(512, 512, (c, w, h) => {
    c.fillStyle = "#b9824f";
    c.fillRect(0, 0, w, h);
    const r = rng(11);
    for (let i = 0; i < 140; i++) {
      const y = r() * h;
      c.strokeStyle = r() < 0.5 ? "rgba(120,72,38,.35)" : "rgba(222,170,112,.28)";
      c.lineWidth = 0.6 + r() * 2.2;
      c.beginPath();
      c.moveTo(0, y);
      for (let x = 0; x <= w; x += 32) c.lineTo(x, y + Math.sin(x * 0.02 + i) * (2 + r() * 4));
      c.stroke();
    }
  })),
  /** White clapboard siding with soft shadow lines, for the Victorian house. Repeats every half meter. */
  clapboard: memo(() => canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#f3efe6";
    c.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const y = (i * h) / 4;
      const g = c.createLinearGradient(0, y, 0, y + h / 4);
      g.addColorStop(0, "rgba(120,110,95,.32)");
      g.addColorStop(0.08, "rgba(255,255,255,.12)");
      g.addColorStop(1, "rgba(150,140,120,.07)");
      c.fillStyle = g;
      c.fillRect(0, y, w, h / 4);
    }
    speckle(c, w, h, 260, ["#ddd6c8", "#fffdf6"], 0.5, 1.6, 4);
  })),
  /** Slate fish-scale shingles, the Queen Anne roof. */
  shingle: memo(() => canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#3a414a";
    c.fillRect(0, 0, w, h);
    const rows = 8, cols = 8, sw = w / cols, sh = h / rows;
    const r = rng(5);
    for (let y = -1; y < rows + 1; y++) {
      for (let x = -1; x < cols + 1; x++) {
        const ox = (y % 2) * sw * 0.5;
        const k = 46 + Math.floor(r() * 22);
        c.fillStyle = `rgb(${k},${k + 6},${k + 14})`;
        c.beginPath();
        c.moveTo(x * sw + ox, y * sh);
        c.lineTo(x * sw + ox, y * sh + sh * 0.55);
        c.arc(x * sw + ox + sw / 2, y * sh + sh * 0.55, sw / 2, Math.PI, 0, true);
        c.lineTo(x * sw + ox + sw, y * sh);
        c.closePath();
        c.fill();
        c.strokeStyle = "rgba(15,18,22,.65)";
        c.lineWidth = 1.5;
        c.stroke();
      }
    }
  })),
  /** Pale limestone, for plinths, balusters, the fountain and the house's foundation. */
  stone: memo(() => canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#d8d0bf";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 900, ["#c4baa6", "#e9e2d3", "#b5ab98", "#f3eee3"], 0.6, 3.2, 9);
  })),
  /** Fine noise, multiplied into the ground and the hedges. Not a color: kept linear. */
  detail: memo(() => canvasTex(256, 256, (c, w, h) => {
    c.fillStyle = "#c8c8c8";
    c.fillRect(0, 0, w, h);
    speckle(c, w, h, 2600, ["#ffffff", "#9a9a9a", "#e4e4e4", "#b0b0b0"], 0.4, 2.2, 21);
  }, false)),
  /** A spray of leaves on a clear ground, white so a material's color tints it. Foliage cards and hedges use it. */
  leaf: memo(() => canvasTex(256, 256, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    const r = rng(31);
    for (let i = 0; i < 46; i++) {
      const x = w * (0.12 + r() * 0.76), y = h * (0.12 + r() * 0.76);
      const a = r() * Math.PI * 2, s = 13 + r() * 15;
      const k = 175 + Math.floor(r() * 80);
      c.fillStyle = `rgb(${k},${k},${k})`;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.beginPath();
      c.moveTo(0, -s);
      c.quadraticCurveTo(s * 0.55, -s * 0.2, 0, s);
      c.quadraticCurveTo(-s * 0.55, -s * 0.2, 0, -s);
      c.fill();
      c.strokeStyle = "rgba(90,90,90,.5)";
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(0, -s);
      c.lineTo(0, s);
      c.stroke();
      c.restore();
    }
  })),
  /** Moving water's ripples, as a normal map. */
  ripple: memo(() => {
    const n = 256;
    const t = canvasTex(n, n, (c) => {
      const img = c.createImageData(n, n);
      const hgt = (x: number, y: number) => fbm((x / n) * 8, (y / n) * 8, 4) * 1.6 + Math.sin((x / n) * Math.PI * 12 + fbm(x / 40, y / 40) * 3) * 0.12;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const dx = hgt((x + 1) % n, y) - hgt((x + n - 1) % n, y);
        const dy = hgt(x, (y + 1) % n) - hgt(x, (y + n - 1) % n);
        const nx = -dx * 6, ny = -dy * 6, nz = 1;
        const l = Math.hypot(nx, ny, nz);
        const i = (y * n + x) * 4;
        img.data[i] = (nx / l * 0.5 + 0.5) * 255;
        img.data[i + 1] = (ny / l * 0.5 + 0.5) * 255;
        img.data[i + 2] = (nz / l * 0.5 + 0.5) * 255;
        img.data[i + 3] = 255;
      }
      c.putImageData(img, 0, 0);
    }, false);
    return t;
  }),
  /** A soft round dot, for petals, snow, fireflies, stars and mist. */
  dot: memo(() => canvasTex(64, 64, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.35, "rgba(255,255,255,.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  })),
  /** Art Nouveau stained glass: a lily in amber, green and blue leading. For transoms, the kiosk's sign and lanterns. */
  stained: memo(() => canvasTex(512, 256, (c, w, h) => {
    c.fillStyle = "#e9c07a";
    c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#f6d89a");
    g.addColorStop(1, "#c98a4a");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = "#2f3a33";
    c.lineWidth = 7;
    c.lineCap = "round";
    const whip = (x: number, s: number) => {
      c.beginPath();
      c.moveTo(x, h);
      c.bezierCurveTo(x + 60 * s, h * 0.6, x - 40 * s, h * 0.35, x + 30 * s, h * 0.08);
      c.stroke();
    };
    c.fillStyle = "#6f9a63";
    for (const [x, s] of [[w * 0.2, 1], [w * 0.8, -1]] as const) {
      c.beginPath();
      c.ellipse(x + 10 * s, h * 0.55, 34, 70, s * 0.5, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      whip(x, s);
    }
    c.fillStyle = "#7fb7d6";
    c.beginPath();
    c.arc(w / 2, h * 0.42, 52, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.fillStyle = "#f4efe2";
    for (let i = 0; i < 6; i++) {
      c.save();
      c.translate(w / 2, h * 0.42);
      c.rotate((i / 6) * Math.PI * 2);
      c.beginPath();
      c.ellipse(0, -30, 12, 26, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
    c.lineWidth = 10;
    c.strokeRect(5, 5, w - 10, h - 10);
  })),
};

// ---------- materials ----------

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const phys = (p: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(p);

export const MAT = {
  /** The shared bot finish, part 1: mostly white, softly glossy ceramic. */
  ceramic: memo(() => phys({ color: 0xf3f0e8, roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12 })),
  /** Part 2: warm natural wood panels, joints and trim. */
  wood: memo(() => std({ map: TEX.wood(), color: 0xffffff, roughness: 0.55 })),
  /** Part 3: small brushed brass details. */
  brass: memo(() => std({ color: 0xd3ad62, metalness: 1, roughness: 0.34 })),
  eye: memo(() => phys({ color: 0x0d1116, roughness: 0.08, clearcoat: 1, clearcoatRoughness: 0.03 })),
  glint: memo(() => std({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.6 })),
  /** Soft accent lights on the bots: warm white. */
  accent: memo(() => std({ color: 0xfff4dc, emissive: 0xffe2a8, emissiveIntensity: 1.4 })),
  ringActive: memo(() => std({ color: 0x5dffa0, emissive: 0x3dff8a, emissiveIntensity: 2.6 })),
  ringCharging: memo(() => std({ color: 0xffc261, emissive: 0xffa22e, emissiveIntensity: 2.6 })),
  /** Art Nouveau cast iron, painted in Guimard's green with a little verdigris. */
  iron: memo(() => std({ color: 0x35584a, metalness: 0.55, roughness: 0.42 })),
  /** Mirror-polished steel: the reflective condensers on the air-to-water towers and the water stand. */
  chrome: memo(() => std({ color: 0xf2f4f6, metalness: 1, roughness: 0.04 })),
  copper: memo(() => std({ color: 0xd9895a, metalness: 1, roughness: 0.22 })),
  verdigrisCopper: memo(() => std({ color: 0x6fa595, metalness: 0.35, roughness: 0.5 })),
  glass: memo(() => phys({ color: 0xdfeee9, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, depthWrite: false })),
  waterGlass: memo(() => phys({ color: 0x7fd0ee, roughness: 0.05, transparent: true, opacity: 0.6, clearcoat: 1 })),
  stone: memo(() => std({ map: TEX.stone(), color: 0xffffff, roughness: 0.86 })),
  paint: memo(() => std({ color: 0xf6f3ec, roughness: 0.5 })),
  clapboard: memo(() => std({ map: TEX.clapboard(), color: 0xffffff, roughness: 0.62 })),
  slate: memo(() => std({ map: TEX.shingle(), color: 0xffffff, roughness: 0.7 })),
  brick: memo(() => std({ color: 0x8e4a38, roughness: 0.85 })),
  darkWood: memo(() => std({ map: TEX.wood(), color: 0x6a4630, roughness: 0.6 })),
  stained: memo(() => std({ map: TEX.stained(), color: 0xffffff, emissive: 0xffc27a, emissiveMap: TEX.stained(), emissiveIntensity: 0.15, roughness: 0.25 })),
  bark: memo(() => std({ color: 0x5b4a3c, roughness: 0.95, map: TEX.detail() })),
  birch: memo(() => std({ color: 0xe8e4da, roughness: 0.8, map: TEX.detail() })),
  soil: memo(() => std({ color: 0x4a3828, roughness: 1, map: TEX.detail() })),
  snow: memo(() => std({ color: 0xf6f9ff, roughness: 0.75 })),
};

/** Window glass, shared by every window: dark and reflective by day, glowing warm at night (emissiveIntensity set by season). */
export const windowMat = memo(() => phys({ color: 0x232b33, roughness: 0.06, metalness: 0.2, clearcoat: 1, emissive: 0xffbd6e, emissiveIntensity: 0.05 }));

// ---------- geometry ----------

export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, "YXZ")), new THREE.Vector3(sx, sy, sz));

/** A tube along a smooth curve through points: the whiplash lines of Art Nouveau ironwork, branches, pipes. */
export function curveTube(pts: readonly (readonly [number, number, number])[], radius: number, seg = 32, radial = 6, closed = false) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)), closed, "centripetal");
  return new THREE.TubeGeometry(curve, seg, radius, radial, closed);
}

/** A turned shape (urns, balusters, columns, lanterns) from [radius, height] pairs, bottom to top. */
export function lathe(profile: readonly (readonly [number, number])[], seg = 20) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(Math.max(0.0001, r), y)), seg);
}

/** A hipped roof over a w × d rectangle, rising h, with its ridge along the longer side. */
export function hipRoof(w: number, d: number, h: number) {
  const hw = w / 2, hd = d / 2;
  const long = w >= d;
  const ridge = long ? Math.max(0, hw - hd) : Math.max(0, hd - hw);
  const a = long ? [-ridge, h, 0] : [0, h, -ridge];
  const b = long ? [ridge, h, 0] : [0, h, ridge];
  const c = [[-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd]];
  const tris: number[] = [];
  const push = (...ps: number[][]) => ps.forEach((p) => tris.push(...p));
  if (long) {
    push(c[3], c[2], b, c[3], b, a); // front
    push(c[1], c[0], a, c[1], a, b); // back
    push(c[2], c[1], b); // right
    push(c[0], c[3], a); // left
  } else {
    push(c[2], c[1], b, c[2], b, a);
    push(c[0], c[3], a, c[0], a, b);
    push(c[3], c[2], a);
    push(c[1], c[0], b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(tris, 3));
  g.computeVertexNormals();
  return g;
}

/** A gable: a triangular prism w wide, h tall and d deep, its ridge along z. */
export function gable(w: number, h: number, d: number) {
  const s = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, h)]);
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return g;
}

/** Recomputes a geometry's UVs from its (already placed) positions, by box projection, so textures keep one scale. */
export function worldUV(g: THREE.BufferGeometry, scale: number) {
  const p = g.attributes.position as THREE.BufferAttribute;
  const n = g.attributes.normal as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (ay >= ax && ay >= az) { uv[i * 2] = x * scale; uv[i * 2 + 1] = z * scale; }
    else if (ax >= az) { uv[i * 2] = z * scale; uv[i * 2 + 1] = y * scale; }
    else { uv[i * 2] = x * scale; uv[i * 2 + 1] = y * scale; }
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return g;
}

function prep(geo: THREE.BufferGeometry) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
  g.morphAttributes = {};
  return g;
}

/** Collects placed pieces and merges them into one mesh per material. */
export class Batch {
  private parts = new Map<THREE.Material, THREE.BufferGeometry[]>();
  add(geo: THREE.BufferGeometry, mat: THREE.Material, m?: THREE.Matrix4, uvScale = 0) {
    const g = prep(geo);
    if (m) g.applyMatrix4(m);
    if (uvScale) worldUV(g, uvScale);
    const list = this.parts.get(mat) ?? [];
    list.push(g);
    this.parts.set(mat, list);
    return this;
  }
  build(cast = true, receive = true) {
    const group = new THREE.Group();
    for (const [mat, list] of this.parts) {
      const merged = mergeGeometries(list, false);
      list.forEach((g) => g.dispose());
      if (!merged) continue;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast && !(mat as THREE.Material).transparent;
      mesh.receiveShadow = receive;
      group.add(mesh);
    }
    this.parts.clear();
    return group;
  }
}

export function shadow<T extends THREE.Object3D>(o: T, cast = true, receive = true) {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return o;
}

export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m);
  o.position.set(x, y, z);
  return o;
};
