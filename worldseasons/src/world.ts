import * as THREE from "three";
import type { WorldKind } from "./catalog";
import { nightWorld, type SeasonTheme } from "./seasons";
import type { WorldObject } from "./store";
import { TABLE } from "./tools";

// The 3D garden in #fullscreen: a floating island with a cottage and a patio, whose sky, light, trees, ground and
// weather follow the season. Things the person, the crew or a Buzz agent add pop in where they're put.

const ISLAND = 21;

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function heightAt(x: number, z: number) {
  const d = Math.hypot(x, z);
  const hills = 0.7 * Math.sin(x * 0.18) * Math.cos(z * 0.15) + 0.4 * Math.sin(x * 0.37 + 1.3) * Math.sin(z * 0.29 + 0.4) + 0.18 * Math.cos((x + z) * 0.5);
  let h = 0.25 + hills * (0.15 + 0.85 * smooth(7, 15, d));
  if (d > ISLAND - 3) h -= ((d - (ISLAND - 3)) / 3.2) ** 2 * 1.8;
  return h;
}

type Seasonal = {
  foliage: { mat: THREE.MeshStandardMaterial; i: number }[];
  deciduous: THREE.Object3D[];
  bare: THREE.Object3D[];
  snow: THREE.Object3D[];
  blooms: THREE.Object3D[];
  only: { obj: THREE.Object3D; seasons: string[] }[];
  windows: THREE.MeshStandardMaterial[];
  roofs: THREE.MeshStandardMaterial[];
};

const mat = (color: number, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });

function shadow<T extends THREE.Object3D>(o: T, cast = true, receive = true) {
  o.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return o;
}

/** A texture painted on a canvas, for signs and printed surfaces. */
function textTexture(w: number, h: number, paint: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  paint(cv.getContext("2d")!, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class WorldScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.1, 500);
  private clock = new THREE.Clock();
  private raf = 0;
  private resize: ResizeObserver;
  private sky: THREE.ShaderMaterial;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private ground: THREE.Mesh;
  private water: THREE.Mesh;
  private ghost: THREE.Mesh;
  private seasonal: Seasonal = { foliage: [], deciduous: [], bare: [], snow: [], blooms: [], only: [], windows: [], roofs: [] };
  private objects = new Map<string, { group: THREE.Group; born: number; dying?: number; seasonal: Seasonal; o: WorldObject; rot: number }>();
  private particles: THREE.Points | null = null;
  private particleVel: Float32Array | null = null;
  private smoke: THREE.Points;
  private theme: SeasonTheme | null = null;
  /** Dark mode: the season by moonlight, with stars and lit windows. */
  private night = false;
  private stars: THREE.Points;
  private starMat: THREE.PointsMaterial;
  private target = { skyTop: new THREE.Color(), skyBottom: new THREE.Color(), fog: new THREE.Color(), ground: new THREE.Color(), groundHigh: new THREE.Color(), water: new THREE.Color(), sun: new THREE.Color(), hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), sunIntensity: 2 };
  private groundLo = new THREE.Color();
  private groundHi = new THREE.Color();
  private blend = 1;
  private orbit = { theta: 0.75, phi: 1.08, radius: 40, tx: 0, tz: 0, ty: 1 };
  private goal = { theta: 0.75, phi: 1.08, radius: 40, tx: 0, tz: 0 };
  private focusUntil = 0;
  private lastInput = 0;
  private drag: { x: number; y: number; moved: number; id: number } | null = null;
  private pointer = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private sparkles: { mesh: THREE.Mesh; born: number }[] = [];
  placing: WorldKind | null = null;
  tour = true;
  // Moving things already in the garden: a double-click (or double-tap) picks one, dragging it moves it, and the toolbar turns it.
  private selected: string | null = null;
  private moving: { id: string; dx: number; dz: number; pid: number } | null = null;
  private tap = { at: 0, key: "" };
  private selRing: THREE.Mesh;
  /** Told when something is picked to move (or let go), so the page can show its toolbar. */
  onSelect: (sel: { id: string; kind: WorldKind } | null) => void = () => {};
  /** Told when a placed thing is tapped once (after waiting out a double tap), or when open ground is tapped (null). */
  onInfo: (sel: { id: string; kind: WorldKind } | null) => void = () => {};
  private infoTimer = 0;
  /** Told where a moved or turned thing now stands, to keep. */
  onMove: (id: string, patch: { x?: number; z?: number; r?: number }) => void = () => {};

  constructor(private host: HTMLElement, private onPlace: (x: number, z: number) => void) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = this.renderer.domElement;
    canvas.className = "ws-world-canvas";
    canvas.setAttribute("aria-label", "Your 3D garden. Drag to look around.");
    host.append(canvas);

    this.sky = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { top: { value: new THREE.Color() }, bottom: { value: new THREE.Color() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: "uniform vec3 top; uniform vec3 bottom; varying vec3 vP; void main(){ float h = clamp(vP.y * 1.4 + 0.15, 0.0, 1.0); gl_FragColor = vec4(mix(bottom, top, pow(h, 0.8)), 1.0); }",
    });
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(300, 32, 16), this.sky));

    // Stars on the upper sky, shown at night. They fade in and out with the season's colors.
    const starCount = 900;
    const starPos = new Float32Array(starCount * 3);
    const starCol = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const az = Math.random() * Math.PI * 2;
      const el = Math.asin(0.08 + Math.random() * 0.92);
      starPos.set([Math.cos(el) * Math.cos(az) * 250, Math.sin(el) * 250, Math.cos(el) * Math.sin(az) * 250], i * 3);
      const b = 0.55 + Math.random() * 0.45;
      const warm = Math.random() < 0.2;
      starCol.set([b, b * (warm ? 0.92 : 0.97), b * (warm ? 0.8 : 1)], i * 3);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
    this.starMat = new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
    this.stars = new THREE.Points(starGeo, this.starMat);
    this.stars.visible = false;
    this.scene.add(this.stars);
    this.scene.fog = new THREE.Fog(0xffffff, 60, 190);

    this.hemi = new THREE.HemisphereLight(0xffffff, 0x445533, 1.1);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.position.set(22, 34, 14);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -28, right: 28, top: 28, bottom: -28, near: 1, far: 100 });
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);

    const g = new THREE.PlaneGeometry(56, 56, 110, 110);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(p.count * 3), 3));
    this.ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    const under = new THREE.Mesh(new THREE.ConeGeometry(ISLAND - 1.5, 14, 40, 3, true), mat(0x6b5440, { side: THREE.DoubleSide }));
    under.rotation.x = Math.PI;
    under.position.y = -7.6;
    this.scene.add(under);

    this.water = new THREE.Mesh(new THREE.CircleGeometry(260, 64), new THREE.MeshStandardMaterial({ color: 0x66bbdd, roughness: 0.25, metalness: 0.15, transparent: true, opacity: 0.88 }));
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = -0.55;
    this.water.receiveShadow = true;
    this.scene.add(this.water);

    this.ghost = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    this.ghost.rotation.x = -Math.PI / 2;
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.selRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 56), new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.95, depthWrite: false }));
    this.selRing.rotation.x = -Math.PI / 2;
    this.selRing.visible = false;
    this.scene.add(this.selRing);

    this.buildSet();
    this.smoke = this.makeSmoke();
    this.scene.add(this.smoke);

    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
    canvas.addEventListener("pointerleave", () => (this.ghost.visible = false));
    canvas.addEventListener("wheel", this.wheel, { passive: false });
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    // The first frame waits for setSeason, which the caller makes right away: a frame drawn before the ground has its
    // colors leaves it black.
    this.raf = requestAnimationFrame(this.loop);
  }

  // ---------- the fixed set: cottage, patio, a ring of trees, flowers ----------

  private buildSet() {
    const s = this.seasonal;
    const r = rng(7);
    const cottage = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 3.4), mat(0xf3e6cf));
    body.position.y = 1.3;
    const roofShape = new THREE.Shape([new THREE.Vector2(-2.6, 0), new THREE.Vector2(2.6, 0), new THREE.Vector2(0, 1.9)]);
    const roofMat = mat(0xa4493a);
    s.roofs.push(roofMat);
    const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(roofShape, { depth: 4, bevelEnabled: false }), roofMat);
    roof.position.set(0, 2.6, -2);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.1), mat(0x7a4a2a));
    door.position.set(0, 0.7, 1.72);
    const win = mat(0xffd98a, { emissive: 0xffb84a, emissiveIntensity: 0.3 });
    s.windows.push(win);
    for (const x of [-1.3, 1.3]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.7, 0.1), win);
      w.position.set(x, 1.55, 1.72);
      cottage.add(w);
    }
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.5), mat(0x8c6f5e));
    chimney.position.set(1.2, 3.6, -0.6);
    cottage.add(body, roof, door, chimney);
    cottage.position.set(-6, heightAt(-6, -4) - 0.1, -4);
    cottage.rotation.y = 0.35;
    this.scene.add(shadow(cottage));

    const table = new THREE.Group();
    const wood = mat(0xb07a4c);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 32), wood);
    top.position.y = 1;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1, 10), wood);
    leg.position.y = 0.5;
    table.add(top, leg);
    for (const a of [0.4, 0.4 + Math.PI]) {
      const chair = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.8), wood);
      seat.position.y = 0.6;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.1), wood);
      back.position.set(0, 1, -0.38);
      chair.add(seat, back);
      chair.position.set(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7);
      chair.rotation.y = a + Math.PI;
      table.add(chair);
    }
    const umbrella = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.6, 8), mat(0xeeeeee));
    pole.position.y = 1.3;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.9, 0.7, 8), mat(0xf2f0ea));
    canopy.position.y = 2.7;
    umbrella.add(pole, canopy);
    table.add(umbrella);
    s.only.push({ obj: umbrella, seasons: ["spring", "summer"] });
    table.position.set(TABLE.x, heightAt(TABLE.x, TABLE.z), TABLE.z);
    this.scene.add(shadow(table));

    const stone = mat(0xb9b3a8);
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const x = -5 + (TABLE.x - 1.3 + 5) * t;
      const z = -1.6 + (TABLE.z - 1 + 1.6) * t;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.12, 9), stone);
      st.position.set(x, heightAt(x, z) + 0.04, z);
      st.rotation.y = r() * 3;
      st.receiveShadow = true;
      this.scene.add(st);
    }

    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + r() * 0.3;
      const d = 15.5 + r() * 3;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const tree = r() < 0.4 ? this.pine(s, r) : this.tree(s, r);
      tree.position.set(x, heightAt(x, z), z);
      tree.scale.setScalar(0.9 + r() * 0.6);
      this.scene.add(tree);
    }

    const flowerGeo = new THREE.IcosahedronGeometry(0.12, 0);
    const blooms = new THREE.Group();
    const colors = [0xff7aa8, 0xffd84a, 0xffffff, 0xb98cff, 0xff8f5a];
    for (let i = 0; i < 90; i++) {
      const a = r() * Math.PI * 2;
      const d = 5 + r() * 12;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      const f = new THREE.Mesh(flowerGeo, mat(colors[i % colors.length], { emissive: colors[i % colors.length], emissiveIntensity: 0.15 }));
      f.position.set(x, heightAt(x, z) + 0.12, z);
      blooms.add(f);
    }
    s.blooms.push(blooms);
    this.scene.add(blooms);

    const pumpkins = new THREE.Group();
    for (const [x, z] of [[-3.4, -1.8], [-3, -2.6], [-8.6, -1.6]]) pumpkins.add(this.pumpkin(x, z));
    s.only.push({ obj: pumpkins, seasons: ["fall"] });
    this.scene.add(shadow(pumpkins));
    const snowman = this.snowman();
    snowman.position.set(7.2, heightAt(7.2, 0.4), 0.4);
    s.only.push({ obj: snowman, seasons: ["winter"] });
    this.scene.add(snowman);
    const roofSnow = new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-2.7, 0.05), new THREE.Vector2(2.7, 0.05), new THREE.Vector2(0, 2.02)]), { depth: 4.1, bevelEnabled: false }), mat(0xffffff));
    roofSnow.position.set(0, 2.62, -2.05);
    roofSnow.scale.set(1, 1, 1);
    cottage.add(roofSnow);
    s.snow.push(roofSnow);
  }

  // ---------- things ----------

  private tree(s: Seasonal, r: () => number) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 2.2, 7), mat(0x7a5236));
    trunk.position.y = 1.1;
    g.add(trunk);
    const crown = new THREE.Group();
    const n = 3 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) {
      const m = mat(0x55aa55);
      s.foliage.push({ mat: m, i: Math.floor(r() * 5) });
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9 + r() * 0.6, 0), m);
      b.position.set((r() - 0.5) * 1.6, 2.6 + r() * 1.2, (r() - 0.5) * 1.6);
      b.rotation.set(r() * 3, r() * 3, 0);
      crown.add(b);
    }
    g.add(crown);
    s.deciduous.push(crown);
    const bare = new THREE.Group();
    const bark = mat(0x6e4a32);
    for (let i = 0; i < 5; i++) {
      const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.09, 1.6, 5), bark);
      br.position.set(0, 2.4 + i * 0.18, 0);
      br.rotation.set(0.6 + r() * 0.4, (i / 5) * Math.PI * 2, 0.5);
      br.translateY(0.7);
      bare.add(br);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.2, 5), mat(0xffffff));
      cap.position.copy(br.position).add(new THREE.Vector3(0, 0.07, 0));
      cap.rotation.copy(br.rotation);
      s.snow.push(cap);
      bare.add(cap);
    }
    g.add(bare);
    s.bare.push(bare);
    return shadow(g);
  }

  private pine(s: Seasonal, r: () => number) {
    const g = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 1.2, 6), mat(0x6e4a32));
    trunk.position.y = 0.6;
    g.add(trunk);
    const green = mat(r() < 0.5 ? 0x2f6b4f : 0x3b7a5a);
    for (let i = 0; i < 3; i++) {
      const c = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.38, 1.7, 8), green);
      c.position.y = 1.5 + i * 0.95;
      g.add(c);
      const snow = new THREE.Mesh(new THREE.ConeGeometry((1.5 - i * 0.38) * 0.62, 0.62, 8), mat(0xffffff));
      snow.position.y = c.position.y + 0.56;
      s.snow.push(snow);
      g.add(snow);
    }
    return shadow(g);
  }

  private pumpkin(x: number, z: number) {
    const p = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 8), mat(0xe8741f));
    body.scale.y = 0.75;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.2, 5), mat(0x4f6b2a));
    stem.position.y = 0.32;
    p.add(body, stem);
    p.position.set(x, heightAt(x, z) + 0.26, z);
    return p;
  }

  private snowman() {
    const g = new THREE.Group();
    const white = mat(0xffffff, { roughness: 1 });
    [0.75, 0.55, 0.38].reduce((y, r) => {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), white);
      b.position.y = y + r;
      g.add(b);
      return y + r * 1.75;
    }, 0);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.36, 6), mat(0xf07a22));
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 2.55, 0.38);
    const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.42, 12), mat(0x222222));
    hat.position.y = 3.05;
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 6, 16), mat(0xc8333f));
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 2.1;
    g.add(nose, hat, scarf);
    return shadow(g);
  }

  /**
   * Water from Air: DorDare's shed, the size of a small truck trailer, that makes drinking water from the air under an angled
   * solar roof. One long side is a lemonade stand (lemonade, cola, water and adult drinks) with a red and white awning over the
   * counter and drink dispensers on it; each end has a door that says "I dare you."
   */
  private waterFromAir(s: Seasonal) {
    const g = new THREE.Group();
    const L = 5.6, D = 2.3, H = 2.2, base = 0.5;
    const top = base + H, front = D / 2;
    const add = (m: THREE.Mesh, x: number, y: number, z: number) => { m.position.set(x, y, z); g.add(m); return m; };
    const box = (w: number, h: number, d: number, m: THREE.Material) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    const sign = (w: number, h: number, map: THREE.Texture) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, roughness: 0.6 }));
    const TEAL = "#137f86";

    // Body on a dark skirt (deep enough to meet the ground on a slope), teal trim, two axles under the sign end (clear of the
    // counter's menu), and a jack stand at the other end.
    add(box(L, H, D, mat(0xf1f3ef, { flatShading: false, roughness: 0.6 })), 0, base + H / 2, 0);
    add(box(L - 0.3, 1.2, D - 0.3, mat(0x363b40)), 0, base - 0.6, 0);
    const teal = mat(0x137f86, { flatShading: false });
    add(box(L + 0.02, 0.16, D + 0.02, teal), 0, base + 0.2, 0);
    add(box(L + 0.02, 0.12, D + 0.02, teal), 0, top - 0.06, 0);
    const tyre = mat(0x1d1d1f), hub = mat(0xb9bdc2, { metalness: 0.5 });
    for (const x of [-2.05, -1.3]) for (const z of [-1, 1]) {
      const w = add(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 18), tyre), x, 0.36, z * (front - 0.02));
      w.rotation.x = Math.PI / 2;
      const h = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.28, 12), hub), x, 0.36, z * (front - 0.01));
      h.rotation.x = Math.PI / 2;
    }
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5, 10), hub), 2.2, 0.25, 0);
    add(box(0.3, 0.05, 0.3, hub), 2.2, 0.02, 0);

    // The angled solar roof: low over the counter side, high at the back, on four posts.
    const tilt = 0.2, roofY = top + 0.42, roofD = D + 0.7;
    const cells = textTexture(512, 256, (c, w, h) => {
      c.fillStyle = "#14254a"; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(200,220,255,.55)"; c.lineWidth = 3;
      for (let x = 0; x <= w; x += w / 8) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y <= h; y += h / 4) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
      const shine = c.createLinearGradient(0, 0, w, h);
      shine.addColorStop(0, "rgba(255,255,255,.18)"); shine.addColorStop(0.5, "rgba(255,255,255,0)"); shine.addColorStop(1, "rgba(120,170,255,.12)");
      c.fillStyle = shine; c.fillRect(0, 0, w, h);
    });
    const frame = mat(0xc4c8cc, { metalness: 0.6, flatShading: false });
    const solar = new THREE.MeshStandardMaterial({ map: cells, roughness: 0.3, metalness: 0.35 });
    const panel = add(new THREE.Mesh(new THREE.BoxGeometry(L + 0.4, 0.08, roofD), [frame, frame, solar, frame, frame, frame]), 0, roofY, 0);
    panel.rotation.x = tilt;
    const snow = add(box(L + 0.3, 0.1, roofD - 0.1, mat(0xffffff)), 0, roofY + 0.09, 0);
    snow.rotation.x = tilt;
    s.snow.push(snow);
    for (const x of [-(L / 2 - 0.25), L / 2 - 0.25]) for (const z of [-(front - 0.15), front - 0.15]) {
      const h = roofY - z * Math.sin(tilt) - top;
      add(box(0.08, h, 0.08, frame), x, top + h / 2, z);
    }

    // The lemonade stand on the front: a lit serving window, a yellow counter, the menu under it, and the striped awning.
    const glow = mat(0x6b4a2a, { emissive: 0xffb84a, emissiveIntensity: 0.35 });
    s.windows.push(glow);
    const cx = 0.35;
    add(box(2.4, 0.95, 0.04, glow), cx, 1.78, front + 0.01);
    add(box(2.7, 0.08, 0.55, mat(0xf6d24a, { flatShading: false })), cx, 1.27, front + 0.27);
    add(sign(2.6, 0.72, textTexture(780, 216, (c, w, h) => {
      c.fillStyle = "#fbe27a"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#c0392b"; c.fillRect(0, 0, w, 14); c.fillRect(0, h - 14, w, 14);
      c.fillStyle = "#3b2a12"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "800 56px Georgia, serif"; c.fillText("Lemonade · Cola · Water", w / 2, h * 0.38);
      c.font = "700 46px Georgia, serif"; c.fillText("Adult drinks (21+)", w / 2, h * 0.72);
    })), cx, 0.84, front + 0.012);
    const stripes = textTexture(512, 64, (c, w, h) => {
      for (let i = 0; i < 12; i++) { c.fillStyle = i % 2 ? "#ffffff" : "#d62828"; c.fillRect((i * w) / 12, 0, w / 12 + 1, h); }
    });
    const canvas = new THREE.MeshStandardMaterial({ map: stripes, roughness: 0.8, side: THREE.DoubleSide });
    const slope = 0.5, awnD = 1.05, awnY = 2.42;
    const awning = add(new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.04, awnD), canvas), cx, awnY, front + (awnD / 2) * Math.cos(slope));
    awning.rotation.x = slope;
    const edgeY = awnY - (awnD / 2) * Math.sin(slope), edgeZ = front + awnD * Math.cos(slope);
    for (let i = 0; i < 12; i++) {
      // A scalloped valance along the awning's front edge, alternating red and white.
      const flap = add(new THREE.Mesh(new THREE.CircleGeometry(0.13, 12, Math.PI, Math.PI), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : 0xd62828, side: THREE.DoubleSide, roughness: 0.8 })), cx - 1.45 + 0.121 + i * 0.2417, edgeY - 0.02, edgeZ);
      flap.scale.x = 0.93;
    }
    for (const x of [cx - 1.4, cx + 1.4]) {
      const arm = add(box(0.04, 0.04, awnD, frame), x, awnY - 0.03, front + (awnD / 2) * Math.cos(slope));
      arm.rotation.x = slope;
    }

    // Drink dispensers on the counter: lemonade, cola and water jugs with taps, a three-handle tap for adult drinks, and cups.
    const counterTop = 1.31, dz = front + 0.3;
    const jug = (x: number, color: number, opacity: number) => {
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.4, 20), new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.15 })), x, counterTop + 0.22, dz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.05, 20), mat(0xe8e8e8, { flatShading: false })), x, counterTop + 0.445, dz);
      add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.04, 20), mat(0xdcdcdc, { flatShading: false })), x, counterTop + 0.02, dz);
      add(box(0.04, 0.05, 0.08, mat(0x2b2b2b)), x, counterTop + 0.08, dz + 0.15);
    };
    jug(cx - 1.0, 0xf7e35a, 0.85);
    jug(cx - 0.62, 0x4a2410, 0.9);
    jug(cx - 0.24, 0xcbeeff, 0.55);
    const chrome = mat(0xd5d9dd, { metalness: 0.8, roughness: 0.25, flatShading: false });
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.42, 12), chrome), cx + 0.3, counterTop + 0.21, dz - 0.05);
    const bar = add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.5, 12), chrome), cx + 0.3, counterTop + 0.42, dz - 0.05);
    bar.rotation.z = Math.PI / 2;
    [0xc0392b, 0x1f6fb2, 0xe2a400].forEach((c, i) => add(box(0.05, 0.18, 0.05, mat(c)), cx + 0.12 + i * 0.18, counterTop + 0.54, dz - 0.05));
    const cupM = mat(0xfdfcf7, { flatShading: false });
    for (let i = 0; i < 3; i++) add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 14), cupM), cx + 0.7 + i * 0.15, counterTop + 0.08, dz + 0.08);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.42, 14), cupM), cx + 1.12, counterTop + 0.21, dz - 0.05);

    // Water from Air by DorDare, on the front beside the window and across the back.
    const brand = (big: string, w: number, h: number) => textTexture(w, h, (c) => {
      c.fillStyle = TEAL; c.fillRect(0, 0, w, h);
      c.fillStyle = "#e9fbff"; c.textAlign = "center"; c.textBaseline = "middle";
      const drop = (x: number, y: number, r: number) => { c.beginPath(); c.moveTo(x, y - r * 1.6); c.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x + r, y + r * 0.2); c.arc(x, y + r * 0.2, r, 0, Math.PI); c.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.6); c.fill(); };
      if (big === "front") {
        drop(w / 2, h * 0.18, h * 0.07);
        c.font = `900 ${h * 0.2}px Helvetica, Arial, sans-serif`;
        c.fillText("WATER", w / 2, h * 0.43); c.fillText("FROM AIR", w / 2, h * 0.63);
        c.font = `italic 700 ${h * 0.12}px Georgia, serif`; c.fillText("by DorDare", w / 2, h * 0.84);
      } else {
        drop(w * 0.08, h * 0.5, h * 0.12);
        c.textAlign = "left";
        c.font = `900 ${h * 0.34}px Helvetica, Arial, sans-serif`; c.fillText("WATER FROM AIR", w * 0.15, h * 0.38);
        c.font = `italic 700 ${h * 0.2}px Georgia, serif`; c.fillText("DorDare · Lemonade · Cola · Water", w * 0.15, h * 0.74);
      }
    });
    add(sign(1.55, 1.15, brand("front", 400, 300)), -1.9, 1.75, front + 0.012);
    const back = add(sign(4.8, 1.1, brand("back", 1200, 275)), 0, 1.65, -front - 0.012);
    back.rotation.y = Math.PI;

    // The air-to-water unit beside the counter: a louvered intake with a droplet gauge and a pipe to a tank.
    const louver = textTexture(256, 384, (c, w, h) => {
      c.fillStyle = "#cfd6db"; c.fillRect(0, 0, w, h);
      c.fillStyle = "#7f8a92";
      for (let y = 24; y < h * 0.62; y += 22) c.fillRect(20, y, w - 40, 9);
      c.fillStyle = "#2a9fd6"; c.beginPath(); c.arc(w / 2, h * 0.8, 38, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffffff"; c.font = "700 34px Helvetica, Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("H₂O", w / 2, h * 0.8);
    });
    add(new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.4, 0.24), [mat(0xbfc7cc), mat(0xbfc7cc), mat(0xbfc7cc), mat(0xbfc7cc), new THREE.MeshStandardMaterial({ map: louver, roughness: 0.5 }), mat(0xbfc7cc)]), 2.2, 1.5, front + 0.12);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 10), chrome), 2.42, 0.6, front + 0.18);

    // A door at each end that says "I dare you.", with steps up to it.
    const doorTex = textTexture(256, 512, (c, w, h) => {
      c.fillStyle = TEAL; c.fillRect(0, 0, w, h);
      c.strokeStyle = "rgba(255,255,255,.35)"; c.lineWidth = 8; c.strokeRect(14, 14, w - 28, h - 28);
      c.fillStyle = "#bfe9f2"; c.fillRect(48, 50, w - 96, 110);
      c.fillStyle = "#ffffff"; c.textAlign = "center"; c.textBaseline = "middle";
      c.font = "900 66px Helvetica, Arial, sans-serif"; c.fillText("I dare", w / 2, h * 0.5); c.fillText("you.", w / 2, h * 0.63);
      c.fillStyle = "#f2c94c"; c.beginPath(); c.arc(w - 46, h * 0.56, 12, 0, Math.PI * 2); c.fill();
    });
    for (const side of [1, -1]) {
      const door = add(sign(0.95, 1.9, doorTex), side * (L / 2 + 0.012), base + 1.0, 0);
      door.rotation.y = side * Math.PI / 2;
      add(box(0.36, 0.22, 1.0, mat(0x8a9096)), side * (L / 2 + 0.2), 0.36, 0);
      add(box(0.36, 0.22, 1.0, mat(0x8a9096)), side * (L / 2 + 0.52), 0.13, 0);
    }
    return g;
  }

  private build(o: WorldObject, s: Seasonal): THREE.Group {
    const r = rng(o.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0));
    const g = new THREE.Group();
    switch (o.kind) {
      case "tree": g.add(this.tree(s, r)); break;
      case "pine": g.add(this.pine(s, r)); break;
      case "flowers":
      case "sunflower": {
        const bed = new THREE.Mesh(new THREE.CylinderGeometry(1, 1.1, 0.25, 14), mat(0x6b4a30));
        bed.position.y = 0.1;
        g.add(bed);
        const blooms = new THREE.Group();
        const cols = o.kind === "sunflower" ? [0xffc61a] : [0xff6f9c, 0xffd23f, 0xffffff, 0xa97bff, 0xff7a4a];
        for (let i = 0; i < (o.kind === "sunflower" ? 5 : 12); i++) {
          const a = r() * Math.PI * 2;
          const d = r() * 0.75;
          const tall = o.kind === "sunflower" ? 1.4 + r() * 0.6 : 0.35;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, tall, 4), mat(0x3f8a3a));
          stem.position.set(Math.cos(a) * d, 0.2 + tall / 2, Math.sin(a) * d);
          const head = new THREE.Mesh(o.kind === "sunflower" ? new THREE.CylinderGeometry(0.28, 0.28, 0.08, 10) : new THREE.IcosahedronGeometry(0.14, 0), mat(cols[i % cols.length], { emissive: cols[i % cols.length], emissiveIntensity: 0.12 }));
          head.position.set(stem.position.x, 0.2 + tall, stem.position.z);
          if (o.kind === "sunflower") head.rotation.x = 1.1;
          blooms.add(stem, head);
        }
        g.add(blooms);
        s.blooms.push(blooms);
        const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff));
        mound.scale.y = 0.35;
        mound.position.y = 0.2;
        s.snow.push(mound);
        g.add(mound);
        break;
      }
      case "bench": {
        const wood = mat(0x9a6a3e);
        const iron = mat(0x333a40, { metalness: 0.4 });
        for (let i = 0; i < 3; i++) {
          const slat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.22), wood);
          slat.position.set(0, 0.6, -0.25 + i * 0.25);
          g.add(slat);
        }
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.08), wood);
        back.position.set(0, 1, -0.38);
        g.add(back);
        for (const x of [-0.95, 0.95]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.6, 0.7), iron);
          leg.position.set(x, 0.3, 0);
          g.add(leg);
        }
        const snow = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.72), mat(0xffffff));
        snow.position.y = 0.68;
        s.snow.push(snow);
        g.add(snow);
        break;
      }
      case "lamp": {
        const iron = mat(0x2d3238, { metalness: 0.5 });
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 2.6, 8), iron);
        post.position.y = 1.3;
        const glow = mat(0xfff1b8, { emissive: 0xffc860, emissiveIntensity: 1.2 });
        s.windows.push(glow);
        const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glow);
        lantern.position.y = 2.75;
        const light = new THREE.PointLight(0xffc870, 6, 7, 2);
        light.position.y = 2.7;
        g.add(post, lantern, light);
        break;
      }
      case "birdbath": {
        const stoneM = mat(0xc9c3b8);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 1, 10), stoneM);
        base.position.y = 0.5;
        const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.4, 0.25, 16), stoneM);
        bowl.position.y = 1.1;
        const water = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.02, 16), mat(0x7cc8e8, { roughness: 0.2 }));
        water.position.y = 1.23;
        const bird = new THREE.Group();
        const bb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), mat(0x4a86c8));
        bb.scale.set(1.3, 1, 1);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), mat(0x4a86c8));
        head.position.set(0.15, 0.1, 0);
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 4), mat(0xf2b134));
        beak.rotation.z = -Math.PI / 2;
        beak.position.set(0.27, 0.1, 0);
        bird.add(bb, head, beak);
        bird.position.set(0.55, 1.35, 0);
        bird.name = "bird";
        g.add(base, bowl, water, bird);
        break;
      }
      case "pond": {
        const water = new THREE.Mesh(new THREE.CircleGeometry(2, 28), new THREE.MeshStandardMaterial({ color: 0x4fa8d6, roughness: 0.15, metalness: 0.2 }));
        water.rotation.x = -Math.PI / 2;
        water.position.y = 0.06;
        water.receiveShadow = true;
        g.add(water);
        const ice = new THREE.Mesh(new THREE.CircleGeometry(2, 28), new THREE.MeshStandardMaterial({ color: 0xdff0fb, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.85 }));
        ice.rotation.x = -Math.PI / 2;
        ice.position.y = 0.08;
        s.snow.push(ice);
        g.add(ice);
        const rim = mat(0xa9a39a);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + r() * 0.12, 0), rim);
          st.position.set(Math.cos(a) * 2.1, 0.1, Math.sin(a) * 2.1);
          g.add(st);
        }
        const duck = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), mat(0xfff3c4));
        body.scale.set(1.4, 0.8, 1);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), mat(0x2f7a4a));
        head.position.set(0.25, 0.2, 0);
        const bill = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.08), mat(0xf2a23a));
        bill.position.set(0.4, 0.18, 0);
        duck.add(body, head, bill);
        duck.position.y = 0.15;
        duck.name = "duck";
        s.only.push({ obj: duck, seasons: ["spring", "summer", "fall"] });
        g.add(duck);
        break;
      }
      case "fountain": {
        const stoneM = mat(0xd6d0c4);
        const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.5, 20), stoneM);
        basin.position.y = 0.25;
        const water = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.05, 20), mat(0x6cc4e8, { roughness: 0.1, emissive: 0x2a6f8f, emissiveIntensity: 0.2 }));
        water.position.y = 0.48;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 1.4, 10), stoneM);
        col.position.y = 1.1;
        const top = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.3, 0.2, 14), stoneM);
        top.position.y = 1.85;
        const jet = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.8, 8), new THREE.MeshStandardMaterial({ color: 0xbfeaff, transparent: true, opacity: 0.7, emissive: 0x9fdcff, emissiveIntensity: 0.4 }));
        jet.position.y = 2.3;
        jet.name = "jet";
        g.add(basin, water, col, top, jet);
        break;
      }
      case "cabin": {
        const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 2.2), mat([0xf6d6b8, 0xd8e8f0, 0xf2e2a8][Math.floor(r() * 3)]));
        body.position.y = 0.9;
        const roofM = mat([0x5b7fb5, 0x8a4f9e, 0x3f8a5a][Math.floor(r() * 3)]);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.3, 4), roofM);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 2.45;
        const snow = new THREE.Mesh(new THREE.ConeGeometry(2.0, 1.0, 4), mat(0xffffff));
        snow.rotation.y = Math.PI / 4;
        snow.position.y = 2.75;
        s.snow.push(snow);
        const win = mat(0xffd98a, { emissive: 0xffb84a, emissiveIntensity: 0.3 });
        s.windows.push(win);
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.08), win);
        w.position.set(0, 1, 1.12);
        g.add(body, roof, snow, w);
        break;
      }
      case "waterair":
        g.add(this.waterFromAir(s));
        break;
      case "pumpkin":
        for (let i = 0; i < 3; i++) g.add(this.pumpkin((r() - 0.5) * 1.4, (r() - 0.5) * 1.4)).children.at(-1)!.position.y = 0.26;
        break;
      case "snowman":
        g.add(this.snowman());
        break;
      case "cup": {
        const color = new THREE.Color(o.color ?? "#a8754a");
        const paper = new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.6 });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.62, 28), paper);
        cup.position.y = 0.31;
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.145, 0.22, 28), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
        sleeve.position.y = 0.3;
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.18, 0.05, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
        lid.position.y = 0.64;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, transparent: true, opacity: 0.7 }));
        dome.scale.y = 0.45;
        dome.position.y = 0.66;
        const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: color, emissiveIntensity: 0.4 }));
        straw.position.set(0.04, 0.85, 0);
        straw.rotation.z = -0.18;
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.36, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }));
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = 0.01;
        halo.name = "halo";
        g.add(cup, sleeve, lid, dome, straw, halo);
        g.scale.setScalar(1.35);
        break;
      }
    }
    return shadow(g);
  }

  sync(list: readonly WorldObject[]) {
    const ids = new Set(list.map((o) => o.id));
    for (const [id, o] of this.objects) if (!ids.has(id) && !o.dying) o.dying = performance.now();
    for (const o of list) {
      const had = this.objects.get(o.id);
      if (had) {
        had.o = o;
        if (o.kind !== "cup" && this.moving?.id !== o.id) {
          had.group.position.set(o.x, heightAt(o.x, o.z), o.z);
          had.rot = o.r;
        }
        continue;
      }
      const seasonal: Seasonal = { foliage: [], deciduous: [], bare: [], snow: [], blooms: [], only: [], windows: [], roofs: [] };
      const group = this.build(o, seasonal);
      const onTable = o.kind === "cup";
      group.position.set(o.x, onTable ? heightAt(TABLE.x, TABLE.z) + 1.06 : heightAt(o.x, o.z), o.z);
      group.rotation.y = onTable ? 0 : o.r;
      group.userData.base = group.scale.x;
      group.userData.wid = o.id;
      group.scale.setScalar(0.001);
      this.scene.add(group);
      const fresh = Date.now() - o.at < 4000;
      this.objects.set(o.id, { group, born: fresh ? performance.now() : performance.now() - 5000, seasonal, o, rot: group.rotation.y });
      if (this.theme) this.applySeasonal(seasonal, this.theme);
      if (fresh) this.sparkle(group.position);
    }
  }

  private sparkle(at: THREE.Vector3) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.06, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(at).add(new THREE.Vector3(0, 0.15, 0));
    this.scene.add(ring);
    this.sparkles.push({ mesh: ring, born: performance.now() });
  }

  // ---------- seasons ----------

  setSeason(theme: SeasonTheme, instant = false, night = this.night) {
    this.night = night;
    const w = night ? nightWorld(theme.world) : theme.world;
    const t = this.target;
    t.skyTop.setHex(w.skyTop); t.skyBottom.setHex(w.skyBottom); t.fog.setHex(w.fog); t.ground.setHex(w.ground); t.groundHigh.setHex(w.groundHigh);
    t.water.setHex(w.water); t.sun.setHex(w.sun); t.hemiSky.setHex(w.hemiSky); t.hemiGround.setHex(w.hemiGround); t.sunIntensity = w.sunIntensity;
    const first = !this.theme;
    this.theme = theme;
    this.blend = instant || first ? 1 : 0;
    if (instant || first) this.lerpColors(1);
    this.applySeasonal(this.seasonal, theme);
    for (const o of this.objects.values()) this.applySeasonal(o.seasonal, theme);
    this.makeParticles(theme);
  }

  private applySeasonal(s: Seasonal, theme: SeasonTheme) {
    const w = theme.world;
    for (const f of s.foliage) f.mat.color.setHex(w.foliage[f.i % w.foliage.length]);
    for (const d of s.deciduous) d.visible = !w.bare;
    for (const b of s.bare) b.visible = w.bare;
    for (const n of s.snow) n.visible = w.snow;
    for (const b of s.blooms) b.visible = !w.snow && theme.id !== "fall";
    for (const o of s.only) o.obj.visible = o.seasons.includes(theme.id);
    for (const m of s.windows) m.emissiveIntensity = this.night ? 2.2 : theme.id === "winter" ? 1.4 : theme.id === "fall" ? 0.9 : 0.35;
    for (const m of s.roofs) m.color.setHex(0xa4493a);
  }

  private lerpColors(k: number) {
    const t = this.target;
    const u = this.sky.uniforms;
    (u.top.value as THREE.Color).lerp(t.skyTop, k);
    (u.bottom.value as THREE.Color).lerp(t.skyBottom, k);
    (this.scene.fog as THREE.Fog).color.lerp(t.fog, k);
    (this.water.material as THREE.MeshStandardMaterial).color.lerp(t.water, k);
    this.sun.color.lerp(t.sun, k);
    this.sun.intensity += (t.sunIntensity - this.sun.intensity) * k;
    this.hemi.color.lerp(t.hemiSky, k);
    this.hemi.groundColor.lerp(t.hemiGround, k);
    this.starMat.opacity += ((this.night ? 0.95 : 0) - this.starMat.opacity) * k;
    this.stars.visible = this.starMat.opacity > 0.02;
    this.groundLo.lerp(t.ground, k);
    this.groundHi.lerp(t.groundHigh, k);
    const g = this.ground.geometry;
    const p = g.attributes.position as THREE.BufferAttribute;
    const c = g.attributes.color as THREE.BufferAttribute;
    const sand = new THREE.Color(this.theme?.world.snow ? 0xe8eef6 : 0xe6d3a3);
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      if (y < -0.25) tmp.copy(sand).lerp(new THREE.Color(0x8a7a62), Math.min(1, (-0.25 - y) * 0.8));
      else tmp.copy(this.groundLo).lerp(this.groundHi, Math.max(0, Math.min(1, (y - 0.1) / 1.2)));
      const n = ((Math.sin(p.getX(i) * 12.9898 + p.getZ(i) * 78.233) * 43758.5453) % 1) * 0.05;
      c.setXYZ(i, tmp.r + n, tmp.g + n, tmp.b + n);
    }
    c.needsUpdate = true;
  }

  private dotTexture(soft: boolean) {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const g = cv.getContext("2d")!;
    const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grd.addColorStop(0, "rgba(255,255,255,1)");
    grd.addColorStop(soft ? 0.25 : 0.55, "rgba(255,255,255,.9)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  private makeParticles(theme: SeasonTheme) {
    if (this.particles) {
      this.scene.remove(this.particles);
      this.particles.geometry.dispose();
      (this.particles.material as THREE.PointsMaterial).map?.dispose();
      (this.particles.material as THREE.Material).dispose();
    }
    const p = theme.world.particles;
    const pos = new Float32Array(p.count * 3);
    const col = new Float32Array(p.count * 3);
    this.particleVel = new Float32Array(p.count * 2);
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 56;
      pos[i * 3 + 1] = Math.random() * 24;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 56;
      c.setHex(p.colors[i % p.colors.length]);
      col.set([c.r, c.g, c.b], i * 3);
      this.particleVel[i * 2] = 0.6 + Math.random() * 0.8;
      this.particleVel[i * 2 + 1] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    const m = new THREE.PointsMaterial({
      size: p.size, map: this.dotTexture(!!p.glow), vertexColors: true, transparent: true, depthWrite: false,
      blending: p.glow ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: p.glow ? 0.95 : 0.9,
    });
    this.particles = new THREE.Points(geo, m);
    this.scene.add(this.particles);
  }

  private makeSmoke() {
    const n = 26;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(n * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 0.9, map: this.dotTexture(true), color: 0xdddddd, transparent: true, opacity: 0.45, depthWrite: false }));
    pts.userData.seed = Array.from({ length: n }, () => Math.random());
    return pts;
  }

  // ---------- camera and input ----------

  focus(x: number, z: number) {
    // Fly in from the side facing away from the island's middle (and the cottage), so nothing stands in between.
    const away = Math.hypot(x + 2, z + 1.5) > 1 ? Math.atan2(x + 2, z + 1.5) : this.goal.theta;
    let theta = away;
    while (theta - this.orbit.theta > Math.PI) theta -= Math.PI * 2;
    while (theta - this.orbit.theta < -Math.PI) theta += Math.PI * 2;
    this.goal.tx = x;
    this.goal.tz = z;
    this.goal.radius = 11;
    this.goal.phi = 1.02;
    this.goal.theta = theta;
    this.focusUntil = performance.now() + 5600;
  }

  private down = (e: PointerEvent) => {
    if (this.selected && !this.placing && this.pick(e) === this.selected) {
      const g = this.objects.get(this.selected)!.group;
      const hit = this.hit(e);
      if (hit) {
        this.moving = { id: this.selected, dx: g.position.x - hit.x, dz: g.position.z - hit.z, pid: e.pointerId };
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
        this.renderer.domElement.style.cursor = "grabbing";
        this.lastInput = performance.now();
        return;
      }
    }
    this.drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    this.lastInput = performance.now();
  };

  private move = (e: PointerEvent) => {
    if (this.moving && this.moving.pid === e.pointerId) {
      const hit = this.hit(e, true);
      if (hit) {
        let x = hit.x + this.moving.dx;
        let z = hit.z + this.moving.dz;
        const d = Math.hypot(x, z), max = ISLAND - 3.5;
        if (d > max) { x *= max / d; z *= max / d; }
        this.objects.get(this.moving.id)?.group.position.set(x, heightAt(x, z), z);
      }
      this.lastInput = performance.now();
      return;
    }
    if (this.selected && !this.drag && !this.placing) this.renderer.domElement.style.cursor = this.pick(e) === this.selected ? "move" : "grab";
    if (this.drag && this.drag.id === e.pointerId) {
      const dx = e.clientX - this.drag.x;
      const dy = e.clientY - this.drag.y;
      this.drag.moved += Math.abs(dx) + Math.abs(dy);
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
      this.goal.theta -= dx * 0.006;
      this.goal.phi = Math.max(0.45, Math.min(1.42, this.goal.phi - dy * 0.004));
      this.focusUntil = 0;
      this.lastInput = performance.now();
    }
    if (this.placing) {
      const hit = this.hit(e);
      this.ghost.visible = !!hit;
      if (hit) this.ghost.position.set(hit.x, heightAt(hit.x, hit.z) + 0.06, hit.z);
    }
  };

  private up = (e: PointerEvent) => {
    if (this.moving && this.moving.pid === e.pointerId) {
      const ob = this.objects.get(this.moving.id);
      if (ob) this.onMove(this.moving.id, { x: ob.group.position.x, z: ob.group.position.z });
      this.moving = null;
      this.renderer.domElement.style.cursor = "move";
      return;
    }
    const d = this.drag;
    this.drag = null;
    if (d && d.moved < 8 && this.placing) {
      const hit = this.hit(e);
      if (hit) this.onPlace(hit.x, hit.z);
    } else if (d && d.moved < 8) {
      // A second tap on the same thing within a moment picks it to move; a double tap on open ground lets go.
      const id = this.pick(e);
      const key = id ?? "ground";
      const now = performance.now();
      clearTimeout(this.infoTimer);
      if (key === this.tap.key && now - this.tap.at < 450) {
        this.select(id);
        this.tap = { at: 0, key: "" };
      } else {
        this.tap = { at: now, key };
        const kind = id ? this.objects.get(id)?.o.kind : undefined;
        if (!id) this.onInfo(null);
        else if (kind && !this.selected) this.infoTimer = window.setTimeout(() => this.onInfo({ id, kind }), 460);
      }
    }
  };

  /** Which placed thing (not a cup on the table) is under the pointer, if any. */
  private pick(e: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
    const groups = [...this.objects.values()].filter((ob) => !ob.dying && ob.o.kind !== "cup").map((ob) => ob.group);
    for (const h of this.ray.intersectObjects(groups, true)) {
      let n: THREE.Object3D | null = h.object;
      while (n && !n.userData.wid) n = n.parent;
      if (n) return n.userData.wid as string;
    }
    return null;
  }

  /** Picks a placed thing to move and turn, or lets go of it (null). */
  select(id: string | null) {
    const ob = id ? this.objects.get(id) : undefined;
    this.selected = ob ? id : null;
    this.moving = null;
    this.selRing.visible = !!ob;
    if (ob) {
      const size = new THREE.Box3().setFromObject(ob.group).getSize(new THREE.Vector3());
      this.selRing.scale.setScalar(Math.max(size.x, size.z) / 2 + 0.4);
      this.lastInput = performance.now();
    }
    this.renderer.domElement.style.cursor = this.placing ? "copy" : "grab";
    this.onSelect(ob ? { id: id!, kind: ob.o.kind } : null);
  }

  /** Turns the picked thing by a step, in radians (positive turns it to the left, seen from above). */
  rotateSelected(step: number) {
    const ob = this.selected ? this.objects.get(this.selected) : undefined;
    if (!ob) return;
    ob.rot += step;
    this.onMove(this.selected!, { r: ob.rot });
    this.lastInput = performance.now();
  }

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    this.goal.radius = Math.max(12, Math.min(62, this.goal.radius * (1 + Math.sign(e.deltaY) * 0.08)));
    this.lastInput = performance.now();
  };

  private hit(e: PointerEvent, anywhere = false) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
    const h = this.ray.intersectObject(this.ground)[0];
    if (!h || (!anywhere && Math.hypot(h.point.x, h.point.z) > ISLAND - 3.5)) return null;
    return { x: h.point.x, z: h.point.z };
  }

  setPlacing(kind: WorldKind | null) {
    if (kind && this.selected) this.select(null);
    this.placing = kind;
    this.ghost.visible = false;
    this.renderer.domElement.style.cursor = kind ? "copy" : "grab";
  }

  /**
   * A close-up picture of one placed thing, seen from three-quarters in front and a little above, framed to fit. It is
   * drawn on the garden's own canvas with a second camera and copied out, then the garden is drawn again from its camera
   * in the same moment, so nothing flickers.
   */
  closeUp(id: string, w = 720, h = 450): string | null {
    const ob = this.objects.get(id);
    if (!ob) return null;
    const box = new THREE.Box3().setFromObject(ob.group);
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(0.7, box.getSize(new THREE.Vector3()).length() / 2);
    const src = this.renderer.domElement;
    const aspect = src.width / src.height;
    // The part of the canvas copied out has the picture's shape; frame the thing to fit inside that part.
    const cropW = aspect > w / h ? src.height * (w / h) : src.width;
    const cropH = aspect > w / h ? src.height : src.width / (w / h);
    const fov = 34;
    const halfV = Math.atan(Math.tan((fov * Math.PI) / 360) * (cropH / src.height));
    const halfH = Math.atan(Math.tan((fov * Math.PI) / 360) * aspect * (cropW / src.width));
    // A sphere around a long, low thing is mostly empty, so come in closer than the sphere alone would allow.
    const dist = (radius / Math.sin(Math.min(halfV, halfH))) * 0.7;
    const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 400);
    const a = ob.group.rotation.y + 0.55, el = 0.36;
    cam.position.set(center.x + Math.sin(a) * Math.cos(el) * dist, center.y + Math.sin(el) * dist, center.z + Math.cos(a) * Math.cos(el) * dist);
    cam.lookAt(center);
    const ring = this.selRing.visible, ghost = this.ghost.visible;
    this.selRing.visible = this.ghost.visible = false;
    this.renderer.render(this.scene, cam);
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    cv.getContext("2d")!.drawImage(src, (src.width - cropW) / 2, (src.height - cropH) / 2, cropW, cropH, 0, 0, w, h);
    this.selRing.visible = ring;
    this.ghost.visible = ghost;
    this.renderer.render(this.scene, this.camera);
    try {
      return cv.toDataURL("image/jpeg", 0.86);
    } catch {
      return null;
    }
  }

  snapshot(): string | null {
    this.renderer.render(this.scene, this.camera);
    const src = this.renderer.domElement;
    const w = 640;
    const h = Math.round((src.height / src.width) * w) || 400;
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    cv.getContext("2d")!.drawImage(src, 0, 0, w, h);
    try {
      return cv.toDataURL("image/jpeg", 0.82);
    } catch {
      return null;
    }
  }

  private fit() {
    const w = this.host.clientWidth || 1;
    const h = this.host.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Wide windows see the island whole; tall ones step back.
    this.camera.fov = w / h < 1 ? 55 : 42;
    this.camera.updateProjectionMatrix();
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (document.hidden) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const now = performance.now();
    const time = now / 1000;

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * 0.9);
      this.lerpColors(0.09);
    }

    if (now > this.focusUntil && this.focusUntil !== 0) {
      this.focusUntil = 0;
      this.goal.tx = 0;
      this.goal.tz = 0;
      this.goal.radius = 40;
      this.goal.phi = 1.08;
    }
    if (this.tour && !this.drag && !this.selected && this.focusUntil === 0 && now - this.lastInput > 5000) this.goal.theta += dt * 0.045;
    const o = this.orbit;
    const k = 1 - Math.pow(0.02, dt);
    o.theta += (this.goal.theta - o.theta) * k;
    o.phi += (this.goal.phi - o.phi) * k;
    o.radius += (this.goal.radius - o.radius) * k;
    o.tx += (this.goal.tx - o.tx) * k;
    o.tz += (this.goal.tz - o.tz) * k;
    this.camera.position.set(o.tx + o.radius * Math.sin(o.phi) * Math.sin(o.theta), o.ty + o.radius * Math.cos(o.phi), o.tz + o.radius * Math.sin(o.phi) * Math.cos(o.theta));
    this.camera.lookAt(o.tx, o.ty, o.tz);

    for (const [id, ob] of this.objects) {
      const base = ob.group.userData.base as number;
      if (ob.dying) {
        if (id === this.selected) this.select(null);
        const t = (now - ob.dying) / 400;
        ob.group.scale.setScalar(base * Math.max(0.001, 1 - t));
        if (t >= 1) {
          this.scene.remove(ob.group);
          ob.group.traverse((c) => (c as THREE.Mesh).geometry?.dispose());
          this.objects.delete(id);
        }
        continue;
      }
      if (Math.abs(ob.rot - ob.group.rotation.y) > 0.001) ob.group.rotation.y += (ob.rot - ob.group.rotation.y) * Math.min(1, dt * 12);
      if (id === this.selected) {
        this.selRing.position.set(ob.group.position.x, ob.group.position.y + 0.08, ob.group.position.z);
        (this.selRing.material as THREE.MeshBasicMaterial).opacity = 0.65 + Math.sin(time * 4) * 0.3;
      }
      const t = Math.min(1, (now - ob.born) / 700);
      const back = 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2);
      ob.group.scale.setScalar(base * Math.max(0.001, t < 1 ? back : 1));
      const duck = ob.group.getObjectByName("duck");
      if (duck) {
        duck.position.set(Math.cos(time * 0.4) * 1.1, 0.15, Math.sin(time * 0.4) * 1.1);
        duck.rotation.y = -time * 0.4;
      }
      const bird = ob.group.getObjectByName("bird");
      if (bird) bird.rotation.y = Math.sin(time * 1.7) * 0.6;
      const jet = ob.group.getObjectByName("jet");
      if (jet) jet.scale.y = 1 + Math.sin(time * 6) * 0.12;
      const halo = ob.group.getObjectByName("halo") as THREE.Mesh | undefined;
      if (halo) {
        const m = halo.material as THREE.MeshBasicMaterial;
        m.opacity = Math.max(0, 0.85 * (1 - (now - ob.born) / 7000)) * (0.6 + 0.4 * Math.sin(time * 5));
        halo.scale.setScalar(1 + 0.15 * Math.sin(time * 5));
      }
    }

    for (let i = this.sparkles.length - 1; i >= 0; i--) {
      const s = this.sparkles[i];
      const t = (now - s.born) / 900;
      s.mesh.scale.setScalar(1 + t * 2.5);
      (s.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - t);
      if (t >= 1) {
        this.scene.remove(s.mesh);
        s.mesh.geometry.dispose();
        this.sparkles.splice(i, 1);
      }
    }

    if (this.particles && this.particleVel && this.theme) {
      const p = this.theme.world.particles;
      const pos = this.particles.geometry.attributes.position as THREE.BufferAttribute;
      const arr = pos.array as Float32Array;
      for (let i = 0; i < pos.count; i++) {
        const v = this.particleVel[i * 2];
        const ph = this.particleVel[i * 2 + 1];
        arr[i * 3] += Math.sin(time * 0.7 + ph) * p.drift * dt;
        arr[i * 3 + 1] -= p.fall * v * dt;
        arr[i * 3 + 2] += Math.cos(time * 0.5 + ph) * p.drift * 0.6 * dt;
        if (arr[i * 3 + 1] < -0.5) arr[i * 3 + 1] = 24;
        if (arr[i * 3 + 1] > 24) arr[i * 3 + 1] = 0;
      }
      pos.needsUpdate = true;
      if (p.glow) (this.particles.material as THREE.PointsMaterial).opacity = 0.75 + Math.sin(time * 2) * 0.2;
    }

    const smoky = this.theme?.id === "winter" || this.theme?.id === "fall";
    this.smoke.visible = smoky;
    if (smoky) {
      const pos = this.smoke.geometry.attributes.position as THREE.BufferAttribute;
      const seeds = this.smoke.userData.seed as number[];
      const cx = -6 + Math.cos(0.35) * 1.2 + Math.sin(0.35) * -0.6;
      const cz = -4 - Math.sin(0.35) * 1.2 + Math.cos(0.35) * -0.6;
      for (let i = 0; i < pos.count; i++) {
        const t = (time * 0.25 + seeds[i]) % 1;
        pos.setXYZ(i, cx + Math.sin(t * 6 + seeds[i] * 9) * 0.4 + t * 1.5, heightAt(-6, -4) + 4.4 + t * 5, cz + Math.cos(t * 5) * 0.3);
      }
      pos.needsUpdate = true;
    }

    (this.water.material as THREE.MeshStandardMaterial).opacity = 0.84 + Math.sin(time * 0.8) * 0.04;
    this.renderer.render(this.scene, this.camera);
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resize.disconnect();
    this.scene.traverse((c) => {
      const m = c as THREE.Mesh;
      m.geometry?.dispose();
      const mm = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
      else mm?.dispose();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
