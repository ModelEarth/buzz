// Runs first in each episode of WorldSeasons Spring (build-world.mjs puts it before goals/nav.js), in the episode's own page.
// The page around it (src/episodes.tsx) sends where WorldSeasons' controls are, as { wsLayout: { name: px } }, and this puts
// them in --ws-<name> on <html>, which episode.css places the episode's own controls by. It tells that page whether the
// fly-through controls (#flyThru) are in view, closed with their X, or neither, and whether its panel (#worldPanel: Episodes,
// Hotspots or Assets) is open: { wsFly: "shown" | "closed" | "none", wsPanel: boolean }. It opens the fly-through controls
// again when asked: { wsFlyShow: true }.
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
  let queued = false;
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; tell(); }); } })
    .observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden"] });
  setInterval(tell, 1000); // and what a class change elsewhere shows or hides, as cinematic mode's fade
  parent.postMessage({ wsReady: true }, "*");
  addEventListener("load", () => parent.postMessage({ wsReady: true }, "*"));
})();
