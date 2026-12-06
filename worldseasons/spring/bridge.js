// Runs first in each episode of WorldSeasons Spring (build-world.mjs puts it before goals/nav.js), in the episode's own page.
// The page around it (src/episodes.tsx) sends where WorldSeasons' controls are, as { wsLayout: { name: px } }, and this puts
// them in --ws-<name> on <html>, which episode.css places the episode's own controls by. It tells that page whether the
// fly-through controls (#flyThru) are in view, closed with their X, or neither, and whether its panel (#worldPanel: Episodes,
// Hotspots or Assets) is open: { wsFly: "shown" | "closed" | "none", wsPanel: boolean }. It opens the fly-through controls
// again when asked: { wsFlyShow: true }. Its Episodes tab (world/panels.js) gets a Home row above the five, which goes back to
// the garden: { wsHome: true }.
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
  let queued = false;
  new MutationObserver(() => { home(); if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tell(); }); } })
    .observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  setInterval(tell, 1000); // and what a class change elsewhere shows or hides, as cinematic mode's fade
  parent.postMessage({ wsReady: true }, "*");
  addEventListener("load", () => parent.postMessage({ wsReady: true }, "*"));
})();
