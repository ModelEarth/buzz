// Runs first in each episode of WorldSeasons Spring (build-world.mjs puts it before goals/nav.js), in the episode's own page.
// The page around it (src/episodes.tsx) sends where WorldSeasons' controls are, as { wsLayout: { name: px } }, and this puts
// them in --ws-<name> on <html>, which episode.css places the episode's own controls by. It tells that page whether the
// fly-through controls (#flyThru) are in view, closed with their X, or neither, and whether its panel (#worldPanel: Episodes,
// Hotspots or Assets) is open: { wsFly: "shown" | "closed" | "none", wsPanel: boolean }. It opens the fly-through controls
// again when asked: { wsFlyShow: true }. Its Episodes tab (world/panels.js) gets a Home row above the five, which goes back to
// the garden: { wsHome: true }. Where a scene's creator is known (window.WS_CREATORS, from build-world.mjs's CREATORS, which
// the page around it puts in its first script), its logo is on the right of each of its episodes in that tab, and in the
// upper right of its own episode (episode.css places it); pressed, each asks that page for the creator's card (src/creators.ts),
// so it's over WorldSeasons' controls too: { wsCreator: key }. The logo and the scene's avatar, where it has one, are in the
// upper-right column every episode and the home page share (src/slots.ts).
import { creatorButton } from "../src/creators.ts";
import { SLOT_CSS, placeAvatar } from "../src/slots.ts";

(() => {
  const root = document.documentElement;
  root.classList.add("ws-spring");
  addEventListener("message", (e) => {
    if (e.source !== parent) return;
    const d = e.data || {};
    if (d.wsLayout) for (const [k, v] of Object.entries(d.wsLayout)) root.style.setProperty("--ws-" + k, v + "px");
    if (d.wsFlyShow) document.getElementById("fly-show")?.click();
  });
  const fly = () => {
    const p = document.getElementById("flyThru");
    if (!p) return "none";
    if (p.classList.contains("closed")) return "closed";
    return p.checkVisibility({ opacityProperty: true, visibilityProperty: true }) ? "shown" : "none";
  };
  const panel = () => !!document.getElementById("worldPanel")?.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  let last = "";
  const tell = () => {
    const s = { wsFly: fly(), wsPanel: panel() }, key = JSON.stringify(s);
    if (key !== last) { last = key; parent.postMessage(s, "*"); }
  };
  // Home, first in the Episodes tab's list, as the garden's own Episodes menu has it. Added whenever panels.js draws the list.
  const home = () => {
    const ol = document.querySelector("#worldPanel ol.wp-episodes");
    if (!ol || ol.querySelector(".ws-home")) return;
    const li = document.createElement("li"), b = document.createElement("button");
    b.type = "button"; b.className = "wp-episode ws-home"; b.title = "Go back to your virtual garden";
    b.style.setProperty("--goal-color", "#4f9d5d");
    b.innerHTML = '<span class="wp-ep-num" aria-hidden="true"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px"><path d="M3.5 11 12 4l8.5 7M6 9.5V20h12V9.5"/></svg></span>'
      + '<span class="wp-ep-icon" aria-hidden="true" style="font-size:22px;line-height:1">🏡</span>'
      + '<span class="wp-ep-text"><b>Home</b><span>Visit your virtual garden</span></span>';
    b.addEventListener("click", () => parent.postMessage({ wsHome: true }, "*"));
    li.append(b); ol.prepend(li);
  };
  // The scenes' creators: a logo on the right of each of their episodes in the Episodes tab, and in this one's upper right
  const made = window.WS_CREATORS || { creators: {}, by: {} }, creatorOf = (story) => made.creators[made.by[story]];
  const logo = (story, cls) => creatorButton(creatorOf(story), cls, document, () => parent.postMessage({ wsCreator: made.by[story] }, "*"));
  const logos = () => {
    for (const b of document.querySelectorAll("#worldPanel ol.wp-episodes .wp-episode[data-story]")) {
      const c = creatorOf(b.dataset.story);
      if (c && !b.parentElement.querySelector(".wsc-logo-btn")) b.after(logo(b.dataset.story, "wsc-small"));
    }
  };
  const badge = () => {
    const story = window.GOALS_BOOT?.world;
    if (!creatorOf(story) || !document.body || document.querySelector(".wsc-badge")) return;
    const b = logo(story, "wsc-badge");
    document.body.append(b);
    root.classList.add("ws-has-logo");
    // its height, as the column's width draws it, so the avatar is just under it
    new ResizeObserver(() => { if (b.offsetHeight) root.style.setProperty("--ws-logo-h", b.offsetHeight + "px"); }).observe(b);
  };
  // The upper-right column (src/slots.ts): its CSS, and the scene's avatar (SOURCES' avatar, window.WS_AVATAR) placed in it,
  // under the logo, once the scene has made it
  const sheet = document.createElement("style"); sheet.textContent = SLOT_CSS; (document.head || root).append(sheet);
  const avatar = () => {
    const sel = window.WS_AVATAR, el = sel && document.querySelector(sel);
    if (el && !el.classList.contains("ws-avatar")) placeAvatar(el);
  };
  if (document.body) badge(); else addEventListener("DOMContentLoaded", badge);
  let queued = false;
  new MutationObserver(() => { home(); logos(); avatar(); if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tell(); }); } })
    .observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  setInterval(tell, 1000); // and what a class change elsewhere shows or hides, as cinematic mode's fade
  parent.postMessage({ wsReady: true }, "*");
  addEventListener("load", () => parent.postMessage({ wsReady: true }, "*"));
})();
