// The talk circle the site's scenes share (engine/js/talk-circle.js, bundled into WorldSeasons Spring by src/spring.tsx), in
// place of WorldSeasons' own large microphone circle: one brief question at a time in large type, pulsing slowly. A tap
// listens for the answer at once, as the talk mic (.ws-talk-mic) does, saying "I'm listening…", and the answer goes to the crew, or to the Buzz agent you're talking to, as anything
// said to them does. It talks through window.VoiceChat, which the site's voice widget is; here that's WorldSeasons' own
// voice (src/app.tsx gives what it needs), and it wears the season's colors and WorldSeasons' microphone.

/** What the circle asks, in turn. Each answer is a request the crew or a Buzz agent can act on in the garden. */
export const TALK_QUESTIONS = [
  "What would you like to plant this season?",
  "Shall we add a bench somewhere?",
  "Would you like something warm to drink?",
  "Which room of the house should we look into?",
  "What should the bots take care of today?",
  "Who would you like to hear from today?",
  "Shall we visit one of the five worlds?",
  "Would you like to change the season?",
];

const CONTEXT = "WorldSeasons' talk circle asked this, over a 3D craftsman bungalow and garden tended by caretaker bots. Answer warmly in a sentence or two, do what's asked with the garden's tools, and end with a gentle follow-up question.";

/** window.VoiceChat, as the circle uses the site's voice widget. */
export type VoiceShim = {
  ask(question: string, context?: string): void;
  readonly canListen: boolean;
  readonly state: string;
  focusInput(): void;
};

type TalkApi = { init(o: Record<string, unknown>): unknown; setQuestions(list: { text: string }[], context?: string): void; moveTo(pos: string): void; open(): boolean; readonly state: string };

/** Who's in the circle: an agent picked in the agents column (.ws-agents), or you. */
export type TalkFace = { key: string; name: string; icon: string; picture?: string; color?: string };

/** Brings the circle back from its talk icon in a corner, to where it last was. */
export function talkOpen() {
  (window as unknown as { TalkCircle?: TalkApi }).TalkCircle?.open?.();
}

/** Puts who you're talking to in the circle: their face (a picture, else their emoji) large behind its words, in a ring
 *  of their color, or no one (Everyone). */
export function talkAgent(face: TalkFace | null) {
  const zone = document.querySelector<HTMLElement>(".ws-talk-area .talk-circle");
  if (!zone) return;
  let el = zone.querySelector<HTMLElement>(":scope > .ws-talk-face");
  if (!face) {
    el?.remove();
    delete zone.dataset.agent;
  } else if (el?.dataset.key !== face.key || el.dataset.picture !== (face.picture ?? "")) {
    el?.remove();
    el = document.createElement("span");
    el.className = "ws-talk-face";
    el.setAttribute("aria-hidden", "true");
    el.dataset.key = face.key;
    el.dataset.picture = face.picture ?? "";
    const emoji = () => { el!.textContent = face.icon; el!.classList.remove("ws-talk-face-pic"); };
    if (face.picture) {
      const img = document.createElement("img");
      img.alt = "";
      img.src = face.picture;
      img.onerror = emoji;
      el.classList.add("ws-talk-face-pic");
      el.append(img);
    } else emoji();
    zone.prepend(el);
  }
  if (face) {
    zone.dataset.agent = face.key;
    zone.style.setProperty("--ws-talk-agent", face.color || "var(--ws-accent)");
  } else zone.style.removeProperty("--ws-talk-agent");
}

/** Tells the circle what WorldSeasons' voice is doing, as the voice widget's events do: idle, listening, thinking, speaking. */
export function talkState(state: string) {
  document.dispatchEvent(new CustomEvent("voice-chat:state", { detail: { state } }));
}
/** A reply, whose last question the circle shows next. */
export function talkReply(text: string) {
  document.dispatchEvent(new CustomEvent("voice-chat:reply", { detail: { text } }));
}

/** Puts the circle in the stage (#fullscreen), centered over the garden or an episode. Returns what takes it away. */
export function mountTalkCircle(stage: HTMLElement, voice: VoiceShim): () => void {
  const w = window as unknown as { TalkCircle?: TalkApi; VoiceChat?: VoiceShim };
  const tc = w.TalkCircle;
  if (!tc) return () => {};
  const before = w.VoiceChat;
  w.VoiceChat = voice;
  const area = document.createElement("div");
  area.className = "ws-talk-area";
  stage.append(area);
  tc.init({ parent: stage, area, context: CONTEXT, avoid: ".ws-talk, .ws-chat, .ws-panel" });
  tc.setQuestions(TALK_QUESTIONS.map((text) => ({ text })), CONTEXT);
  // WorldSeasons' microphone, where the site's circle has none: in its lower right, as on WorldSeasons' own circle.
  const zone = area.querySelector<HTMLElement>(".talk-circle");
  if (zone && !zone.querySelector(".ws-talk-mic-badge")) {
    const badge = document.createElement("span");
    badge.className = "ws-talk-mic-badge";
    badge.setAttribute("aria-hidden", "true");
    badge.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.4" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="white"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
    zone.append(badge);
  }
  // The info icon (ⓘ), which opens the commands' tabs (Weather, Voices, Locations and Music) as on /project/goals/, comes out
  // of the row at the circle's bottom to sit beside the microphone and the person (placeIcons).
  const info = zone?.querySelector<HTMLElement>(".talk-circle-info");
  if (zone && info && info.parentElement !== zone) zone.append(info);
  let watch: ResizeObserver | null = null;
  if (zone) {
    placeIcons(zone);
    watch = new ResizeObserver(() => placeIcons(zone));
    watch.observe(zone);
  }
  // The commands' tabs are in <body>, outside .ws-root and its season's colors: its glass, copied to <html> (and again as the
  // season or day and night change), gives them the agents column's look in the day (TALK_THEME_CSS)
  const root = stage.closest<HTMLElement>(".ws-root"), html = document.documentElement;
  const syncGlass = () => { if (root) html.style.setProperty("--ws-pt-glass", getComputedStyle(root).getPropertyValue("--ws-glass").trim()); };
  const glassWatch = new MutationObserver(syncGlass);
  if (root) { syncGlass(); glassWatch.observe(root, { attributes: true, attributeFilter: ["style", "class", "data-mode"] }); }
  return () => {
    watch?.disconnect();
    glassWatch.disconnect();
    html.style.removeProperty("--ws-pt-glass");
    // The circle's script keeps its one circle for the page; it's hidden, and comes back as it was when the garden does.
    area.hidden = true;
    area.style.display = "none";
    w.VoiceChat = before;
  };
}

// The microphone, the person and the ⓘ along the circle's lower right, centered on its line (ICONS_IN of its radius),
// ICONS_GAP apart: the microphone first, MIC_AT down from the circle's center on its right, then down and to the
// left of it the person, then the ⓘ. The microphone is the largest, MIC_SHARE of the circle, though never under MIC_MIN, then the person.
const ICONS_IN = 1, ICONS_GAP = 10, MIC_SHARE = 0.16, MIC_MIN = 56, PERSON = 50, INFO = 38, MIC_AT = 38;
function placeIcons(zone: HTMLElement) {
  const d = zone.offsetWidth;
  if (!d) return;
  const r = d / 2, ring = r * ICONS_IN, mic = Math.max(MIC_MIN, d * MIC_SHARE);
  const person = Math.min(PERSON, mic - 10);
  // The turn, along the ring, between two icons' centers so their edges are ICONS_GAP apart
  const step = (a: number, b: number) => 2 * Math.asin(Math.min(1, (a / 2 + b / 2 + ICONS_GAP) / (2 * ring)));
  const at = (name: string, deg: number) => {
    zone.style.setProperty(`--ws-${name}-x`, `${(r + ring * Math.cos(deg)).toFixed(1)}px`);
    zone.style.setProperty(`--ws-${name}-y`, `${(r + ring * Math.sin(deg)).toFixed(1)}px`);
  };
  const micAt = MIC_AT * Math.PI / 180, personAt = micAt + step(mic, person);
  at("mic", micAt);
  at("person", personAt);
  at("info", personAt + step(person, INFO));
  zone.style.setProperty("--ws-mic-d", `${mic.toFixed(1)}px`);
  zone.style.setProperty("--ws-person-d", `${person.toFixed(1)}px`);
}

/** The circle in the season's colors (as WorldSeasons' own .ws-mic), over the garden and episodes, under WorldSeasons' controls. */
export const TALK_THEME_CSS = `
.ws-root .ws-talk-area { position: absolute; z-index: 7; inset: 90px 30% calc(var(--ws-dock-h, 150px) + 20px) 22%; pointer-events: none; }
.ws-root .talk-circle {
  --talk-ring: color-mix(in srgb, var(--ws-accent) 70%, white); --talk-glow: color-mix(in srgb, var(--ws-accent) 40%, transparent);
  border: 0; color: #fff;
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, color-mix(in srgb, var(--ws-accent) 70%, white) 55%, transparent), color-mix(in srgb, var(--ws-accent) 50%, transparent) 60%, color-mix(in srgb, color-mix(in srgb, var(--ws-accent) 70%, black) 50%, transparent));
  -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px);
  box-shadow: 0 18px 40px -14px color-mix(in srgb, var(--ws-accent) 60%, transparent), 0 0 0 12px color-mix(in srgb, var(--ws-fill-hi, #fff) 40%, transparent);
  font-family: var(--ws-font, inherit);
}
.ws-root .talk-circle[data-state="listening"] { --talk-ring: color-mix(in srgb, var(--ws-accent-2) 75%, white); --talk-glow: color-mix(in srgb, var(--ws-accent-2) 45%, transparent); }
.ws-root .talk-circle[data-state="thinking"] { --talk-ring: color-mix(in srgb, var(--ws-accent-2) 55%, white); }
.ws-root .talk-circle .ws-talk-mic-badge { position: absolute; left: var(--ws-mic-x, 84%); top: var(--ws-mic-y, 84%); translate: -50% -50%; width: var(--ws-mic-d, 18%); height: var(--ws-mic-d, 18%); padding: calc(var(--ws-mic-d, 80px) * .2); box-sizing: border-box; border-radius: 50%; background: var(--ws-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ws-fill-hi, #fff) 70%, transparent); pointer-events: none; }
.ws-root .talk-circle .ws-talk-mic-badge svg { width: 100%; height: 100%; display: block; }
.ws-root .talk-circle[data-state="listening"] .ws-talk-mic-badge { background: var(--ws-accent-2); }
/* The person that opens the gesture view (talk-circle.js toggleMotion), beside the microphone on its lower side
   (placeIcons), larger than the circle's other buttons and smaller than the microphone, in the season's second color.
   Its panels' menu button takes its place at the lower left, clear of the microphone. */
.ws-root .talk-circle > .talk-circle-person {
  left: var(--ws-person-x); top: var(--ws-person-y); width: var(--ws-person-d, 50px); height: var(--ws-person-d, 50px);
  background: var(--ws-accent-2); border-color: color-mix(in srgb, var(--ws-fill-hi, #fff) 70%, transparent); color: #fff;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ws-fill-hi, #fff) 45%, transparent);
}
.ws-root .talk-circle > .talk-circle-person:hover { background: color-mix(in srgb, var(--ws-accent-2) 82%, white); }
.ws-root .talk-circle > .talk-circle-person svg { width: 58%; height: 58%; }
/* The ⓘ (talk-circle.js infoBtn) left of the person (placeIcons), in the season's color as the × is. It opens the commands'
   tabs and closes them; shown where they can open (window.PageTabs), and not while the circle is small. */
.ws-root .talk-circle > .talk-circle-info {
  position: absolute; z-index: 1; left: var(--ws-info-x); top: var(--ws-info-y); translate: -50% -50%; width: 38px; height: 38px;
  background: var(--ws-accent); border-color: color-mix(in srgb, var(--ws-fill-hi, #fff) 70%, transparent); color: #fff;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ws-fill-hi, #fff) 45%, transparent);
}
.ws-root .talk-circle > .talk-circle-info:hover { background: color-mix(in srgb, var(--ws-accent) 82%, white); }
.ws-root .talk-circle > .talk-circle-info[aria-expanded="true"] { background: var(--ws-accent-2); }
.ws-root .talk-circle > .talk-circle-info[hidden], .ws-root .talk-circle-small > .talk-circle-info, .ws-root .talk-circle-compact .talk-circle-info { display: none; }
.ws-root .talk-circle > .talk-circle-panels { left: calc(50% - 50% * cos(var(--talk-person-angle, 45deg))); }
/* The × that closes the circle into its talk icon (talk-circle.js closeCircle), in the season's color as the microphone is. */
.ws-root .talk-circle > .talk-circle-close {
  background: var(--ws-accent); border-color: color-mix(in srgb, var(--ws-fill-hi, #fff) 70%, transparent); color: #fff;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ws-fill-hi, #fff) 45%, transparent);
}
.ws-root .talk-circle > .talk-circle-close:hover { background: color-mix(in srgb, var(--ws-accent) 82%, white); }
.ws-root .talk-circle .ws-talk-face {
  position: absolute; inset: 14%; z-index: -1; display: grid; place-items: center; border-radius: 50%; pointer-events: none;
  font-size: calc(var(--talk-d, 400px) * .46); line-height: 1; opacity: .5;
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--ws-talk-agent) 70%, transparent), 0 0 30px color-mix(in srgb, var(--ws-talk-agent) 45%, transparent);
  animation: ws-talk-face-in .45s cubic-bezier(.2,.9,.25,1.15) both;
}
.ws-root .talk-circle .ws-talk-face-pic { overflow: hidden; opacity: .55; }
.ws-root .talk-circle .ws-talk-face img { width: 100%; height: 100%; object-fit: cover; }
.ws-root .talk-circle[data-agent] { text-shadow: 0 1px 3px rgba(0, 0, 0, .85), 0 0 18px rgba(0, 0, 0, .7); }
.ws-root .talk-circle[data-agent]::before { border-color: color-mix(in srgb, var(--ws-talk-agent) 60%, white); }
@keyframes ws-talk-face-in { from { opacity: 0; scale: .6; } }
@media (prefers-reduced-motion: reduce) { .ws-root .talk-circle .ws-talk-face { animation: none; } }
.ws-root .talk-circle-dock { color: #fff; background: linear-gradient(135deg, var(--ws-accent), var(--ws-accent-2)); border: 0; }
/* The commands' tabs (the ⓘ) over the left of the stage, with the circle in the space at their right (talk-circle.js placeSide),
   end above the bottom bar, as WorldSeasons' panels do: page-tabs.js reads --bottom-clear in pixels, so it's registered
   as a length. Meanwhile the conversation's messages and their buttons, in that space, hide; the box to talk or type in stays. */
@property --bottom-clear { syntax: "<length>"; inherits: true; initial-value: 88px; }
/* (page-tabs.js puts them in <body>, outside .ws-root: so these are for any page with WorldSeasons in it) */
:root:has(.ws-root) .pagetabs { --bottom-clear: calc(var(--ws-dock-h, 150px) + 30px); }
html.pagetabsOpen .ws-root :is(.ws-chat, .ws-chat-head) { visibility: hidden; }
/* Dark in WorldSeasons' night mode (N, .ws-root[data-mode=dark]), as page-tabs.css is with the site's body.dark */
:root:has(.ws-root[data-mode="dark"]) .pagetabs {
  --pt-surface: rgba(18, 20, 24, 0.82); --pt-ink: #f4f3ef; --pt-ink-2: #d4d3cc; --pt-muted: #b3b2ab; --pt-grid: rgba(255, 255, 255, 0.14);
  --pt-accent: #4b93ea; --pt-accent-ink: #9cc4f2; --pt-code: rgba(255, 255, 255, 0.08); --pt-shadow: 0 8px 28px rgba(0, 0, 0, 0.35);
  color-scheme: dark;
}
/* In the day, the agents column's glass (the season's --ws-glass, copied to <html> as --ws-pt-glass by mountTalkCircle): its
   color, blur and saturation, so over the hills it's the same tan. The agents column hides while they're open. */
:root:has(.ws-root[data-mode="light"]) .pagetabs { --pt-surface: var(--ws-pt-glass, rgba(255, 255, 255, 0.86)); -webkit-backdrop-filter: blur(22px) saturate(1.5); backdrop-filter: blur(22px) saturate(1.5); }
html.pagetabsOpen .ws-root .ws-agents { visibility: hidden; }
/* Its close X: a little bigger, on a circle that darkens (lightens at night) and grows a little under the pointer */
:root:has(.ws-root) .pagetabs-ctrls { margin-right: -10px; }
:root:has(.ws-root) .pagetabs-ctrls > .pagetabs-close { width: 36px; height: 36px; padding: 0; border-radius: 50%; background: var(--pt-code); color: var(--pt-ink-2); opacity: 1; transition: background-color .15s, color .15s, transform .15s; }
:root:has(.ws-root) .pagetabs-ctrls > .pagetabs-close:is(:hover, :focus-visible) { background: var(--pt-grid); color: var(--pt-ink); transform: scale(1.08); }
:root:has(.ws-root) .pagetabs-close svg { width: 20px; height: 20px; stroke-width: 1.8; }
@media (max-width: 820px) { .ws-root .ws-talk-area { inset: 80px 12px calc(var(--ws-dock-h, 190px) + 20px) 12px; } }
`;
