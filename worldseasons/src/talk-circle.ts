// The talk circle the site's scenes share (engine/js/talk-circle.js, bundled into WorldSeasons Spring by src/spring.tsx), in
// place of WorldSeasons' own large microphone circle: one brief question at a time in large type, pulsing slowly. A tap
// asks it aloud and listens for the answer, which goes to the crew, or to the Buzz agent you're talking to, as anything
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

type TalkApi = { init(o: Record<string, unknown>): unknown; setQuestions(list: { text: string }[], context?: string): void; moveTo(pos: string): void; readonly state: string };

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
  return () => {
    // The circle's script keeps its one circle for the page; it's hidden, and comes back as it was when the garden does.
    area.hidden = true;
    area.style.display = "none";
    w.VoiceChat = before;
  };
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
.ws-root .talk-circle .ws-talk-mic-badge { position: absolute; right: 9%; bottom: 9%; width: 22%; height: 22%; padding: 4.5%; box-sizing: border-box; border-radius: 50%; background: var(--ws-accent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--ws-fill-hi, #fff) 70%, transparent); pointer-events: none; }
.ws-root .talk-circle .ws-talk-mic-badge svg { width: 100%; height: 100%; display: block; }
.ws-root .talk-circle[data-state="listening"] .ws-talk-mic-badge { background: var(--ws-accent-2); }
.ws-root .talk-circle-dock { color: #fff; background: linear-gradient(135deg, var(--ws-accent), var(--ws-accent-2)); border: 0; }
@media (max-width: 820px) { .ws-root .ws-talk-area { inset: 80px 12px calc(var(--ws-dock-h, 190px) + 20px) 12px; } }
`;
