// lists.js: the episode lists Generate can build from, drawn as the Episodes tab draws them (project/goals/world/panels.js
// drawEpisodes, panels.css .wp-episode), each with a link to its source. Used by index.html and movie/index.html.
import { contentGuide, showContentSource } from "./content.js";
// Each episode list Generate can build from (PLAN.md, Episode lists). The goals list is the default. A content repo's list,
// in the user's fork of desktopFolders/content cloned to the webroot's content/ folder, shows once it has one there.
export const LISTS = [
  {
    title: "Goal Episodes",
    module: "/project/goals/world/episodes.js",
    source: "https://github.com/ModelEarth/project/blob/main/goals/world/episodes.js",
    sourceLabel: "project/goals/world/episodes.js",
    // Each episode's creator, as SOURCES gives it in buzz/worldseasons/build-world.mjs (creator)
    creators: { canopy: "senara", meridian: "senara", mars: "senara" },
  },
  {
    title: "Content Episodes",
    json: "/content/episodes.json", // proposed in PLAN.md, not yet in desktopFolders/content
    source: "https://github.com/DesktopFolders/content",
    sourceLabel: "DesktopFolders/content",
    guide: true, // the steps to fork and clone it (content.js), above the list
    // An episode there names its creator itself (creator), a key in creators.json
    missing: "No episode list in content/ yet: add an episodes.json there to use your own list.",
  },
];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cap = (s) => String(s || "").replace(/^./, (c) => c.toUpperCase());
const icons = new Map();

// The scenes' creators and their logos: creators.json, which the WorldSeasons builds read too (creators/creators.mjs)
const CREATORS_AT = new URL("../worldseasons/creators/", import.meta.url).href;
const creators = fetch(CREATORS_AT + "creators.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({}));

/** The creator's card, as src/creators.ts makes it: the logo large (a link to the creator's site), then its lines */
function showCreator(c, logo, from) {
  document.querySelector(".wsc-pop")?.remove();
  const pop = document.createElement("div"), card = document.createElement("div");
  pop.className = "wsc-pop";
  card.className = "wsc-card"; card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true"); card.setAttribute("aria-label", c.name);
  const tel = c.phone ? `<a href="tel:${esc(c.phone.replace(/[^\d+]/g, ""))}">${esc(c.phone)}</a>` : "";
  const site = c.site ? `<a href="${esc(c.link)}" target="_blank" rel="noopener">${esc(c.site)}</a>` : "";
  card.innerHTML = `<button type="button" class="wsc-x" aria-label="Close">×</button>`
    + `<a class="wsc-big" href="${esc(c.link)}" target="_blank" rel="noopener" title="${esc(c.name)}: ${esc(c.link.replace(/^https?:\/\//, ""))}"><img src="${esc(logo)}" alt="${esc(c.name)}"></a>`
    + (c.intro ? `<p class="wsc-intro">${esc(c.intro)}</p>` : "")
    + (c.person ? `<p class="wsc-person">${esc(c.person)}</p>` : "")
    + (c.role ? `<p class="wsc-role">${esc(c.role)}</p>` : "")
    + (c.email || tel || site ? `<div class="wsc-lines">`
      + (c.email ? `<p class="wsc-line"><b>E</b><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></p>` : "")
      + (tel || site ? `<p class="wsc-line"><b>P</b>${[tel, site].filter(Boolean).join("<i>·</i>")}</p>` : "")
      + `</div>` : "")
    + (c.motto ? `<p class="wsc-motto">${esc(c.motto)}</p>` : "");
  pop.append(card);
  const close = () => { pop.remove(); removeEventListener("keydown", key, true); from?.focus(); };
  const key = (e) => { if (e.key === "Escape") { e.preventDefault(); close(); } };
  addEventListener("keydown", key, true);
  pop.addEventListener("pointerdown", (e) => { if (e.target === pop) close(); });
  card.querySelector(".wsc-x").addEventListener("click", close);
  document.body.append(pop);
  card.querySelector(".wsc-big").focus();
}

/** A creator's logo, small, on the right of its episode: pressed, it opens the creator's card */
async function addCreator(li, key) {
  const c = key && (await creators)[key];
  if (!c) return;
  const logo = CREATORS_AT + c.logo, b = document.createElement("button");
  b.type = "button"; b.className = "wsc-logo-btn wsc-small"; b.title = `${c.name}: who made this scene`; b.setAttribute("aria-label", b.title);
  b.innerHTML = `<img src="${esc(logo)}" alt="">`;
  b.addEventListener("click", () => showCreator(c, logo, b));
  li.classList.add("has-creator");
  li.append(b);
}

async function load(list) {
  if (list.module) {
    const m = await import(list.module);
    return { episodes: await m.loadEpisodes(), url: m.storyUrl };
  }
  const r = await fetch(list.json, { cache: "no-store" });
  if (!r.ok) return null;
  const base = new URL(list.json, location.href);
  const data = await r.json(), list_ = Array.isArray(data) ? data : data.episodes || []; // an array, or { title, episodes }
  const episodes = list_.map((e) => ({ ...e, icon: e.icon && new URL(e.icon, base).href }));
  return { episodes, url: (story) => new URL(episodes.find((e) => e.story === story)?.page || ".", base).href };
}

function draw(list, got) {
  const box = document.createElement("section");
  box.className = "gen-list";
  box.innerHTML = `<header><h2>${esc(list.title)}</h2><a href="${esc(list.source)}" target="_blank" rel="noopener" title="The list's source"${list.guide != null ? " data-content-source" : ""}>${esc(list.sourceLabel)} ↗</a></header>`;
  if (list.guide) box.append(contentGuide());
  if (!got) {
    box.insertAdjacentHTML("beforeend", `<p class="gen-hint">${esc(list.missing || "This list couldn't be loaded.")}</p>`);
    return box;
  }
  const ol = document.createElement("ol");
  ol.className = "wp-episodes";
  got.episodes.forEach((e, i) => {
    const li = document.createElement("li"), a = document.createElement("a");
    a.className = "wp-episode";
    a.href = got.url(e.story);
    // An external episode: a scene that's another website (its page on another site), opened in a tab of its own
    const site = new URL(a.href).origin !== location.origin ? new URL(a.href).host : null;
    if (site) { a.target = "_blank"; a.rel = "noopener"; a.classList.add("wp-ep-external"); }
    a.style.setProperty("--goal-color", e.color || "#4a6a82");
    a.title = site ? `Open ${e.title} at ${site}` : `Open ${e.title}`;
    a.innerHTML = `<span class="wp-ep-num">${i + 1}</span><span class="wp-ep-icon" aria-hidden="true"></span><span class="wp-ep-text"><b>${esc(e.label || cap(e.story))}</b><span>${esc(e.line || (e.goal != null ? `Goal ${e.goal} · ${e.name}` : site ? `Website · ${site}` : e.title))}</span></span>${site ? '<span class="wp-ep-out" aria-hidden="true">↗</span>' : ""}`;
    const art = a.querySelector(".wp-ep-icon");
    if (e.icon) {
      // The site's own SVG icons are drawn inline, in the icon's white; anything else (another site's favicon, a data: URL,
      // a PNG) as an image, in its own colors
      const inline = new URL(e.icon).origin === location.origin && /\.svg$/i.test(new URL(e.icon).pathname);
      if (!inline) art.innerHTML = `<img src="${esc(e.icon)}" alt="" loading="lazy">`;
      else {
        if (!icons.has(e.icon)) icons.set(e.icon, fetch(e.icon).then((r) => (r.ok ? r.text() : "")).catch(() => ""));
        icons.get(e.icon).then((t) => { art.innerHTML = t; });
      }
    }
    li.append(a);
    addCreator(li, e.creator || list.creators?.[e.story]);
    ol.append(li);
  });
  box.append(ol);
  return box;
}

/** Draws each episode list into `host`, in LISTS' order, as cards in the Episodes tab's style. guide: false leaves out the
 *  content repo's steps, for a page that shows them elsewhere */
export async function drawEpisodeLists(host, { guide = true } = {}) {
  const got = await Promise.all(LISTS.map((list) => load(list).catch((err) => { console.warn(list.title, err); return null; })));
  LISTS.forEach((list, i) => host.append(draw(guide || !list.guide ? list : { ...list, guide: false }, got[i])));
  showContentSource(host); // the content list's link: the user's fork, where it's known
}
