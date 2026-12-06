export type Season = "spring" | "summer" | "fall" | "winter";

export const SEASONS: readonly Season[] = ["spring", "summer", "fall", "winter"];

export type SeasonTheme = Readonly<{
  id: Season;
  name: string;
  icon: string;
  tagline: string;
  /** CSS variables for the interface, set on the root and eased by a transition. */
  css: Readonly<Record<string, string>>;
  /** What changes in dark mode: dark glass and light ink, still in the season's colors. The world turns to night. */
  cssDark: Readonly<Record<string, string>>;
  /** What the 3D world draws. Colors are hex numbers. */
  world: Readonly<{
    skyTop: number;
    skyBottom: number;
    fog: number;
    ground: number;
    groundHigh: number;
    water: number;
    sun: number;
    sunIntensity: number;
    hemiSky: number;
    hemiGround: number;
    foliage: readonly number[];
    bare: boolean;
    snow: boolean;
    particles: Readonly<{ colors: readonly number[]; count: number; size: number; fall: number; drift: number; rise?: boolean; glow?: boolean }>;
  }>;
}>;

export const THEMES: Readonly<Record<Season, SeasonTheme>> = {
  spring: {
    id: "spring",
    name: "Spring",
    icon: "🌸",
    tagline: "Blossoms, birdsong and fresh starts",
    css: {
      "--ws-accent": "#e0679b",
      "--ws-accent-2": "#5fb87a",
      "--ws-accent-ink": "#ffffff",
      "--ws-glow": "rgba(255, 170, 205, .55)",
      "--ws-sky-1": "#fde4ef",
      "--ws-sky-2": "#c9ecd6",
      "--ws-sky-3": "#a9d7f5",
      "--ws-glass": "rgba(255, 250, 252, .74)",
      "--ws-glass-strong": "rgba(255, 252, 253, .92)",
      "--ws-ink": "#2c2130",
      "--ws-ink-soft": "#6a5a6e",
      "--ws-line": "rgba(120, 70, 100, .16)",
      "--ws-chip": "rgba(224, 103, 155, .12)",
    },
    cssDark: {
      "--ws-glow": "rgba(224, 103, 155, .35)",
      "--ws-sky-1": "#2a1826",
      "--ws-sky-2": "#162a22",
      "--ws-sky-3": "#121c33",
      "--ws-glass": "rgba(36, 26, 36, .76)",
      "--ws-glass-strong": "rgba(44, 32, 44, .94)",
      "--ws-solid": "#3b2b39",
      "--ws-ink": "#f6e9f1",
      "--ws-ink-soft": "#c7b0be",
      "--ws-line": "rgba(255, 200, 230, .18)",
      "--ws-chip": "rgba(224, 103, 155, .24)",
    },
    world: {
      skyTop: 0x8fc8f2, skyBottom: 0xfbe3ee, fog: 0xf3e2ea, ground: 0x7cc46a, groundHigh: 0xa8dc7c, water: 0x6cc3e0,
      sun: 0xfff1e0, sunIntensity: 2.4, hemiSky: 0xe8f4ff, hemiGround: 0x6d8f4a,
      foliage: [0xf7b6cf, 0xfbd3e1, 0xffffff, 0x9fdc84, 0xf49ac1], bare: false, snow: false,
      particles: { colors: [0xffc0d9, 0xffe4ef, 0xffffff], count: 420, size: 0.22, fall: 0.55, drift: 0.9 },
    },
  },
  summer: {
    id: "summer",
    name: "Summer",
    icon: "☀️",
    tagline: "Long golden days and lemonade on the patio",
    css: {
      "--ws-accent": "#f29d1f",
      "--ws-accent-2": "#1aa6b7",
      "--ws-accent-ink": "#1d1406",
      "--ws-glow": "rgba(255, 205, 90, .55)",
      "--ws-sky-1": "#fff3c4",
      "--ws-sky-2": "#ffd58a",
      "--ws-sky-3": "#7fd6e6",
      "--ws-glass": "rgba(255, 253, 244, .74)",
      "--ws-glass-strong": "rgba(255, 254, 248, .92)",
      "--ws-ink": "#24210f",
      "--ws-ink-soft": "#6b6440",
      "--ws-line": "rgba(120, 100, 30, .18)",
      "--ws-chip": "rgba(242, 157, 31, .14)",
    },
    cssDark: {
      "--ws-glow": "rgba(255, 190, 80, .3)",
      "--ws-sky-1": "#2a2410",
      "--ws-sky-2": "#2b1f0c",
      "--ws-sky-3": "#0d2730",
      "--ws-glass": "rgba(34, 31, 20, .76)",
      "--ws-glass-strong": "rgba(42, 38, 25, .94)",
      "--ws-solid": "#3b3524",
      "--ws-ink": "#fbf3dc",
      "--ws-ink-soft": "#cdc29c",
      "--ws-line": "rgba(255, 230, 160, .18)",
      "--ws-chip": "rgba(242, 157, 31, .24)",
    },
    world: {
      skyTop: 0x3d9ee8, skyBottom: 0xffe9b0, fog: 0xf6e7c0, ground: 0x4fa64a, groundHigh: 0x86c95a, water: 0x2fb5d6,
      sun: 0xffe2a8, sunIntensity: 3.1, hemiSky: 0xfff6d8, hemiGround: 0x4f7a32,
      foliage: [0x3f9d3f, 0x58b84a, 0x2f8a3a, 0x6cc457], bare: false, snow: false,
      particles: { colors: [0xfff3a0, 0xffd36b, 0xfffbe0], count: 220, size: 0.16, fall: -0.12, drift: 0.6, rise: true, glow: true },
    },
  },
  fall: {
    id: "fall",
    name: "Fall",
    icon: "🍁",
    tagline: "Crisp air, warm cups and turning leaves",
    css: {
      "--ws-accent": "#d0561f",
      "--ws-accent-2": "#8a3d6b",
      "--ws-accent-ink": "#ffffff",
      "--ws-glow": "rgba(240, 130, 50, .5)",
      "--ws-sky-1": "#fde2c4",
      "--ws-sky-2": "#f3b37a",
      "--ws-sky-3": "#b9849e",
      "--ws-glass": "rgba(255, 248, 240, .76)",
      "--ws-glass-strong": "rgba(255, 251, 246, .93)",
      "--ws-ink": "#2e1a10",
      "--ws-ink-soft": "#76523c",
      "--ws-line": "rgba(130, 70, 30, .18)",
      "--ws-chip": "rgba(208, 86, 31, .13)",
    },
    cssDark: {
      "--ws-accent-2": "#c0679a",
      "--ws-glow": "rgba(240, 130, 50, .3)",
      "--ws-sky-1": "#2b1a10",
      "--ws-sky-2": "#2a160c",
      "--ws-sky-3": "#22162a",
      "--ws-glass": "rgba(38, 26, 20, .78)",
      "--ws-glass-strong": "rgba(46, 32, 24, .94)",
      "--ws-solid": "#41302a",
      "--ws-ink": "#fbe9dc",
      "--ws-ink-soft": "#d2b09a",
      "--ws-line": "rgba(255, 200, 160, .18)",
      "--ws-chip": "rgba(208, 86, 31, .26)",
    },
    world: {
      skyTop: 0x7aa2c9, skyBottom: 0xf7c98f, fog: 0xeed2b0, ground: 0x9a8a3e, groundHigh: 0xc3a24a, water: 0x4f8fa8,
      sun: 0xffc48a, sunIntensity: 2.3, hemiSky: 0xffe2c2, hemiGround: 0x6b4a24,
      foliage: [0xe2561c, 0xf08a24, 0xf6c033, 0xb8321f, 0xd9702a], bare: false, snow: false,
      particles: { colors: [0xe2561c, 0xf08a24, 0xf6c033, 0xb8321f], count: 320, size: 0.3, fall: 0.8, drift: 1.4 },
    },
  },
  winter: {
    id: "winter",
    name: "Winter",
    icon: "❄️",
    tagline: "Snowfall, cozy lights and hot cocoa",
    css: {
      "--ws-accent": "#3f7fd8",
      "--ws-accent-2": "#7b62c9",
      "--ws-accent-ink": "#ffffff",
      "--ws-glow": "rgba(150, 200, 255, .55)",
      "--ws-sky-1": "#eaf3ff",
      "--ws-sky-2": "#c4d8f2",
      "--ws-sky-3": "#9aa9d8",
      "--ws-glass": "rgba(248, 251, 255, .74)",
      "--ws-glass-strong": "rgba(250, 252, 255, .93)",
      "--ws-ink": "#16213a",
      "--ws-ink-soft": "#53607e",
      "--ws-line": "rgba(40, 70, 130, .16)",
      "--ws-chip": "rgba(63, 127, 216, .12)",
    },
    cssDark: {
      "--ws-accent": "#6a9fea",
      "--ws-accent-2": "#9a86e0",
      "--ws-glow": "rgba(120, 170, 255, .3)",
      "--ws-sky-1": "#0f1a30",
      "--ws-sky-2": "#141f38",
      "--ws-sky-3": "#1c1838",
      "--ws-glass": "rgba(22, 28, 44, .76)",
      "--ws-glass-strong": "rgba(28, 35, 54, .94)",
      "--ws-solid": "#2c3651",
      "--ws-ink": "#e8effc",
      "--ws-ink-soft": "#aab7d3",
      "--ws-line": "rgba(170, 200, 255, .18)",
      "--ws-chip": "rgba(106, 159, 234, .22)",
    },
    world: {
      skyTop: 0x9fb8dc, skyBottom: 0xeef4fb, fog: 0xe4ecf6, ground: 0xf2f6fb, groundHigh: 0xffffff, water: 0x9cc4dd,
      sun: 0xdfe9ff, sunIntensity: 1.9, hemiSky: 0xeaf2ff, hemiGround: 0x9aa8c0,
      foliage: [0x2f6b4f, 0x3b7a5a], bare: true, snow: true,
      particles: { colors: [0xffffff, 0xeef5ff], count: 700, size: 0.18, fall: 0.6, drift: 0.5 },
    },
  },
};

export function greeting(date = new Date()) {
  const h = date.getHours();
  return h < 5 ? "Good evening" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** The season of a date in the northern hemisphere, so the plugin opens on the season outside. */
export function seasonOf(date = new Date()): Season {
  const m = date.getMonth();
  return m < 2 || m === 11 ? "winter" : m < 5 ? "spring" : m < 8 ? "summer" : "fall";
}

const mix = (a: number, b: number, k: number) => {
  const c = (n: number, sh: number) => (n >> sh) & 255;
  const m = (sh: number) => Math.round(c(a, sh) + (c(b, sh) - c(a, sh)) * k);
  return (m(16) << 16) | (m(8) << 8) | m(0);
};

/** The season's world by moonlight, for dark mode: a deep sky tinted by the season, dim blue light from the moon, darker
 * ground and water. Stars come out and windows glow (in world.ts). */
export function nightWorld(w: SeasonTheme["world"]): SeasonTheme["world"] {
  return {
    ...w,
    skyTop: mix(w.skyTop, 0x050816, 0.88),
    skyBottom: mix(w.skyBottom, 0x1b2142, 0.8),
    fog: mix(w.fog, 0x10152b, 0.84),
    ground: mix(w.ground, 0x141c33, 0.55),
    groundHigh: mix(w.groundHigh, 0x1a2440, 0.55),
    water: mix(w.water, 0x0c1a30, 0.6),
    sun: 0xb4c6ff,
    sunIntensity: 0.8,
    hemiSky: 0x5a6aa6,
    hemiGround: mix(w.hemiGround, 0x0b0f1c, 0.6),
  };
}
