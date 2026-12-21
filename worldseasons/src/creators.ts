// The scenes' creators (creators/creators.mjs, for build-world.mjs and worlds-plugin's build-goals.mjs; an episode names its
// creator in project/goals/world/episodes.js, a studio in buzz/generate/studios.json): a creator's logo, small, on the right of each of its episodes in the Episodes lists (the garden's menu,
// src/episodes.tsx, and each episode's Episodes tab: spring/bridge.js here, goals/nav.js in the Goals plugin), and in the upper
// right of its episodes. Pressing the logo opens its card: the logo large, linked to the creator's site, then its lines. Here
// the card is always opened by the page around the episodes (src/episodes.tsx), over everything; the bridge, which
// build-world.mjs bundles this into, makes the logos in the episode and asks it. In the Goals plugin it opens in the episode.

/** A creator: the logo (a data: URL, made by creators.mjs; '' for a studio with none, which shows its icon, if any, and its
 *  name instead), the site the logo links to, and the card's lines: intro (what to contact them for), person and role, email,
 *  phone, site (as shown) and motto. */
export type Creator = Readonly<{ name: string; logo: string; icon?: string; link: string; intro?: string; person?: string; role?: string; email?: string; phone?: string; site?: string; motto?: string }>;
/** What each episode gets: the creators, and which is each episode's. */
export type Creators = Readonly<{ creators: Readonly<Record<string, Creator>>; by: Readonly<Record<string, string>> }>;

const GOLD = "#c9a663";
const INK = "#273935"; // the logos' own background, so they sit on the card without an edge
export const CREATOR_CSS = `
.wsc-logo-btn { flex: none; display: grid; place-items: center; padding: 0; border: 1px solid #ffffff30; border-radius: 7px; background: ${INK}; cursor: pointer; overflow: hidden; line-height: 0; transition: border-color .15s, transform .15s; }
.wsc-logo-btn:hover, .wsc-logo-btn:focus-visible { border-color: ${GOLD}; outline: none; transform: scale(1.04); }
.wsc-logo-btn img { display: block; width: auto; max-width: none; }
.wsc-small img { height: 26px; }
/* A studio with no logo: its icon, a circle, and its name in capitals */
.wsc-name { display: inline-flex; align-items: center; gap: 7px; padding: 0 10px 0 8px; color: #eef1ec; font: 700 11px/1 "Avenir Next", "Segoe UI", system-ui, sans-serif; letter-spacing: .08em; text-transform: uppercase; white-space: nowrap; }
.wsc-name.wsc-short { letter-spacing: .24em; }
.wsc-logo-btn .wsc-name img { width: 18px; height: 18px; border-radius: 50%; object-fit: cover; }
.wsc-small .wsc-name { height: 26px; min-width: 99px; box-sizing: border-box; }
.wsc-badge .wsc-name { height: 44px; padding: 0 16px 0 12px; gap: 10px; font-size: 15px; }
.wsc-badge .wsc-name img { width: 28px; height: 28px; }
.wsc-card .wsc-title { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 6px 0 0; font: 700 26px/1.2 "Avenir Next", "Segoe UI", system-ui, sans-serif; letter-spacing: .06em; text-transform: uppercase; color: #fff; }
.wsc-card .wsc-title img { width: 48px; height: 48px; border-radius: 50%; }
.wsc-badge { position: absolute; z-index: 6; border-radius: 12px; box-shadow: 0 6px 18px -8px #000c; opacity: .92; }
.wsc-badge img { width: 100%; height: auto; }
.wsc-badge:hover, .wsc-badge:focus-visible { opacity: 1; }
.wsc-pop { position: fixed; inset: 0; z-index: 2147483600; display: grid; place-items: center; padding: 16px; background: #0b120fa8; -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); animation: wsc-in .2s ease-out; }
@keyframes wsc-in { from { opacity: 0; } }
.wsc-card { position: relative; width: min(440px, 100%); max-height: 100%; overflow: auto; box-sizing: border-box; padding: 30px 34px 28px; border: 1px solid ${GOLD}55; border-radius: 22px; background: radial-gradient(90% 55% at 50% 118%, #bb975826, transparent 70%), ${INK}; color: #eef1ec; text-align: center; font: 400 15px/1.5 "Avenir Next", "Segoe UI", system-ui, sans-serif; box-shadow: 0 30px 70px -20px #000e, inset 0 1px 0 #ffffff14; animation: wsc-up .25s ease-out; }
@keyframes wsc-up { from { transform: translateY(12px) scale(.98); } }
.wsc-card * { box-sizing: border-box; }
.wsc-x { position: absolute; top: 10px; right: 10px; width: 32px; height: 32px; padding: 0; border: 0; border-radius: 50%; background: #ffffff12; color: #eef1ec; font: 20px/1 system-ui, sans-serif; cursor: pointer; }
.wsc-x:hover, .wsc-x:focus-visible { background: #ffffff26; outline: none; }
.wsc-card a.wsc-big { display: block; width: min(320px, 100%); margin: 0 auto; border: 0; border-radius: 12px; outline: none; }
.wsc-card a.wsc-big:focus-visible { outline: 1px solid #c9a66388; outline-offset: 4px; }
.wsc-big img { display: block; width: 100%; height: auto; }
.wsc-intro { margin: 14px 0 0; padding-bottom: 18px; border-bottom: 1px solid ${GOLD}44; font-size: 15px; color: #d9e2dd; }
.wsc-person { margin: 18px 0 0; font: 400 25px/1.2 Georgia, "Times New Roman", serif; letter-spacing: .02em; color: #fff; }
.wsc-role { margin: 5px 0 14px; font-size: 11.5px; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: #a9bbb3; }
/* The E and P lines: left-aligned with each other, the two as a block centered on the card */
.wsc-lines { width: fit-content; margin: 0 auto; text-align: left; }
.wsc-line { margin: 4px 0 0; font-size: 15px; color: #eef1ec; }
.wsc-line b { display: inline-block; width: 1.4em; color: ${GOLD}; font-weight: 800; }
.wsc-line i { padding: 0 .45em; font-style: normal; color: ${GOLD}aa; }
.wsc-card a { color: inherit; text-decoration: none; border-bottom: 1px solid transparent; }
.wsc-card a:hover, .wsc-card a:focus-visible { border-bottom-color: ${GOLD}; outline: none; }
.wsc-motto { margin: 18px 0 0; font: italic 400 17px/1.3 Georgia, "Times New Roman", serif; letter-spacing: .01em; color: ${GOLD}; }
`;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** What a creator's button shows: its logo, or its icon and name (in capitals, spaced wider when it's short). */
export function creatorFace(c: Creator): string {
  if (c.logo) return `<img src="${c.logo}" alt="">`;
  return `<span class="wsc-name${c.name.length <= 6 ? " wsc-short" : ""}">${c.icon ? `<img src="${c.icon}" alt="">` : ""}${esc(c.name)}</span>`;
}

/** The card's contents: the logo large (a link to the creator's site), then its lines, each only where it's given. */
export function creatorCard(c: Creator): string {
  const big = c.logo ? `<img src="${c.logo}" alt="${esc(c.name)}">` : `<span class="wsc-title">${c.icon ? `<img src="${c.icon}" alt="">` : ""}${esc(c.name)}</span>`;
  const site = c.site ? `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.site)}</a>` : "";
  const phone = c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a>` : "";
  return `<button type="button" class="wsc-x" aria-label="Close">×</button>`
    + (c.link ? `<a class="wsc-big" href="${esc(c.link)}" target="_blank" rel="noopener" title="${esc(c.name)}: ${esc(c.link.replace(/^https?:\/\//, ""))}">${big}</a>` : big)
    + (c.intro ? `<p class="wsc-intro">${esc(c.intro)}</p>` : "")
    + (c.person ? `<p class="wsc-person">${esc(c.person)}</p>` : "")
    + (c.role ? `<p class="wsc-role">${esc(c.role)}</p>` : "")
    + (c.email || phone || site ? `<div class="wsc-lines">`
      + (c.email ? `<p class="wsc-line"><b>E</b><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : "")
      + (phone || site ? `<p class="wsc-line"><b>P</b>${[phone, site].filter(Boolean).join("<i>·</i>")}</p>` : "")
      + `</div>` : "")
    + (c.motto ? `<p class="wsc-motto">${esc(c.motto)}</p>` : "");
}

/** Puts CREATOR_CSS in the document (or shadow root) that `at` is in, once. */
export function addCreatorStyle(at: Node) {
  const root = at.getRootNode() as Document | ShadowRoot, into = root instanceof Document ? root.head : root;
  if (!into || into.querySelector?.("style[data-wsc]")) return;
  const s = (at.ownerDocument ?? document).createElement("style");
  s.dataset.wsc = ""; s.textContent = CREATOR_CSS; into.append(s);
}

/** Opens the creator's card over everything, in `host` (the page's body, or the plugin's root). Closed by its X, Esc, or a
 *  press outside it; then the focus goes back to `from`. Esc and the press go no further, so a menu under it stays open. */
export function showCreator(c: Creator, host: HTMLElement, from?: HTMLElement | null) {
  addCreatorStyle(host);
  const doc = host.ownerDocument, win = doc.defaultView ?? window;
  host.querySelector(".wsc-pop")?.remove();
  const pop = doc.createElement("div"), card = doc.createElement("div");
  pop.className = "wsc-pop";
  card.className = "wsc-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-label", c.name);
  card.innerHTML = creatorCard(c);
  pop.append(card);
  const close = () => { pop.remove(); win.removeEventListener("keydown", key, true); from?.focus?.(); };
  const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); close(); } else e.stopPropagation(); };
  win.addEventListener("keydown", key, true);
  pop.addEventListener("pointerdown", (e) => { e.stopPropagation(); if (e.target === pop) close(); });
  card.querySelector(".wsc-x")!.addEventListener("click", close);
  host.append(pop);
  card.querySelector<HTMLElement>(".wsc-big")?.focus();
}

/** A button with the creator's logo, in `doc`, that opens its card: open(button), as showCreator does where the card is to go
 *  (an episode asks the page around it, so the card is over WorldSeasons' controls too). cls: "wsc-small" in a list, "wsc-badge"
 *  in an episode. */
export function creatorButton(c: Creator, cls: string, doc: Document, open: (from: HTMLButtonElement) => void): HTMLButtonElement {
  const b = doc.createElement("button");
  addCreatorStyle(doc.body);
  b.type = "button"; b.className = `wsc-logo-btn ${cls}`; b.title = `${c.name}: who made this scene`; b.setAttribute("aria-label", b.title);
  b.innerHTML = creatorFace(c);
  b.addEventListener("pointerdown", (e) => e.stopPropagation());
  b.addEventListener("click", (e) => { e.stopPropagation(); e.preventDefault(); open(b); });
  return b;
}
