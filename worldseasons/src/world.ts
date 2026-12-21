import * as THREE from "three/webgpu";
import { cameraPosition, float, instancedBufferAttribute, instancedDynamicBufferAttribute, pass, smoothstep, texture, vec4 } from "three/tsl";
import { bloom } from "three/addons/tsl/display/BloomNode.js";
import { SkyMesh } from "three/addons/objects/SkyMesh.js";
import type { WorldKind } from "./catalog";
import type { SeasonTheme } from "./seasons";
import type { WorldObject } from "./store";
import type { SharedKeys } from "./keys";
import { MAT, TEX, Batch, M, lathe, rng, smooth, windowMat, shadow } from "./world-kit";
import { GLASS } from "./world-home";
import { BACK_PORCH, DRIVE, GARAGE, HOUSE, PORCH, LAKE_Y, OUTFLOW, PATIO, POND, REACH, STREAM, TOWERS, BEDS, groundColors, heightAt, lineDist, makeGround, makeMountains, roadDist, waterMaterial } from "./world-land";
import { FOLIAGE, FOLIAGE_SEASON, HEDGE, bedPlanting, broadleaf, conifer, farForest, farLeaf, meadow, treePlan, type TreeType } from "./world-nature";
import { CONDENSE, GLOW, bench, birdbath, buildEstate, fountain, lamp, pond, summerhouse, trampoline, waterStand, type Estate } from "./world-estate";
import { Bot, botKind, fleet, type BotKind } from "./world-bots";

export { heightAt } from "./world-land";

// The 3D garden in #fullscreen, drawn with WebGPU (three.js falls back to WebGL 2 where WebGPU isn't available).
// A craftsman bungalow with a deep porch and attic dormer bedrooms, set in a lawn that rolls out into wildflower meadows,
// with a kitchen garden, a patio, a pond fed by streams from two air-to-water towers, and a long drive down to the road.
// The detached garage is where the caretaker bots charge and are serviced; about twelve of them tend the garden. Sky, light, leaves, ground and weather follow the season. What the person, the
// crew or a Buzz agent adds appears where it's put.


/** A view the camera flies to: what it looks at, how far and high, from which side, and how far the bungalow opens. */
export type View = { x: number; z: number; radius?: number; phi?: number; theta?: number; cut?: 0 | 1 | 2 | null; /** the height it looks at, where the land is far below the garden (as at the lake); 1.6 if left out */ y?: number };

type Look = {
  el: number; az: number; turbidity: number; rayleigh: number; mie: number;
  sun: number; sunI: number; hemiSky: number; hemiGround: number; hemiI: number; fog: number; fogD: number; env: number; exposure: number;
  lawn: number; lawnDry: number; meadow: number; gravel: number; soil: number; forest: number; grassBase: number; grassTip: number; farLeaf: number; snow: number;
};

/** The garden's light and colors by season, true to life rather than the interface's colors. */
const LOOKS: Record<string, Look> = {
  spring: { el: 38, az: 30, turbidity: 4, rayleigh: 1.6, mie: 0.004, sun: 0xfff2e0, sunI: 3.2, hemiSky: 0xd6e6ff, hemiGround: 0x5a6b3a, hemiI: 1.0, fog: 0xcad8e6, fogD: 0.00045, env: 0.9, exposure: 0.62,
    lawn: 0x55862f, lawnDry: 0x6f9338, meadow: 0x76913f, gravel: 0xd2c6ad, soil: 0x4a3726, forest: 0x395a2c, grassBase: 0x41602a, grassTip: 0xa4c060, farLeaf: 0x6e9a46, snow: 0 },
  summer: { el: 54, az: 25, turbidity: 6, rayleigh: 1.2, mie: 0.005, sun: 0xffeccc, sunI: 3.6, hemiSky: 0xe4ecff, hemiGround: 0x5a6a34, hemiI: 1.0, fog: 0xd8dccc, fogD: 0.0005, env: 0.9, exposure: 0.58,
    lawn: 0x4a7a2a, lawnDry: 0x84883a, meadow: 0x8a8e42, gravel: 0xd8ccb2, soil: 0x4e3a28, forest: 0x2f4f26, grassBase: 0x526a2a, grassTip: 0xcab868, farLeaf: 0x4f7a32, snow: 0 },
  fall: { el: 24, az: 38, turbidity: 8, rayleigh: 2.2, mie: 0.006, sun: 0xffd9a8, sunI: 3.0, hemiSky: 0xe8dccc, hemiGround: 0x6a5a34, hemiI: 0.9, fog: 0xdac9ad, fogD: 0.0006, env: 0.85, exposure: 0.64,
    lawn: 0x657a36, lawnDry: 0x8a7a44, meadow: 0x9a8448, gravel: 0xcfc1a4, soil: 0x4a3524, forest: 0x6a4a26, grassBase: 0x6a5a30, grassTip: 0xc9a362, farLeaf: 0xb0652a, snow: 0 },
  winter: { el: 17, az: 34, turbidity: 3, rayleigh: 2.6, mie: 0.004, sun: 0xffe6cc, sunI: 2.6, hemiSky: 0xdfe8f6, hemiGround: 0x8a8f94, hemiI: 1.05, fog: 0xdbe2ea, fogD: 0.0005, env: 1.0, exposure: 0.62,
    lawn: 0x7f8a6c, lawnDry: 0x8f8f78, meadow: 0xa39a7e, gravel: 0xcfc7b8, soil: 0x4a3f36, forest: 0x4c5048, grassBase: 0x8a8060, grassTip: 0xd8d0b8, farLeaf: 0x7a6a58, snow: 0.85 },
};
/** By moonlight: the sky just past dusk, a cool moon, lamps and windows lit. */
const NIGHT: Partial<Look> = { el: -3.2, turbidity: 2, rayleigh: 3, sun: 0xa8bcff, sunI: 0.45, hemiSky: 0x3a4a78, hemiGround: 0x10141c, hemiI: 0.5, fog: 0x141c2e, fogD: 0.0007, env: 0.35, exposure: 0.95 };

const C = (h: number) => new THREE.Color(h);

type Placed = { group: THREE.Group; born: number; dying?: number; o: WorldObject; rot: number; bot?: Bot; only?: string[]; blooms?: THREE.Object3D[] };

export class WorldScene {
  private renderer: THREE.WebGPURenderer;
  private post: THREE.PostProcessing | null = null;
  private ready = false;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(42, 1, 0.2, 7000);
  private clock = new THREE.Clock();
  private resize: ResizeObserver;
  private sky: SkyMesh;
  private hemi: THREE.HemisphereLight;
  private sun: THREE.DirectionalLight;
  private ground: THREE.Mesh;
  private ghost: THREE.Mesh;
  private selRing: THREE.Mesh;
  private estate: Estate;
  private bots: Bot[] = [];
  private lampLights: THREE.PointLight[] = [];
  /** The bungalow's roofs and dormers, then its attic floor: lifted away as the camera comes close, to look in. */
  private roofs: THREE.Object3D[] = [];
  private attic: THREE.Object3D[] = [];
  private cut = 0;
  private forceCut: number | null = null;
  private meadowFlowers: THREE.Object3D;
  private bedBlooms: THREE.Object3D;
  private trees: THREE.Group[] = [];
  private objects = new Map<string, Placed>();
  private particles: THREE.Sprite | null = null;
  private particlePos: THREE.InstancedBufferAttribute | null = null;
  private particleVel: Float32Array | null = null;
  /** Where each firefly hovers, in the woods: x, y, z. */
  private fireflyHome: Float32Array | null = null;
  /** The lake: blue by day, from the season's water color; dark under the moon. */
  private lakeMat = Object.assign(waterMaterial(0, 0.05), { roughness: 0.12, clearcoat: 0.1, specularIntensity: 0.3 });
  private stars: THREE.Sprite;
  private smoke: THREE.Sprite;
  private smokePos: THREE.InstancedBufferAttribute;
  private theme: SeasonTheme | null = null;
  private night = false;
  private look: Look = { ...LOOKS.spring };
  private want: Look = { ...LOOKS.spring };
  private blend = 1;
  private envDirty = true;
  private lightDir = new THREE.Vector3(0, 1, 0);
  private envRT: THREE.RenderTarget | null = null;
  private pmrem: THREE.PMREMGenerator | null = null;
  private envSky: SkyMesh;
  private frames: number[] = [];
  private quality = 2;
  /** The view as the garden loads, turned 15 degrees west (toward -x) of where it was (0.3), and what the idle sway swings round */
  private static START_THETA = 0.3 + (15 * Math.PI) / 180;
  /** Its tilt (0 overhead, pi/2 level): about 15 degrees down, from about 12m up, rather than 19 (1.24) */
  private static START_PHI = 1.30;
  /** How far the view tilts up: past level (pi/2) by about 25 degrees, the camera low, looking up */
  private static MAX_PHI = 2.0;
  private orbit = { theta: WorldScene.START_THETA, phi: WorldScene.START_PHI, radius: 40, tx: 0, tz: 0, ty: 1.6 };
  private goal = { theta: WorldScene.START_THETA, phi: WorldScene.START_PHI, radius: 40, tx: 0, tz: 0, ty: 1.6 };
  /** The keys the episodes share (project/goals/world/keymap.js, in WorldSeasons Spring), and those held that move and look. */
  private keys: SharedKeys | null = null;
  private held = new Set<string>();
  /** T's fly-through: how far round its loop (0 to 1), and the way the camera faces, until a key, a drag or the wheel takes over. */
  private guide: { u: number; theta: number; t: number; from: { theta: number; phi: number; radius: number; tx: number; tz: number; ty: number } } | null = null;
  /** The idle tour sways across the south lawn, so the house and the vista stay in view. */
  private tourT = 0;
  private focusUntil = 0;
  private lastInput = 0;
  private drag: { x: number; y: number; moved: number; id: number } | null = null;
  private pointer = new THREE.Vector2();
  private ray = new THREE.Raycaster();
  private sparkles: { mesh: THREE.Mesh; born: number }[] = [];
  placing: WorldKind | null = null;
  tour = true;
  private selected: string | null = null;
  private moving: { id: string; dx: number; dz: number; pid: number } | null = null;
  private tap = { at: 0, key: "" };
  onSelect: (sel: { id: string; kind: WorldKind } | null) => void = () => {};
  onInfo: (sel: { id: string; kind: WorldKind } | null) => void = () => {};
  /** While placing, a tap on one of the same kind already in the garden stops placing, rather than adding another. */
  onStopPlacing: () => void = () => {};
  private infoTimer = 0;
  onMove: (id: string, patch: { x?: number; z?: number; r?: number }) => void = () => {};

  /** onPlace's more: Cmd (or Ctrl) was held, to keep placing more of the same; otherwise placing stops after one. */
  constructor(private host: HTMLElement, private onPlace: (x: number, z: number, more: boolean) => void) {
    this.renderer = new THREE.WebGPURenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.62;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const canvas = this.renderer.domElement;
    canvas.className = "ws-world-canvas";
    canvas.setAttribute("aria-label", "Your 3D garden. Drag to look around.");
    host.append(canvas);

    this.sky = new SkyMesh();
    this.sky.scale.setScalar(5000);
    (this.sky.material as THREE.NodeMaterial).fog = false;
    this.scene.add(this.sky);
    this.envSky = new SkyMesh();
    this.envSky.scale.setScalar(4000);
    this.scene.fog = new THREE.FogExp2(0xcad8e6, 0.00045);

    this.hemi = new THREE.HemisphereLight(0xd6e6ff, 0x5a6b3a, 1);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff2e0, 3);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    Object.assign(this.sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 160 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.05;
    this.scene.add(this.sun, this.sun.target);

    const ground = makeGround();
    this.ground = ground.near;
    this.scene.add(ground.near, ground.far, makeMountains());
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), this.lakeMat);
    lake.rotation.x = -Math.PI / 2;
    lake.position.y = LAKE_Y;
    lake.receiveShadow = true;
    this.scene.add(lake);

    this.estate = buildEstate();
    this.scene.add(this.estate.group);
    const beds = bedPlanting();
    this.bedBlooms = beds.blooms;
    this.scene.add(beds.shrubs, beds.blooms);
    const wild = meadow();
    this.meadowFlowers = wild.wild;
    this.scene.add(wild.leaves, wild.wild, farForest());
    this.roofs = this.estate.home.cutaway;
    this.attic = this.estate.home.attic;
    for (const t of treePlan()) {
      const tree = t.type === "cypress" || t.type === "spruce" || t.type === "yew" ? conifer(t.type, t.seed, t.size) : broadleaf(t.type, t.seed, t.size);
      tree.position.set(t.x, heightAt(t.x, t.z) - 0.05, t.z);
      tree.rotation.y = t.seed;
      this.scene.add(tree);
      this.trees.push(tree);
    }

    // The bots, kept off the house, the garage's walls, the patio table, the pond and the stream's deep middle.
    const H = HOUSE, G = GARAGE;
    const ok = (x: number, z: number) => {
      if (Math.hypot(x, z - 2) > REACH + 2) return false;
      if (Math.abs(x - H.x) < H.w / 2 + 0.8 && z > H.z - H.d / 2 - 0.8 && z < H.front + PORCH + 0.6) return false;
      if (x > BACK_PORCH.x0 - 0.8 && x < BACK_PORCH.x1 + 1.8 && z > H.z - H.d / 2 - BACK_PORCH.d - 0.8 && z < H.z - H.d / 2) return false;
      if (Math.abs(x - G.x) < G.w / 2 + 0.5 && z > G.z - G.d / 2 - 0.5 && z < G.z + G.d / 2 - 1.2) return false;
      if (Math.hypot(x - PATIO.x, z - PATIO.z) < 1.6 || Math.hypot(x - POND.x, z - POND.z) < POND.r) return false;
      if (TOWERS.some((t) => Math.hypot(x - t.x, z - t.z) < 1.6)) return false;
      if (BEDS.some(([x0, x1, z0, z1]) => x > x0 - 0.2 && x < x1 + 0.2 && z > z0 - 0.2 && z < z1 + 0.2)) return false;
      return true;
    };
    this.bots = fleet((x, z) => ok(x, z) && lineDist(x, z, STREAM) > 0.35 && lineDist(x, z, OUTFLOW) > 0.35 && lineDist(x, z, DRIVE) > 1.4 && roadDist(x, z) > 4, this.estate.home.perch, this.estate.home.pads);
    for (const b of this.bots) this.scene.add(b.root);

    // Warm lights from the lamps along the walk, lit at night.
    for (const p of this.estate.lamps.filter((_, i) => i % 2 === 0).slice(0, 4)) {
      const l = new THREE.PointLight(0xffc27a, 0, 10, 2);
      l.position.copy(p);
      this.scene.add(l);
      this.lampLights.push(l);
    }
    // And from the rooms: lit windows at night, the attic bedrooms' dormers among them.
    for (const p of this.estate.home.roomLights) {
      const l = new THREE.PointLight(0xffd29a, 0, 9, 2);
      l.position.copy(p);
      this.scene.add(l);
      this.lampLights.push(l);
    }

    // Stars, shown at night.
    const sN = 1400;
    const sPos = new Float32Array(sN * 3), sCol = new Float32Array(sN * 3);
    for (let i = 0; i < sN; i++) {
      const az = Math.random() * Math.PI * 2, el = Math.asin(0.05 + Math.random() * 0.95);
      sPos.set([Math.cos(el) * Math.cos(az) * 3000, Math.sin(el) * 3000, Math.cos(el) * Math.sin(az) * 3000], i * 3);
      const b = 0.5 + Math.random() * 0.5;
      sCol.set([b, b * 0.97, b * (Math.random() < 0.2 ? 0.82 : 1)], i * 3);
    }
    this.stars = this.sprites(new THREE.InstancedBufferAttribute(sPos, 3), new THREE.InstancedBufferAttribute(sCol, 3), 2.4, false, THREE.AdditiveBlending);
    (this.stars.material as unknown as THREE.NodeMaterial).fog = false;
    this.stars.visible = false;
    this.scene.add(this.stars);
    // Chimney smoke, in fall and winter.
    this.smokePos = new THREE.InstancedBufferAttribute(new Float32Array(40 * 3), 3);
    this.smokePos.setUsage(THREE.DynamicDrawUsage);
    // Soft puffs a few meters across, faint enough that overlapping ones read as a thin plume.
    this.smoke = this.sprites(this.smokePos, new THREE.InstancedBufferAttribute(new Float32Array(40 * 3).fill(0.78), 3), 8, true, THREE.NormalBlending, true, 0.12);
    this.scene.add(this.smoke);

    this.ghost = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    this.ghost.rotation.x = -Math.PI / 2;
    this.ghost.visible = false;
    this.scene.add(this.ghost);
    this.selRing = new THREE.Mesh(new THREE.RingGeometry(1, 1.12, 56), new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.95, depthWrite: false }));
    this.selRing.rotation.x = -Math.PI / 2;
    this.selRing.visible = false;
    this.scene.add(this.selRing);

    canvas.addEventListener("pointerdown", this.down);
    canvas.addEventListener("pointermove", this.move);
    canvas.addEventListener("pointerup", this.up);
    canvas.addEventListener("pointercancel", this.up);
    canvas.addEventListener("pointerleave", () => (this.ghost.visible = false));
    canvas.addEventListener("wheel", this.wheel, { passive: false });
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(host);
    this.fit();
    this.renderer.init().then(() => {
      this.setupPost();
      this.pmrem = new THREE.PMREMGenerator(this.renderer);
      this.ready = true;
        this.renderer.setAnimationLoop(this.loop);
    }).catch((e: unknown) => console.warn("WorldSeasons: the 3D garden couldn't start", e));
  }

  /** Points drawn as camera-facing sprites (WebGPU draws real points only one pixel wide). */
  private sprites(pos: THREE.InstancedBufferAttribute, col: THREE.InstancedBufferAttribute, size: number, attenuate: boolean, blending: THREE.Blending, dynamic = false, opacity = 1) {
    const m = new THREE.PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: attenuate, blending });
    const at = dynamic ? instancedDynamicBufferAttribute(pos) : instancedBufferAttribute(pos);
    m.positionNode = at;
    m.colorNode = vec4(instancedBufferAttribute(col), 1).mul(texture(TEX.dot()));
    // A petal or flake drifting past the lens would fill the screen as a white blur: fade those out.
    if (attenuate) m.opacityNode = smoothstep(2.5, 9, at.distance(cameraPosition)).mul(opacity);
    m.sizeNode = float(size);
    const s = new THREE.Sprite(m);
    s.count = pos.count;
    s.frustumCulled = false;
    return s;
  }

  /** A gentle bloom on what glows: lamps, lit windows, the condensers and the bots' lights. */
  private setupPost() {
    const post = new THREE.PostProcessing(this.renderer);
    const color = pass(this.scene, this.camera).getTextureNode("output");
    post.outputNode = color.add(bloom(color, 0.16, 0.3, 1.15));
    this.post = post;
  }

  /** On a slow screen, step down: first resolution and the bloom, then the shadows' detail. */
  private govern(ms: number) {
    this.frames.push(ms);
    if (this.frames.length < 90) return;
    const avg = this.frames.reduce((a, b) => a + b, 0) / this.frames.length;
    this.frames = [];
    if (avg > 30 && this.quality === 2) {
      this.quality = 1;
      this.post = null;
      this.renderer.setPixelRatio(1);
      this.fit();
    } else if (avg > 40 && this.quality === 1) {
      this.quality = 0;
      this.sun.shadow.mapSize.set(1024, 1024);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  private updateEnv() {
    if (!this.pmrem) return;
    const env = new THREE.Scene();
    for (const k of ["turbidity", "rayleigh", "mieCoefficient", "mieDirectionalG"] as const) (this.envSky[k] as { value: number }).value = (this.sky[k] as { value: number }).value;
    this.envSky.sunPosition.value.copy(this.sky.sunPosition.value);
    env.add(this.envSky);
    this.envRT?.dispose();
    this.envRT = this.pmrem.fromScene(env, 0.02);
    this.scene.environment = this.envRT.texture;
    env.remove(this.envSky);
    this.envDirty = false;
  }

  // ---------- placed things ----------

  private build(o: WorldObject): Placed {
    const r = rng(o.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0));
    const g = new THREE.Group();
    const p: Placed = { group: g, born: 0, o, rot: o.r };
    switch (o.kind) {
      case "tree": g.add(broadleaf((["oak", "maple", "cherry", "birch", "magnolia"] as TreeType[])[Math.floor(r() * 5)], Math.floor(r() * 1000), 0.7)); break;
      case "pine": g.add(conifer(r() < 0.5 ? "spruce" : "cypress", Math.floor(r() * 1000), 0.6)); break;
      case "flowers": {
        const b = new Batch();
        b.add(new THREE.TorusGeometry(1.05, 0.13, 8, 40), MAT.stone(), M(0, 0.06, 0, Math.PI / 2, 0, 0), 2);
        b.add(new THREE.CylinderGeometry(1, 1, 0.12, 32), MAT.soil(), M(0, 0.05, 0));
        g.add(b.build());
        const leaves = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.22, 1), HEDGE, 9);
        const blooms = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.07, 1), new THREE.MeshStandardMaterial({ roughness: 0.6 }), 36);
        const m = new THREE.Matrix4(), c = new THREE.Color();
        const pal = [0xc8243a, 0xf3c3cf, 0xf5ead8, 0x9a6fc4, 0xf2b630];
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2, d = i ? 0.6 : 0;
          m.compose(new THREE.Vector3(Math.cos(a) * d, 0.3, Math.sin(a) * d), new THREE.Quaternion(), new THREE.Vector3(1, 0.85, 1));
          leaves.setMatrixAt(i, m);
          for (let k = 0; k < 4; k++) {
            m.makeTranslation(Math.cos(a) * d + (r() - 0.5) * 0.35, 0.42 + r() * 0.15, Math.sin(a) * d + (r() - 0.5) * 0.35);
            blooms.setMatrixAt(i * 4 + k, m);
            blooms.setColorAt(i * 4 + k, c.setHex(pal[(i + k) % pal.length]));
          }
        }
        g.add(leaves, blooms);
        p.blooms = [blooms];
        break;
      }
      case "sunflower": {
        const stem = new THREE.MeshStandardMaterial({ color: 0x4f7a2a, roughness: 0.8 });
        const centre = new THREE.MeshStandardMaterial({ color: 0x3a2412, roughness: 0.9 });
        const petals = new THREE.MeshStandardMaterial({ color: 0xf2b81a, roughness: 0.6 });
        const heads = new THREE.Group();
        for (let i = 0; i < 5; i++) {
          const a = r() * 6.28, d = r() * 0.6, h = 1.6 + r() * 0.7;
          const x = Math.cos(a) * d, z = Math.sin(a) * d;
          const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, h, 6), stem);
          s.position.set(x, h / 2, z);
          const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6), stem);
          leaf.scale.set(1.4, 0.15, 0.8);
          leaf.position.set(x + 0.12, h * 0.5, z);
          const head = new THREE.Group();
          head.add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 20), centre));
          const ring = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.08, 4, 18), petals);
          ring.rotation.x = Math.PI / 2;
          ring.scale.z = 0.3;
          head.add(ring);
          head.position.set(x, h, z);
          head.rotation.x = 1.1;
          g.add(s, leaf);
          heads.add(head);
        }
        g.add(heads);
        p.blooms = [heads];
        break;
      }
      case "bench": g.add(bench()); break;
      case "lamp": g.add(lamp()); break;
      case "birdbath": g.add(birdbath()); break;
      case "pond": g.add(pond(Math.floor(r() * 100))); break;
      case "fountain": g.add(fountain(0.55)); break;
      case "trampoline": g.add(trampoline()); break;
      case "cabin": g.add(summerhouse(Math.floor(r() * 100))); break;
      case "waterair": g.add(waterStand()); break;
      case "pumpkin": {
        const orange = new THREE.MeshStandardMaterial({ color: 0xd9731f, roughness: 0.55 });
        const stemM = new THREE.MeshStandardMaterial({ color: 0x5a5a2a, roughness: 0.9 });
        for (let i = 0; i < 3; i++) {
          const s = 0.8 + r() * 0.5;
          const pg = new THREE.Group();
          const body = new THREE.Mesh(lathe(Array.from({ length: 9 }, (_, k) => { const t = k / 8; return [Math.sin(t * Math.PI) * 0.38, t * 0.5] as const; }), 20), orange);
          body.scale.set(1, 1, 1);
          const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.16, 6), stemM);
          st.position.y = 0.55;
          pg.add(body, st);
          pg.scale.setScalar(s);
          pg.position.set((r() - 0.5) * 1.3, 0, (r() - 0.5) * 1.3);
          g.add(pg);
        }
        p.only = ["fall"];
        break;
      }
      case "snowman": {
        const white = MAT.snow();
        [0.62, 0.46, 0.32].reduce((y, rad) => {
          const b = new THREE.Mesh(new THREE.SphereGeometry(rad, 28, 18), white);
          b.position.y = y + rad;
          g.add(b);
          return y + rad * 1.75;
        }, 0);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xe0701e }));
        nose.rotation.x = Math.PI / 2;
        nose.position.set(0, 2.1, 0.33);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.36, 20), new THREE.MeshStandardMaterial({ color: 0x1c1c1f, roughness: 0.6 }));
        hat.position.y = 2.55;
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.08, 8, 24), new THREE.MeshStandardMaterial({ color: 0x8e2430, roughness: 0.9 }));
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 1.72;
        g.add(nose, hat, scarf);
        p.only = ["winter"];
        break;
      }
      case "bot": {
        const kind = (botKind(o.variant ?? "")?.id ?? "tortoise") as BotKind;
        const bot = new Bot(kind, { x: 0, z: 0, r: kind === "hummingbird" || kind === "owl" ? 3.5 : 2.4 }, () => true);
        g.add(bot.root);
        p.bot = bot;
        break;
      }
      case "cup": {
        const color = new THREE.Color(o.color ?? "#a8754a");
        const paper = new THREE.MeshPhysicalMaterial({ color: 0xfbfaf6, roughness: 0.45, clearcoat: 0.4 });
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.62, 28), paper);
        cup.position.y = 0.31;
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.145, 0.22, 28), new THREE.MeshStandardMaterial({ color, roughness: 0.7 }));
        sleeve.position.y = 0.3;
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.18, 0.05, 28), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 }));
        lid.position.y = 0.64;
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.6, clearcoat: 1 }));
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
    shadow(g);
    return p;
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
      const placed = this.build(o);
      const group = placed.group;
      const onTable = o.kind === "cup";
      group.position.set(o.x, onTable ? heightAt(PATIO.x, PATIO.z) + 0.98 : heightAt(o.x, o.z), o.z);
      group.rotation.y = onTable ? 0 : o.r;
      group.userData.base = group.scale.x;
      group.userData.wid = o.id;
      group.scale.setScalar(0.001);
      this.scene.add(group);
      const fresh = Date.now() - o.at < 4000;
      placed.born = fresh ? performance.now() : performance.now() - 5000;
      this.objects.set(o.id, placed);
      this.applyOnly(placed);
      if (fresh) this.sparkle(group.position);
    }
  }

  private applyOnly(p: Placed) {
    const id = this.theme?.id ?? "spring";
    if (p.only) p.group.visible = p.only.includes(id);
    for (const b of p.blooms ?? []) b.visible = id === "spring" || id === "summer";
  }

  private sparkle(at: THREE.Vector3) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.05, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, depthWrite: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.copy(at).add(new THREE.Vector3(0, 0.15, 0));
    this.scene.add(ring);
    this.sparkles.push({ mesh: ring, born: performance.now() });
  }

  // ---------- seasons ----------

  setSeason(theme: SeasonTheme, instant = false, night = this.night) {
    this.night = night;
    const first = !this.theme;
    this.theme = theme;
    this.want = { ...LOOKS[theme.id] ?? LOOKS.spring, ...(night ? NIGHT : {}) };
    if (night) this.want.snow = LOOKS[theme.id]?.snow ?? 0;
    this.blend = instant || first ? 1 : 0;
    if (instant || first) this.look = { ...this.want };
    this.applyLook(1);
    const fol = FOLIAGE_SEASON[theme.id] ?? FOLIAGE_SEASON.spring;
    for (const [t, m] of Object.entries(FOLIAGE)) m.userData.want = C(fol[t as TreeType] ?? 0x4f7a32);
    if (instant || first) for (const m of Object.values(FOLIAGE)) m.color.copy(m.userData.want as THREE.Color);
    const bare = theme.world.bare;
    const leafy = (o: THREE.Object3D) => { const l = o.getObjectByName("leaves"); const t = o.userData.type as TreeType; if (l) l.visible = !(bare && t !== "conifer" && t !== "shrub"); };
    for (const t of this.trees) leafy(t);
    for (const p of this.objects.values()) { p.group.traverse((o) => { if (o.userData.type) leafy(o); }); this.applyOnly(p); }
    const blooming = theme.id === "spring" || theme.id === "summer";
    // The lake: by day, the season's water deepened toward a clear lake blue; by moonlight, the season's night water.
    // Its sky reflection is kept soft (specularIntensity), or seen across the valley it reads as gray.
    const lake = night ? C(theme.world.water).multiplyScalar(0.55) : C(theme.world.water).lerp(C(0x1e6fb4), 0.6);
    this.lakeMat.color.copy(lake);
    this.lakeMat.emissive.copy(night ? C(0) : lake.clone().multiplyScalar(0.55));
    this.meadowFlowers.visible = blooming;
    this.bedBlooms.visible = blooming;
    for (const b of this.estate.blooms) b.visible = blooming;
    if (this.estate.umbrella) this.estate.umbrella.visible = blooming;
    windowMat().emissiveIntensity = night ? 2.4 : theme.id === "winter" ? 0.5 : theme.id === "fall" ? 0.3 : 0.05;
    GLASS().emissiveIntensity = night ? 0.5 : 0;
    GLOW.emissiveIntensity = night ? 3.2 : 0.15;
    CONDENSE.emissiveIntensity = night ? 2.6 : 1.2;
    MAT.accent().emissiveIntensity = night ? 2.4 : 1.2;
    for (const l of this.lampLights) l.intensity = night ? 7 : 0;
    this.makeParticles(theme);
    this.envDirty = true;
  }

  /** The contrast (Settings), 0.5 to 1.5, 1 as the seasons are set: how much of the sky's soft light fills the shadows, from
   *  twice as much (softer) to none, the deeper shadows of the moment the garden loads, before that light is made. */
  private contrast = 1;
  private fill() { return Math.max(0, Math.min(2, 3 - 2 * this.contrast)); }
  setContrast(c: number) {
    this.contrast = Math.max(0.5, Math.min(1.5, c));
    this.scene.environmentIntensity = this.look.env * this.fill();
  }

  /** Moves the light and colors toward the season's, by k (1 = all the way). */
  private applyLook(k: number) {
    const a = this.look, b = this.want;
    for (const key of Object.keys(b) as (keyof Look)[]) {
      const v = b[key];
      if (["sun", "hemiSky", "hemiGround", "fog", "lawn", "lawnDry", "meadow", "gravel", "soil", "forest", "grassBase", "grassTip", "farLeaf"].includes(key)) {
        a[key] = C(a[key]).lerp(C(v), k).getHex();
      } else a[key] = a[key] + (v - a[key]) * k;
    }
    const L = this.look;
    const el = THREE.MathUtils.degToRad(L.el), az = THREE.MathUtils.degToRad(L.az);
    const dir = new THREE.Vector3(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    this.sky.sunPosition.value.copy(dir);
    this.sky.turbidity.value = L.turbidity;
    this.sky.rayleigh.value = L.rayleigh;
    this.sky.mieCoefficient.value = L.mie;
    this.sky.mieDirectionalG.value = 0.82;
    // At night the light comes from the moon, high in the opposite sky.
    this.lightDir.copy(this.night ? new THREE.Vector3(-0.4, 0.75, -0.5).normalize() : dir);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.lightDir, 70);
    this.sun.color.setHex(L.sun);
    this.sun.intensity = Math.max(0, L.sunI);
    this.hemi.color.setHex(L.hemiSky);
    this.hemi.groundColor.setHex(L.hemiGround);
    this.hemi.intensity = L.hemiI;
    const fog = this.scene.fog as THREE.FogExp2;
    fog.color.setHex(L.fog);
    fog.density = L.fogD;
    this.scene.environmentIntensity = L.env * this.fill();
    this.renderer.toneMappingExposure = L.exposure;
    const gc = groundColors;
    gc.lawn.value.setHex(L.lawn);
    gc.lawnDry.value.setHex(L.lawnDry);
    gc.meadow.value.setHex(L.meadow);
    gc.gravel.value.setHex(L.gravel);
    gc.soil.value.setHex(L.soil);
    gc.forest.value.setHex(L.forest);
    gc.snow.value = L.snow;
    farLeaf.color.setHex(L.farLeaf);
    this.stars.visible = this.night;
  }

  private makeParticles(theme: SeasonTheme) {
    if (this.particles) {
      this.scene.remove(this.particles);
      (this.particles.material as THREE.Material).dispose();
    }
    const p = theme.world.particles;
    const n = p.count;
    const pos = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    pos.setUsage(THREE.DynamicDrawUsage);
    const col = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.particleVel = new Float32Array(n * 2);
    const c = new THREE.Color();
    // Fireflies keep to the woods: each hovers low among the trees past the lawn, never up in the sky.
    const woods = p.glow ? this.trees.filter((t) => Math.hypot(t.position.x - HOUSE.x, t.position.z - HOUSE.z) > 14 && Math.hypot(t.position.x, t.position.z) < 70) : [];
    this.fireflyHome = woods.length ? new Float32Array(n * 3) : null;
    for (let i = 0; i < n; i++) {
      if (this.fireflyHome) {
        const t = woods[Math.floor(Math.random() * woods.length)].position, a = Math.random() * Math.PI * 2, d = 1 + Math.random() * 4.5;
        const x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d, y = heightAt(x, z) + 0.4 + Math.random() * 2.6;
        this.fireflyHome.set([x, y, z], i * 3);
        pos.setXYZ(i, x, y, z);
      } else pos.setXYZ(i, (Math.random() - 0.5) * 60, Math.random() * 24, (Math.random() - 0.5) * 60);
      // Unlit, petals and leaves would show as bright dots against the night: by moonlight they're dim.
      c.setHex(p.colors[i % p.colors.length]).multiplyScalar(this.night && !p.glow ? 0.09 : 1);
      col.setXYZ(i, c.r, c.g, c.b);
      this.particleVel[i * 2] = 0.6 + Math.random() * 0.8;
      this.particleVel[i * 2 + 1] = Math.random() * Math.PI * 2;
    }
    this.particlePos = pos;
    this.particles = this.sprites(pos, col, p.size * (p.glow ? 2.2 : 4.5), true, p.glow ? THREE.AdditiveBlending : THREE.NormalBlending, true);
    (this.particles.material as THREE.Material).opacity = p.glow ? 0.8 : 0.85;
    this.scene.add(this.particles);
  }

  // ---------- camera and input ----------

  focus(x: number, z: number) {
    const away = Math.hypot(x - HOUSE.x, z - HOUSE.z) > 1 ? Math.atan2(x - HOUSE.x, z - HOUSE.z) : this.goal.theta;
    let theta = away;
    while (theta - this.orbit.theta > Math.PI) theta -= Math.PI * 2;
    while (theta - this.orbit.theta < -Math.PI) theta += Math.PI * 2;
    this.goal.tx = x;
    this.goal.tz = z;
    this.goal.ty = 1.6;
    this.goal.radius = 11;
    this.goal.phi = 1.1;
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
    this.stopGuide();
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    this.lastInput = performance.now();
  };

  private move = (e: PointerEvent) => {
    if (this.moving && this.moving.pid === e.pointerId) {
      const hit = this.hit(e);
      if (hit) {
        // Anywhere on the ground near the estate (its 240 m square), kept just inside its edge.
        const x = Math.max(-118, Math.min(118, hit.x + this.moving.dx));
        const z = Math.max(-118, Math.min(118, hit.z + this.moving.dz));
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
      this.goal.phi = Math.max(0.5, Math.min(WorldScene.MAX_PHI, this.goal.phi - dy * 0.004));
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
      // Tapping one of the kind being placed stops placing; anything else in the way (a tree between the camera and the
      // ground) doesn't, and the new one goes where the ground was tapped.
      const id = this.pick(e);
      if (id && this.objects.get(id)?.o.kind === this.placing) { this.onStopPlacing(); return; }
      const hit = this.hit(e);
      if (hit) this.onPlace(hit.x, hit.z, e.metaKey || e.ctrlKey);
    } else if (d && d.moved < 8) {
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

  private pick(e: PointerEvent): string | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
    const groups = [...this.objects.values()].filter((ob) => !ob.dying && ob.o.kind !== "cup").map((ob) => ob.group);
    for (const h of this.ray.intersectObjects(groups, true)) {
      // Rays hit hidden meshes too (things out of season, a bot away from its spot): skip those.
      let n: THREE.Object3D | null = h.object, shown = true;
      while (n && !n.userData.wid) { shown &&= n.visible; n = n.parent; }
      if (n && shown && n.visible) return n.userData.wid as string;
    }
    return null;
  }

  select(id: string | null) {
    const ob = id ? this.objects.get(id) : undefined;
    this.selected = ob ? id : null;
    this.moving = null;
    this.selRing.visible = !!ob;
    if (ob) {
      const size = new THREE.Box3().setFromObject(ob.group).getSize(new THREE.Vector3());
      this.selRing.scale.setScalar(Math.min(6, Math.max(size.x, size.z) / 2 + 0.4));
      this.lastInput = performance.now();
    }
    this.renderer.domElement.style.cursor = this.placing ? "copy" : "grab";
    this.onSelect(ob ? { id: id!, kind: ob.o.kind } : null);
  }

  rotateSelected(step: number) {
    const ob = this.selected ? this.objects.get(this.selected) : undefined;
    if (!ob) return;
    ob.rot += step;
    this.onMove(this.selected!, { r: ob.rot });
    this.lastInput = performance.now();
  }

  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    this.stopGuide();
    this.goal.radius = Math.max(9, Math.min(95, this.goal.radius * (1 + Math.sign(e.deltaY) * 0.08)));
    this.lastInput = performance.now();
  };

  /** Where on the ground a pointer is: anywhere on the near ground around the estate, not only the garden. */
  private hit(e: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.pointer, this.camera);
    const h = this.ray.intersectObject(this.ground)[0];
    if (!h) return null;
    return { x: h.point.x, z: h.point.z };
  }

  setPlacing(kind: WorldKind | null) {
    if (kind && this.selected) this.select(null);
    this.placing = kind;
    this.ghost.visible = false;
    this.renderer.domElement.style.cursor = kind ? "copy" : "grab";
  }

  /** A close-up picture of one placed thing, from three-quarters in front and a little above, framed to fit. */
  closeUp(id: string, w = 720, h = 450): string | null {
    const ob = this.objects.get(id);
    if (!ob || !this.ready) return null;
    const box = new THREE.Box3().setFromObject(ob.group);
    const center = box.getCenter(new THREE.Vector3());
    const radius = Math.max(0.7, box.getSize(new THREE.Vector3()).length() / 2);
    const src = this.renderer.domElement;
    const aspect = src.width / src.height;
    const cropW = aspect > w / h ? src.height * (w / h) : src.width;
    const cropH = aspect > w / h ? src.height : src.width / (w / h);
    const fov = 34;
    const halfV = Math.atan(Math.tan((fov * Math.PI) / 360) * (cropH / src.height));
    const halfH = Math.atan(Math.tan((fov * Math.PI) / 360) * aspect * (cropW / src.width));
    const dist = (radius / Math.sin(Math.min(halfV, halfH))) * 0.7;
    const cam = new THREE.PerspectiveCamera(fov, aspect, 0.1, 7000);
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
    try {
      return cv.toDataURL("image/jpeg", 0.86);
    } catch {
      return null;
    }
  }

  snapshot(): string | null {
    if (!this.ready) return null;
    this.draw();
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
    this.camera.fov = w / h < 1 ? 55 : 42;
    this.camera.updateProjectionMatrix();
  }

  private draw() {
    if (this.post) this.post.render();
    else this.renderer.render(this.scene, this.camera);
  }

  private loop = () => {
    if (document.hidden) return;
    const dt = Math.min(0.05, this.clock.getDelta());
    const now = performance.now();
    const time = now / 1000;

    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt * 0.9);
      this.applyLook(0.08);
      for (const m of Object.values(FOLIAGE)) if (m.userData.want) m.color.lerp(m.userData.want as THREE.Color, 0.08);
      if (this.blend >= 1) {
        this.look = { ...this.want };
        this.applyLook(1);
        for (const m of Object.values(FOLIAGE)) if (m.userData.want) m.color.copy(m.userData.want as THREE.Color);
        this.envDirty = true;
      }
    }
    if (this.envDirty && this.blend >= 1) this.updateEnv();

    this.steer(dt, now);
    if (this.guide) this.fly(dt, now);
    if (now > this.focusUntil && this.focusUntil !== 0) {
      this.focusUntil = 0;
      this.forceCut = null;
      this.goal.tx = 0;
      this.goal.tz = 0;
      this.goal.ty = 1.6;
      this.goal.radius = 40;
      this.goal.phi = WorldScene.START_PHI;
    }
    if (this.tour && !this.drag && !this.selected && this.focusUntil === 0 && now - this.lastInput > 5000) {
      this.tourT += dt * 0.045;
      let aim = WorldScene.START_THETA + Math.sin(this.tourT) * 0.9;
      while (aim - this.goal.theta > Math.PI) aim -= Math.PI * 2;
      while (aim - this.goal.theta < -Math.PI) aim += Math.PI * 2;
      this.goal.theta += (aim - this.goal.theta) * Math.min(1, dt * 0.25);
    }
    const o = this.orbit;
    const k = 1 - Math.pow(0.02, dt);
    o.theta += (this.goal.theta - o.theta) * k;
    o.phi += (this.goal.phi - o.phi) * k;
    o.radius += (this.goal.radius - o.radius) * k;
    o.tx += (this.goal.tx - o.tx) * k;
    o.tz += (this.goal.tz - o.tz) * k;
    o.ty += (this.goal.ty - o.ty) * k;
    const cx = o.tx + o.radius * Math.sin(o.phi) * Math.sin(o.theta), cz = o.tz + o.radius * Math.sin(o.phi) * Math.cos(o.theta);
    // Never below the ground: 1.6 m above it looking down, coming down to 0.6 m as the view tilts past level. Tilted up
    // (phi past pi/2), the camera stays low and keeps its angle, looking up (under the porch's roof, into the trees).
    const want = o.ty + o.radius * Math.cos(o.phi);
    const cy = Math.max(want, heightAt(cx, cz) + 1.6 - smooth(1.3, 1.6, o.phi));
    this.camera.position.set(cx, cy, cz);
    this.camera.lookAt(o.tx, o.ty + (cy - want) * smooth(1.45, 1.7, o.phi), o.tz);
    // Close in on the bungalow, the roofs and dormers lift away to show the attic bedrooms; closer still, the attic too.
    const toHouse = Math.hypot(cx - HOUSE.x, cz - HOUSE.z) - 4;
    // Not while looking level or up, from low: the roofs stay, to be seen from under.
    const cut = this.forceCut ?? (o.phi < 1.5 && Math.hypot(o.tx - HOUSE.x, o.tz - HOUSE.z) < 9 ? (o.radius < 11 || toHouse < 6 ? 2 : o.radius < 16 || toHouse < 10 ? 1 : 0) : 0);
    if (cut !== this.cut) {
      this.cut = cut;
      for (const r of this.roofs) r.visible = cut < 1;
      for (const a of this.attic) a.visible = cut < 2;
    }
    // The sun's shadows follow what's in view.
    this.sun.target.position.set(o.tx * 0.6, 0, o.tz * 0.6);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.lightDir, 70);

    for (const b of this.bots) b.update(dt, time, this.night);
    for (const m of this.estate.home.movers) m.tick(dt);
    for (const f of this.estate.fins) f.rotation.y += dt * 0.35;
    for (const j of this.estate.jets) j.scale.y = 1 + Math.sin(time * 7 + j.id) * 0.06;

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
      ob.bot?.update(dt, time, this.night, ob.group);
      ob.group.traverse((c) => {
        if (c.name === "duck") { c.position.set(Math.cos(time * 0.4) * 1.1, 0.12, Math.sin(time * 0.4) * 1.1); c.rotation.y = -time * 0.4 - Math.PI / 2; }
        else if (c.name === "bird") c.rotation.y = Math.sin(time * 1.7) * 0.6;
        else if (c.name === "fins") c.rotation.y += dt * 0.35;
        else if (c.name === "jet") c.scale.y = 1 + Math.sin(time * 7) * 0.06;
        else if (c.name === "halo") {
          const m = (c as THREE.Mesh).material as THREE.MeshBasicMaterial;
          m.opacity = Math.max(0, 0.85 * (1 - (now - ob.born) / 7000)) * (0.6 + 0.4 * Math.sin(time * 5));
          c.scale.setScalar(1 + 0.15 * Math.sin(time * 5));
        }
      });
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

    if (this.particlePos && this.particleVel && this.theme) {
      const p = this.theme.world.particles;
      const arr = this.particlePos.array as Float32Array, home = this.fireflyHome;
      for (let i = 0; home && i < this.particlePos.count; i++) {
        // A firefly drifts slowly round its spot in the woods.
        const ph = this.particleVel[i * 2 + 1], v = this.particleVel[i * 2];
        arr[i * 3] = home[i * 3] + Math.sin(time * 0.35 * v + ph) * 0.9;
        arr[i * 3 + 1] = home[i * 3 + 1] + Math.sin(time * 0.6 * v + ph * 2) * 0.35;
        arr[i * 3 + 2] = home[i * 3 + 2] + Math.cos(time * 0.3 * v + ph * 1.3) * 0.9;
      }
      for (let i = 0; !home && i < this.particlePos.count; i++) {
        const v = this.particleVel[i * 2], ph = this.particleVel[i * 2 + 1];
        arr[i * 3] += Math.sin(time * 0.7 + ph) * p.drift * dt;
        arr[i * 3 + 1] -= p.fall * v * dt;
        arr[i * 3 + 2] += Math.cos(time * 0.5 + ph) * p.drift * 0.6 * dt;
        if (arr[i * 3 + 1] < -0.5) arr[i * 3 + 1] = 24;
        if (arr[i * 3 + 1] > 24) arr[i * 3 + 1] = 0;
      }
      this.particlePos.needsUpdate = true;
    }

    // Wood smoke on fall and winter days; none at night, where lit puffs read as a glowing ball.
    const smoky = (this.theme?.id === "winter" || this.theme?.id === "fall") && !this.night;
    this.smoke.visible = smoky;
    if (smoky) {
      const arr = this.smokePos.array as Float32Array;
      const ch = this.estate.chimneys;
      for (let i = 0; i < 40; i++) {
        const c = ch[i % ch.length];
        const t = (time * 0.18 + i / 40 + (i % 2) * 0.37) % 1;
        arr[i * 3] = c[0] + Math.sin(t * 6 + i) * 0.3 + t * 2.2;
        arr[i * 3 + 1] = c[1] + t * 6;
        arr[i * 3 + 2] = c[2] + Math.cos(t * 5 + i) * 0.25;
      }
      this.smokePos.needsUpdate = true;
    }

    this.draw();
    this.govern(dt * 1000);
  };

  /** Where the camera is, and which way it faces as the shared floorplan draws it (yaw 0 is north, -z; turning east is +). */
  pose(): [number, number, number, number] {
    const p = this.camera.position, o = this.orbit;
    return [p.x, p.y, p.z, Math.atan2(o.tx - p.x, -(o.tz - p.z))];
  }

  /** Flies to a view of a place (instant jumps there), held for a while before the camera drifts back to the whole garden. */
  view(v: View, instant = false, hold = 30000) {
    this.goal.tx = v.x;
    this.goal.tz = v.z;
    this.goal.ty = v.y ?? 1.6;
    this.goal.radius = v.radius ?? 14;
    this.goal.phi = v.phi ?? 1.0;
    if (v.theta != null) this.goal.theta = v.theta;
    this.forceCut = v.cut ?? null;
    this.focusUntil = performance.now() + hold;
    this.lastInput = performance.now();
    if (instant) Object.assign(this.orbit, this.goal);
  }

  /** The keys the episodes share: the arrow keys move, W A S D turn and tilt (or swapped, with Z), Q and E go down and up,
   *  Shift faster, as SceneNav does in the episodes (project/goals/world/scene-nav.js), on the garden's orbiting camera. */
  useKeys(k: SharedKeys) {
    if (this.keys) return;
    this.keys = k;
    const { move, look } = k.map, codes = new Set([...Object.values(move), ...Object.values(look)]);
    const own = (e: KeyboardEvent) => e.metaKey || e.ctrlKey || e.altKey || !!(e.target as Element | null)?.closest?.("input, select, textarea, [contenteditable], [role=slider], [role=tablist], #worldPanel");
    const down = (e: KeyboardEvent) => {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") { this.held.add(e.code); return; }
      if (!codes.has(e.code) || own(e) || !this.renderer.domElement.isConnected) return;
      // the Shop's one-at-a-time view has the arrows itself
      if (e.code.startsWith("Arrow")) { if (document.querySelector(".ws-photo")) return; e.preventDefault(); }
      this.held.add(e.code);
      this.stopGuide();
    };
    const up = (e: KeyboardEvent) => this.held.delete(e.code);
    const blur = () => this.held.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    this.unkeys = () => { window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", blur); };
  }
  private unkeys = () => {};

  /** Moves the camera by the keys held, dt seconds' worth: the target it orbits moves, and turning turns in place. */
  private steer(dt: number, now: number) {
    if (!this.keys || !this.held.size) return;
    const h = (c: string) => (this.held.has(c) ? 1 : 0), m = this.keys.map.move, l = this.keys.map.look, sw = this.keys.mode.swapped;
    const mv = sw ? [l.up, l.down, l.left, l.right] : [m.forward, m.back, m.left, m.right], tn = sw ? [m.forward, m.back, m.left, m.right] : [l.up, l.down, l.left, l.right];
    const f = h(mv[0]) - h(mv[1]), r = h(mv[3]) - h(mv[2]), u = h(m.up) - h(m.down), yaw = h(tn[3]) - h(tn[2]), tilt = h(tn[0]) - h(tn[1]);
    if (!f && !r && !u && !yaw && !tilt) return;
    const fast = this.held.has("ShiftLeft") || this.held.has("ShiftRight"), g = this.goal;
    this.focusUntil = 0;
    this.forceCut = null;
    this.lastInput = now;
    if (yaw) {
      // Turn in place: the camera stays, and what it looks at swings round it (positive yaw turns right).
      const hz = g.radius * Math.sin(g.phi), cx = g.tx + hz * Math.sin(g.theta), cz = g.tz + hz * Math.cos(g.theta);
      g.theta -= yaw * 1.0 * dt * (fast ? 2 : 1);
      g.tx = cx - hz * Math.sin(g.theta);
      g.tz = cz - hz * Math.cos(g.theta);
    }
    // Tilting up looks out more level, down looks down from higher.
    if (tilt) g.phi = Math.max(0.5, Math.min(WorldScene.MAX_PHI, g.phi + tilt * 0.7 * dt * (fast ? 2 : 1)));
    const v = 9 * dt * (fast ? 3.5 : 1);
    if (f || r) {
      const sn = Math.sin(g.theta), cs = Math.cos(g.theta);
      g.tx = Math.max(-118, Math.min(118, g.tx + (-sn * f + cs * r) * v));
      g.tz = Math.max(-118, Math.min(232, g.tz + (-cs * f - sn * r) * v)); // south as far as the lake's dock
    }
    if (u) g.ty = Math.max(Math.max(heightAt(g.tx, g.tz), LAKE_Y) + 0.5, Math.min(40, g.ty + u * v * 0.6)); // no lower than half a meter over the ground or the lake
  }

  /** T: a fly-through, high round the estate in one smooth loop, the camera outside it looking in across the bungalow, the
   *  kitchen garden, the pond, the backyard, the garage and the drive, to the hills beyond. It starts from the side the view
   *  is on and eases in. A key, a drag or the wheel takes over; T again stops it. */
  startGuide() {
    const path = WorldScene.FLIGHT, c = WorldScene.CENTER, o = this.orbit;
    let u = 0, best = Infinity;
    for (let i = 0; i < 240; i++) {
      const p = path.getPointAt(i / 240);
      let a = Math.atan2(p.x - c.x, p.z - c.z) - o.theta;
      a -= Math.round(a / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(a) < best) { best = Math.abs(a); u = i / 240; }
    }
    this.guide = { u, theta: o.theta, t: 0, from: { theta: o.theta, phi: o.phi, radius: o.radius, tx: o.tx, tz: o.tz, ty: o.ty } };
    this.focusUntil = 0;
    this.forceCut = null;
  }
  get guiding() { return !!this.guide; }
  stopGuide() { this.guide = null; }
  /** The loop's places, round the estate's middle (CENTER). The camera looks from outside the loop toward a point a third of
   *  the way out to where it is on it, from VIEW: how far back, how high (phi: 0 overhead, pi/2 level), and how high it looks. */
  private static FLIGHT = new THREE.CatmullRomCurve3(
    [[0, 16], [-11, 13], [-19, 2], [-17, -16], [-7, -31], [9, -30], [20, -16], [21, 2], [30, 14], [40, 22], [28, 27], [12, 22]].map(([x, z]) => new THREE.Vector3(x, 0, z)),
    true, "centripetal");
  private static CENTER = new THREE.Vector3(3, 0, -9); // by the bungalow, which the camera keeps looking toward
  // Closer in than the garden's own view (40 back), so as it starts it moves in toward the house, not away from it
  private static VIEW = { radius: 30, phi: 1.15, ty: 3, inward: 0.15 };
  private fly(dt: number, now: number) {
    const g = this.guide!, path = WorldScene.FLIGHT, c = WorldScene.CENTER, V = WorldScene.VIEW, len = path.getLength();
    // Its first seconds ease it in: it gathers speed, and the view blends from where it was.
    g.t += dt;
    const k = ((x: number) => x * x * (3 - 2 * x))(Math.min(1, g.t / 6));
    g.u = (g.u + (dt * 3.5 * k) / len) % 1; // up to 3.5 m a second along the loop
    const p = path.getPointAt(g.u);
    let want = Math.atan2(p.x - c.x, p.z - c.z); // the side the camera's on: out from the middle, through where it is
    while (want - g.theta > Math.PI) want -= Math.PI * 2;
    while (want - g.theta < -Math.PI) want += Math.PI * 2;
    g.theta += (want - g.theta) * Math.min(1, dt * 0.6);
    const tx = c.x + (p.x - c.x) * V.inward, tz = c.z + (p.z - c.z) * V.inward, f = g.from, mix = (a: number, b: number) => a + (b - a) * k;
    Object.assign(this.goal, { tx: mix(f.tx, tx), tz: mix(f.tz, tz), ty: mix(f.ty, V.ty), radius: mix(f.radius, V.radius), phi: mix(f.phi, V.phi), theta: mix(f.theta, g.theta) });
    this.lastInput = now;
  }

  /** Looks into the bungalow: 1 lifts the roofs to show the attic bedrooms, 2 the attic too for the rooms below,
   *  0 closes it up, and null goes back to lifting them as the camera comes close. Aims the camera at the house. */
  cutaway(level: 0 | 1 | 2 | null) {
    this.forceCut = level;
    if (level) {
      this.goal.tx = HOUSE.x;
      this.goal.tz = HOUSE.z + 1;
      this.goal.radius = level === 2 ? 14 : 18;
      this.goal.phi = level === 2 ? 0.62 : 0.8;
      this.goal.theta = 0.15;
      this.focusUntil = performance.now() + 30000;
      this.lastInput = performance.now();
    }
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.unkeys();
    this.resize.disconnect();
    this.scene.traverse((c) => {
      const m = c as THREE.Mesh;
      m.geometry?.dispose();
      const mm = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mm)) mm.forEach((x) => x.dispose());
      else mm?.dispose();
    });
    this.envRT?.dispose();
    this.pmrem?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
