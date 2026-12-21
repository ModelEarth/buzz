// Runs first in each episode of WorldSeasons Spring (build-world.mjs puts it before goals/nav.js), in the episode's own page.
// The page around it (src/episodes.tsx) sends where WorldSeasons' controls are, as { wsLayout: { name: px } }, and this puts
// them in --ws-<name> on <html>, which episode.css places the episode's own controls by. It tells that page whether the
// fly-through controls (#flyThru) are in view, closed with their X, or neither, and whether its panel (#worldPanel: Episodes,
// Hotspots or Assets) is open: { wsFly: "shown" | "closed" | "none", wsPanel: boolean }. It opens the fly-through controls
// again when asked: { wsFlyShow: true }. Its Episodes tab (world/panels.js) has Home Garden first, from world/episodes.js,
// which goes back to the garden (nav.js posts it to src/episodes.tsx). Where a scene's creator is known (window.WS_CREATORS, from build-world.mjs's CREATORS, which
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
  new MutationObserver(() => { logos(); avatar(); if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tell(); }); } })
    .observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  setInterval(tell, 1000); // and what a class change elsewhere shows or hides, as cinematic mode's fade
  parent.postMessage({ wsReady: true }, "*");
  addEventListener("load", () => parent.postMessage({ wsReady: true }, "*"));
})();
