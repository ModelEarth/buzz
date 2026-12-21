// lists.js: the episode lists Generate can build from, drawn as the Episodes tab draws them (project/goals/world/panels.js
// drawEpisodes, panels.css .wp-episode), each with a link to its source. Used by index.html and movie/index.html.
import { repoGuide, showRepoSource, bridge } from "./repos.js";
// Each episode list Generate can build from (PLAN.md, Episode lists). The goals list is the default. A content repo's list,
// in the user's fork of desktopFolders/content cloned to the webroot's content/ folder, shows once it has one there.
export const LISTS = [
  {
    title: "Goal Episodes",
    module: "/project/goals/world/episodes.js",
    source: "https://github.com/ModelEarth/project/blob/main/goals/world/episodes.js",
    sourceLabel: "project/goals/world/episodes.js",
    edit: "goals", // its rows' Edit saves to episodes.js, through the bridge; an episode names its studio there (creator)
  },
  {
    title: "My Desktop",
    titleDefault: "Desktop", // its title while it shows the default list
    json: "/content/episodes.json", // proposed in PLAN.md, not yet in desktopFolders/content
    source: "https://github.com/DesktopFolders/content",
    sourceLabel: "DesktopFolders/content",
    guide: true, // the steps to fork and clone it (repos.js), above the list
    edit: "content", // its rows' Edit saves to content/episodes.json, through the bridge
    // An episode there names its studio itself (creator), a key in studios.json
    missing: "No episode list in content/ yet: add an episodes.json there to use your own list.",
    // Shown above that until the user's content repo has its own list, and offered as a start when Add is pressed
    fallback: { json: "https://raw.githubusercontent.com/ModelEarth/content/main/episodes.json", source: "https://github.com/ModelEarth/content/blob/main/episodes.json", label: "ModelEarth/content" },
  },
];

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const cap = (s) => String(s || "").replace(/^./, (c) => c.toUpperCase());
const icons = new Map();

// The studios that make scenes (studios.json here): each one's name, link, icon (a square mark), logo (a wide one) and
// logoDark (its logo for a dark background, where it has one). An episode names its studio (creator), whose logo is on the
// right of its row, and Edit sets it. A studio with a card (creators.json, which the WorldSeasons builds read too) opens it
// when its logo is pressed; any other links to its site.
const studios = fetch(new URL("studios.json", import.meta.url)).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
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

/** A studio's logo, small, on the right of its episode (key: the episode's creator, a key in studios.json), in place of the
 *  one there: its logo (logoDark first, since the rows are dark), else its icon and name, else its name. Pressed, it opens
 *  the studio's card where creators.json has one, else its site. */
async function addCreator(li, key) {
  const [s, cards] = await Promise.all([studios, creators]);
  li.querySelector(":scope > .wsc-small")?.remove();
  li.classList.remove("has-creator");
  const st = key && s[key];
  if (!st) return;
  const card = cards[key], logo = st.logoDark || st.logo;
  const b = document.createElement(card ? "button" : st.link ? "a" : "span");
  b.className = "wsc-logo-btn wsc-small gen-studio-badge";
  b.title = `${st.name}: who made this scene`; b.setAttribute("aria-label", b.title);
  if (logo) {
    b.innerHTML = `<img src="${esc(logo)}" alt="">`;
    // A wordmark (much wider than tall) sits inside the badge; a badge-shaped logo, as Senara's, fills it
    b.firstChild.addEventListener("load", (ev) => { const i = ev.target; if (i.naturalWidth > i.naturalHeight * 3.2) b.classList.add("gen-wordmark"); });
  } else {
    b.classList.add("gen-studio-name");
    if (Array.from(st.name).length <= 6) b.classList.add("gen-short"); // spaced out, as SENARA is (generate.css)
    b.innerHTML = (st.icon ? `<img src="${esc(st.icon)}" alt="">` : "") + `<span>${esc(st.name)}</span>`;
  }
  if (card) { b.type = "button"; b.addEventListener("click", () => showCreator(card, new URL(logo || CREATORS_AT + card.logo, location.href).href, b)); }
  else if (st.link) { b.href = st.link; b.target = "_blank"; b.rel = "noopener"; }
  li.classList.add("has-creator");
  li.append(b);
}

/** The default list (a list's fallback: ModelEarth/content's episodes.json on GitHub), for a list that has none of its own
 *  yet. Its links are read as the user's own list's would be (from content/), so a path like /scenes/... opens on this site. */
const fallbacks = new Map();
function loadFallback(fb) {
  if (!fallbacks.has(fb.json)) fallbacks.set(fb.json, fetch(fb.json, { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((data) => {
    const list_ = Array.isArray(data) ? data : data?.episodes;
    if (!Array.isArray(list_)) return null;
    const at = new URL("/content/episodes.json", location.href);
    return list_.map((e) => ({ ...e, icon: e.icon && new URL(e.icon, fb.json).href, href: new URL(e.page || ".", at).href }));
  }).catch(() => null));
  return fallbacks.get(fb.json);
}
/** The default list, read-only (no menus or dragging), with a line under it naming where it's from, and then `after` (the
 *  Add button), so Add is at the end of the list */
function drawFallback(fb, after) {
  const div = document.createElement("div");
  div.className = "gen-default";
  div.innerHTML = `<p class="gen-hint gen-default-head">Until you have your own, the default list from <a href="${esc(fb.source)}" target="_blank" rel="noopener">${esc(fb.label)} ↗</a></p>`;
  if (after) div.append(after);
  loadFallback(fb).then((episodes) => {
    if (!episodes?.length) { div.firstElementChild.remove(); return; }
    const ol = document.createElement("ol");
    ol.className = "wp-episodes";
    episodes.forEach((e, i) => {
      const li = document.createElement("li"), a = document.createElement("a");
      fillRow(a, e, i + 1, e.href);
      li.append(a);
      addCreator(li, e.creator);
      ol.append(li);
    });
    div.prepend(ol);
  });
  return div;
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

/** Fills a row's link (a) for episode e, number n, opening href: its icon, name and second line. An external episode (a scene
 *  that's another website) opens in a tab of its own and is marked with ↗. */
function fillRow(a, e, n, href) {
  a.className = "wp-episode";
  a.href = href;
  const site = new URL(a.href).origin !== location.origin ? new URL(a.href).host : null;
  a.classList.toggle("wp-ep-external", !!site);
  if (site) { a.target = "_blank"; a.rel = "noopener"; } else { a.removeAttribute("target"); a.removeAttribute("rel"); }
  a.style.setProperty("--goal-color", e.color || "#4a6a82");
  a.title = site ? `Open ${e.title || e.label} at ${site}` : `Open ${e.title || e.label}`;
  a.innerHTML = `<span class="wp-ep-num">${n}</span><span class="wp-ep-icon" aria-hidden="true"></span><span class="wp-ep-text"><b>${esc(e.label || cap(e.story))}</b><span>${esc(e.line || (e.goal != null ? `Goal ${e.goal} · ${e.name}` : site ? `Website · ${site}` : e.title))}</span></span>${site ? '<span class="wp-ep-out" aria-hidden="true">↗</span>' : ""}`;
  const art = a.querySelector(".wp-ep-icon");
  if (!e.icon) return;
  // The site's own SVG icons are drawn inline, in the icon's white; anything else (another site's favicon, a data: URL, a
  // PNG) as an image, in its own colors
  const inline = new URL(e.icon).origin === location.origin && /\.svg$/i.test(new URL(e.icon).pathname);
  if (!inline) art.innerHTML = `<img src="${esc(e.icon)}" alt="" loading="lazy">`;
  else {
    if (!icons.has(e.icon)) icons.set(e.icon, fetch(e.icon).then((r) => (r.ok ? r.text() : "")).catch(() => ""));
    icons.get(e.icon).then((t) => { art.innerHTML = t; });
  }
}
/** A link as the form shows it: a path on this site, or a full URL for another site */
const sitePath = (href) => { const u = new URL(href, location.href); return u.origin === location.origin ? u.pathname : u.href; };

function draw(list, got) {
  const box = document.createElement("section");
  box.className = "gen-list";
  // The content list goes in a column of its own, so its status (On this computer) can sit under its panel once cloned
  const col = list.guide ? Object.assign(document.createElement("div"), { className: "gen-col" }) : null;
  col?.append(box);
  // My Desktop is just Desktop while it shows the default list, until the user starts their own
  const title = !got && list.fallback && list.titleDefault ? list.titleDefault : list.title;
  box.innerHTML = `<header><h2>${esc(title)}</h2><a href="${esc(list.source)}" target="_blank" rel="noopener" title="The list's source"${list.guide != null ? ' data-repo-source="content"' : ""}>${esc(list.sourceLabel)} ↗</a></header>`;
  // The content list can be added to (addForm), once the bridge answers and content/ is a clone
  const add = list.guide ? addForm({ hasList: !!got, fallback: list.fallback, json: list.json }) : null;
  const fallback = !got && list.fallback ? drawFallback(list.fallback, add?.el) : null; // the default list first, with Add at its end
  if (fallback) box.append(fallback);
  if (list.guide) box.append(repoGuide("content", { doneAfter: box, title: "Local Setup", onStatus: (local) => add.ready(!!local?.cloned, !!local) }));
  if (!got) {
    box.insertAdjacentHTML("beforeend", `<p class="gen-hint">${esc(list.missing || "This list couldn't be loaded.")}</p>`);
    if (add && !fallback) box.append(add.el);
    return col || box;
  }
  const ol = document.createElement("ol");
  ol.className = "wp-episodes";
  got.episodes.forEach((e, i) => {
    const li = document.createElement("li"), a = document.createElement("a");
    li.dataset.story = e.story;
    if (e.intro) li.dataset.fixed = "intro"; // an intro (Home Garden) stays first
    fillRow(a, e, i + 1, got.url(e.story));
    li.append(a);
    addCreator(li, e.creator);
    if (list.edit) addMenu(li, a, e, i + 1, list);
    ol.append(li);
  });
  box.append(ol);
  if (list.edit) makeSortable(ol, list);
  if (add) box.append(add.el);
  return col || box;
}

// ---- Dragging rows to change a list's order. A short move starts it, so a plain click still opens the scene; Escape puts the
// row back. The new order is saved through the bridge (bridge.mjs orderEpisodes); an intro (Home Garden) stays first.
const renumber = (ol) => ol.querySelectorAll(":scope > li").forEach((x, i) => { const n = x.querySelector(".wp-ep-num"); if (n) n.textContent = i + 1; });

function makeSortable(ol, list) {
  ol.classList.add("gen-sortable");
  const say = Object.assign(document.createElement("p"), { className: "gen-hint gen-order-say" });
  ol.after(say);
  ol.addEventListener("dragstart", (ev) => ev.preventDefault()); // the rows' links and images aren't dragged as links
  ol.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || !ev.isPrimary) return;
    const li = ev.target.closest("li");
    if (!li || li.parentElement !== ol || li.dataset.fixed || li.classList.contains("editing") || ev.target.closest(".gen-dots, .gen-menu, .wsc-small, form")) return;
    const startY = ev.pageY, startX = ev.pageX, before = [...ol.children];
    let dragging = false, base = 0;
    const move = (e) => {
      if (!dragging) {
        if (Math.abs(e.pageY - startY) < 6 && Math.abs(e.pageX - startX) < 6) return;
        dragging = true; base = li.offsetTop;
        closeMenu();
        li.classList.add("gen-dragging"); ol.classList.add("gen-drag-on"); document.documentElement.classList.add("gen-grabbing");
      }
      e.preventDefault();
      // The row goes before the first other row whose middle is below the pointer, and never above an intro
      const others = [...ol.children].filter((x) => x !== li);
      let next = others.find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }) || null;
      if (next?.dataset.fixed) next = others.find((x) => !x.dataset.fixed) || null;
      if (li.nextElementSibling !== next) {
        const was = new Map(others.map((x) => [x, x.getBoundingClientRect().top]));
        ol.insertBefore(li, next);
        others.forEach((x) => { const dy = was.get(x) - x.getBoundingClientRect().top; if (dy) x.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 160, easing: "ease-out" }); });
        renumber(ol);
      }
      li.style.transform = `translateY(${e.pageY - startY - (li.offsetTop - base)}px)`;
    };
    const stopClick = (c) => { c.preventDefault(); c.stopPropagation(); };
    const end = (cancel) => {
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", lost);
      removeEventListener("keydown", key, true);
      if (!dragging) return;
      // The click that ends a drag doesn't open the scene
      addEventListener("click", stopClick, true);
      setTimeout(() => removeEventListener("click", stopClick, true), 0);
      const at = li.style.transform;
      li.style.transform = "";
      li.classList.remove("gen-dragging"); ol.classList.remove("gen-drag-on"); document.documentElement.classList.remove("gen-grabbing");
      if (cancel) { ol.append(...before); renumber(ol); return; }
      if (at) li.animate([{ transform: at }, { transform: "none" }], { duration: 160, easing: "ease-out" });
      const order = [...ol.children].map((x) => x.dataset.story);
      if (order.join("\n") !== before.map((x) => x.dataset.story).join("\n")) saveOrder(ol, list, order, before, say);
    };
    const up = () => end(false), lost = () => end(true);
    const key = (e) => { if (e.key === "Escape" && dragging) { e.preventDefault(); end(true); } };
    addEventListener("pointermove", move, { passive: false });
    addEventListener("pointerup", up);
    addEventListener("pointercancel", lost);
    addEventListener("keydown", key, true);
  });
}

let saidAt = 0;
async function saveOrder(ol, list, order, before, say) {
  const r = await bridge("/api/episodes/order", { list: list.edit, order });
  const now = ++saidAt;
  say.classList.toggle("gen-err", !r?.ok);
  if (r?.ok) say.textContent = `Saved the new order to ${list.edit === "goals" ? "project/goals/world/episodes.js" : "content/episodes.json"}.`;
  else { ol.append(...before); renumber(ol); say.textContent = r ? r.error : "The Generate bridge isn't answering, so the order wasn't saved."; }
  setTimeout(() => { if (now === saidAt) say.textContent = ""; }, 5000);
}

// ---- Each row's 3-dot menu, with Edit: the episode's form, opened in its own row (several rows can be open at once)
let menuOpen = null;
const closeMenu = () => { menuOpen?.parentElement?.querySelector(":scope > .gen-dots")?.setAttribute("aria-expanded", "false"); menuOpen?.remove(); menuOpen = null; };
addEventListener("pointerdown", (e) => { if (menuOpen && !e.target.closest(".gen-menu, .gen-dots")) closeMenu(); });
addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenu(); });

function addMenu(li, a, e, n, list) {
  const dots = document.createElement("button");
  dots.type = "button"; dots.className = "gen-dots"; dots.title = `More for ${e.label || e.title}`; dots.setAttribute("aria-label", dots.title); dots.setAttribute("aria-haspopup", "menu");
  dots.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="3.2" r="1.5"/><circle cx="8" cy="8" r="1.5"/><circle cx="8" cy="12.8" r="1.5"/></svg>';
  li.classList.add("has-menu");
  li.append(dots);
  dots.addEventListener("click", () => {
    const was = menuOpen?.parentElement === li;
    closeMenu();
    if (was) return;
    const menu = document.createElement("div");
    menu.className = "gen-menu"; menu.setAttribute("role", "menu");
    const edit = Object.assign(document.createElement("button"), { type: "button", textContent: li.classList.contains("editing") ? "Close the form" : "Edit" });
    edit.setAttribute("role", "menuitem");
    edit.addEventListener("click", () => { closeMenu(); toggleEdit(li, a, e, n, list); });
    menu.append(edit);
    li.append(menu);
    menuOpen = menu;
    dots.setAttribute("aria-expanded", "true");
    edit.focus();
  });
}

function toggleEdit(li, a, e, n, list) {
  const open = li.querySelector(":scope > .gen-add-form");
  if (open) { open.remove(); li.classList.remove("editing"); return; }
  const f = episodeForm({
    mode: "edit", list: list.edit, episode: e, link: sitePath(a.href),
    onCancel() { f.remove(); li.classList.remove("editing"); },
    onSaved(r) {
      // The row shows what was saved; the goals list's rows keep their goal's icon, color and name
      Object.assign(e, list.edit === "goals" ? { label: r.episode.label, line: r.episode.line || undefined } : r.episode);
      e.creator = r.episode.creator || undefined;
      fillRow(a, e, [...li.parentElement.children].indexOf(li) + 1, new URL(r.href, location.href).href); // its place now, if it was dragged
      addCreator(li, e.creator);
      f.remove(); li.classList.remove("editing");
    },
  });
  li.classList.add("editing");
  li.append(f);
  f.elements.name.focus();
}

// ---- The episode form: adding to the content list, or editing a row of either list
let iconNames = null; // the goals' icons the bridge offers to pick from (bridge.mjs goalIcons)
const ICON_AT = "/project/goals/world/img/icons/";
const LETTER_SIZE = [, "27px", "21px", "17px"]; // the typed characters on their tile and the icon button, by how many there are
let formN = 0;

/** The characters an icon was typed as (bridge.mjs lettersIcon: an SVG data: URL holding one <text>), else "" */
function iconLetters(icon) {
  if (!/^data:image\/svg\+xml,/i.test(icon || "")) return "";
  let svg;
  try { svg = decodeURIComponent(icon.slice(icon.indexOf(",") + 1)); } catch { return ""; }
  const t = svg.match(/<text\b[^>]*>([^<]*)<\/text>/g);
  if (t?.length !== 1 || /<(path|rect|circle|polygon|image|g)\b/i.test(svg)) return "";
  const txt = t[0].replace(/^<text\b[^>]*>|<\/text>$/g, "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim();
  return Array.from(txt).length <= 3 ? txt : "";
}

/** mode "add" (the content list) or "edit" (list "content" or "goals", episode e, link as the form shows it). onSaved(result)
 *  gets the bridge's answer; onCancel closes it. Its icon picker: Auto (the page's own icon, else its topic's), or one of the
 *  goals' icons; editing a content episode starts on Keep (its icon as it is). A goals episode's icon is its goal's. */
function episodeForm({ mode, list = "content", episode: e = {}, link = "", onSaved, onCancel }) {
  const n = ++formN, goals = list === "goals", f = document.createElement("form");
  f.className = "gen-add-form";
  f.innerHTML = `<label>Scene name<input name="name" required maxlength="80" autocomplete="off"></label>`
    + `<label>Link<input name="page" required list="genPages${n}" placeholder="/scenes/water/... or https://..." autocomplete="off" spellcheck="false"></label>`
    + `<label><span>Second line <i>(optional)</i></span><input name="line" maxlength="120" autocomplete="off"></label>`
    + `<datalist id="genPages${n}"></datalist>`
    + (goals ? `<p class="gen-hint">Its icon and color are its goal's.${e.goal != null ? ` With no second line, the list shows "Goal ${e.goal} · ${esc(e.name)}".` : ""}</p>` : "")
    + (goals ? "" : `<fieldset class="gen-icons" hidden><legend>Icon</legend><div class="gen-icon-row"></div>`
      + `<label class="gen-icon-letters"><span>Or type up to three characters</span><input name="iconText" maxlength="6" autocomplete="off" spellcheck="false"></label></fieldset>`)
    + `<div class="cg-row"><button type="submit" class="cg-btn cg-go">${mode === "add" ? "Add" : "Save"}</button><button type="button" class="cg-btn cg-quiet gen-add-cancel">Cancel</button><span class="cg-say"></span>`
    + (goals ? (e.icon ? `<span class="gen-icon-now gen-icon-fixed" title="Its goal's icon" style="--goal-color:${esc(e.color || "#4a6a82")}"><img src="${esc(e.icon)}" alt=""></span>` : "")
      : `<button type="button" class="gen-icon-now" aria-expanded="false" style="--goal-color:${esc(e.color || "#4a6a82")}"></button>`)
    + `<label class="gen-studio"><select name="creator" aria-label="Studio" title="The studio that made this scene"><option value="">Studio...</option></select></label>`
    + `</div>`;
  f.elements.name.value = mode === "edit" ? e.label || e.title || "" : "";
  f.elements.page.value = link;
  f.elements.line.value = e.line || "";
  if (goals && e.goal != null && !e.intro) f.elements.line.placeholder = `Goal ${e.goal} · ${e.name}`;
  const say = f.querySelector(".cg-say");

  // The Studio dropdown: the studios in studios.json, the episode's own (creator) chosen
  studios.then((s) => {
    const pick = f.elements.creator;
    pick.append(...Object.entries(s).map(([key, st]) => new Option(st.name, key, false, key === e.creator)));
    if (e.creator && !s[e.creator]) pick.append(new Option(`${e.creator} (not in studios.json)`, e.creator, false, true));
  });

  // The links offered: the scene pages the movie index knows (movie/movies.json, from movies.mjs)
  fetch(new URL("movie/movies.json", import.meta.url), { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((d) => {
    f.querySelector("datalist").replaceChildren(...(d?.movies || []).filter((m) => m.page && !m.archived).map((m) => Object.assign(document.createElement("option"), { value: m.page.replace(/\/$/, ""), label: m.title })));
  }).catch(() => {});

  // The icon picker: the icon in use sits at the right of Save and Cancel; pressing it shows the choices (Keep, Auto, the
  // goals' icons) and a field for up to three characters, drawn as the icon (bridge.mjs lettersIcon)
  const row = f.querySelector(".gen-icon-row");
  if (row) {
    const now = f.querySelector(".gen-icon-now"), set = f.querySelector(".gen-icons"), typed = f.elements.iconText;
    const color = `--goal-color:${esc(e.color || "#4a6a82")}`;
    const choice = (value, inner, title, on) => `<label class="gen-icon-pick" title="${esc(title)}"><input type="radio" name="icon" value="${esc(value)}"${on ? " checked" : ""}><span style="${color}">${inner}</span></label>`;
    const first = (mode === "edit" && e.icon ? choice("keep", `<img src="${esc(e.icon)}" alt="">`, "Keep its icon", true) : "")
      + choice("auto", "Auto", "Auto: the page's own icon, else one for its kind of scene", !(mode === "edit" && e.icon))
      + choice("text", "", "The characters typed below", false);
    row.innerHTML = first;
    const textPick = row.querySelector("input[value=text]");
    const letters = () => Array.from(typed.value.trim()).slice(0, 3).join("");
    const show = () => {
      const on = set.querySelector("input[name=icon]:checked");
      const tile = textPick.nextElementSibling, v = letters();
      tile.textContent = v || "Abc";
      tile.style.fontSize = v ? LETTER_SIZE[Array.from(v).length] : ""; // typed characters as large as the tile takes
      now.innerHTML = on.nextElementSibling.innerHTML;
      now.style.fontSize = on === textPick && v ? LETTER_SIZE[Array.from(v).length] : "";
      now.title = `${on.closest("label").title}. Press to change the icon.`;
      now.setAttribute("aria-label", now.title);
    };
    now.addEventListener("click", () => {
      set.hidden = !set.hidden;
      now.setAttribute("aria-expanded", String(!set.hidden));
    });
    set.addEventListener("change", show);
    typed.addEventListener("input", () => {
      const v = letters();
      if (typed.value.trim() !== v && Array.from(typed.value.trim()).length > 3) typed.value = v; // at most three characters
      textPick.checked = !!v || textPick.checked;
      show();
    });
    textPick.addEventListener("change", () => { if (!letters()) typed.focus(); });
    if (mode === "edit") typed.value = iconLetters(e.icon); // an icon of typed characters starts with them in the field
    show();
    (iconNames ||= bridge("/api/icons").then((r) => r?.icons || [])).then((names) => {
      row.insertAdjacentHTML("beforeend", names.map((name) => choice(name, `<img src="${ICON_AT}${esc(name)}.svg" alt="">`, `The ${name} icon`, false)).join(""));
    });
  }

  f.querySelector(".gen-add-cancel").addEventListener("click", () => onCancel?.());
  f.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const go = f.querySelector("button[type=submit]"), label = go.textContent;
    go.disabled = true; go.textContent = mode === "add" ? "Adding…" : "Saving…"; say.textContent = "";
    const body = { ...Object.fromEntries(new FormData(f)), ...(mode === "edit" ? { list, story: e.story } : {}) };
    const r = await bridge(mode === "add" ? "/api/episodes/add" : "/api/episodes/edit", body);
    go.disabled = false; go.textContent = label;
    if (r?.ok) onSaved?.(r);
    else say.textContent = r ? r.error : "The Generate bridge isn't answering.";
  });
  return f;
}

/** Add an episode to the content repo's list: collapsed to a blue Add button until it's pressed. The bridge writes it to
 *  content/episodes.json (bridge.mjs addEpisode), then the page reloads. */
/** Reloads the page once url is served: a file the bridge just made can take the local server a moment to serve */
async function reloadWhenServed(url) {
  for (let i = 0; url && i < 25; i++) {
    if (await fetch(url, { method: "HEAD", cache: "no-store" }).then((r) => r.ok).catch(() => false)) break;
    await new Promise((r) => setTimeout(r, 300));
  }
  location.reload();
}

function addForm({ hasList = true, fallback = null, json = null } = {}) {
  const el = document.createElement("div");
  el.className = "gen-add";
  el.innerHTML = `<button type="button" class="gen-add-open" title="Add an episode to My Desktop" aria-expanded="false">Add</button>`
    + `<div class="gen-add-why" role="status" hidden><p></p><div class="cg-row"><a class="cg-btn cg-go" href="https://github.com/modelearth/CloudRoot" target="_blank" rel="noopener">Get CloudRoot ↗</a><button type="button" class="cg-btn cg-quiet">Close</button></div></div>`;
  const open = el.querySelector(".gen-add-open"), why = el.querySelector(".gen-add-why");
  // Until the bridge answers and content/ is a clone, Add gives way to a panel saying what it needs instead of the form
  let state = { cloned: false, answers: false };
  const closeWhy = () => { why.hidden = true; open.hidden = false; };
  why.querySelector(".cg-quiet").addEventListener("click", () => { closeWhy(); open.focus(); });
  open.addEventListener("click", () => {
    if (!state.cloned) {
      why.querySelector("p").innerHTML = state.answers ? "Adding needs your content repo cloned: see Local Setup."
        : `Adding needs the Generate bridge. Clone the <a href="https://github.com/modelearth/CloudRoot" target="_blank" rel="noopener">CloudRoot</a> repo to run locally.`;
      why.querySelector(".cg-go").hidden = state.answers;
      why.hidden = false; open.hidden = true;
      return;
    }
    const f = episodeForm({
      mode: "add",
      onCancel() { f.remove(); open.hidden = false; open.setAttribute("aria-expanded", "false"); open.focus(); },
      onSaved() { reloadWhenServed(json); },
    });
    open.hidden = true; open.setAttribute("aria-expanded", "true");
    el.append(f);
    if (!hasList && fallback) f.before(copyOffer(fallback, f, json));
    f.elements.name.focus();
  });
  return {
    el,
    /** Whether adding works: content/ is a clone (cloned) and the bridge answers (answers) */
    ready(cloned, answers) {
      state = { cloned, answers };
      if (cloned && !why.hidden) closeWhy();
    },
  };
}

/** With no list of its own yet, Add first offers to copy the default list (bridge.mjs copyDefaultEpisodes) into the user's
 *  content repo as content/episodes.json, to add to; or the form below starts the list with one episode. */
function copyOffer(fb, f, json) {
  const div = document.createElement("div");
  div.className = "gen-copy-offer";
  div.innerHTML = `<p>Start from the default list? This copies <a href="${esc(fb.source)}" target="_blank" rel="noopener">${esc(fb.label)}'s episodes.json ↗</a> into your <code>content/</code> folder, to add to and change.</p>`
    + `<div class="cg-row"><button type="button" class="cg-btn cg-go">Copy the default list</button><span class="cg-say"></span></div>`
    + `<p class="gen-hint">Or start your own list with the episode below.</p>`;
  const go = div.querySelector("button"), say = div.querySelector(".cg-say");
  loadFallback(fb).then((episodes) => {
    if (!episodes?.length) { div.remove(); return; }
    go.textContent = `Copy its ${episodes.length} episode${episodes.length === 1 ? "" : "s"}`;
  });
  go.addEventListener("click", async () => {
    go.disabled = true; go.textContent = "Copying…"; say.textContent = "";
    const r = await bridge("/api/episodes/copy-default", {});
    if (r?.ok) { go.textContent = "Copied: loading it…"; reloadWhenServed(json); return; }
    go.disabled = false; go.textContent = "Copy the default list";
    say.textContent = r ? r.error : "The Generate bridge isn't answering.";
  });
  f.querySelector(".gen-add-cancel").addEventListener("click", () => div.remove());
  return div;
}

/** The Buzz Studio card (in `host`): the user's fork of DreamStudioCode/buzz-studio, cloned beside buzz, where Push to Buzz
 *  puts each built Buzz app (PLAN.md, Pushing to Buzz). Its apps are listed, then the steps to fork and clone it, or its status. */
export function drawBuzzStudio(host) {
  const box = document.createElement("section");
  box.className = "gen-list";
  box.innerHTML = `<header><h2>Buzz Studio</h2><a href="https://github.com/DreamStudioCode/buzz-studio" target="_blank" rel="noopener" data-repo-source="buzz-studio">DreamStudioCode/buzz-studio ↗</a>`
    + `<p class="gen-hint gen-head-hint">Built Buzz apps go here, one folder each, for the Buzz directory to list.</p></header>`;
  const ol = document.createElement("ol");
  ol.className = "wp-episodes";
  const guide = repoGuide("buzz-studio", {
    onStatus(local) {
      if (!local?.cloned) { ol.remove(); return; }
      const apps = local.apps || [];
      ol.replaceChildren(...(apps.length ? apps.map((a, i) => {
        const li = document.createElement("li");
        li.innerHTML = `<div class="wp-episode" style="--goal-color:#5a4a9a"><span class="wp-ep-num">${i + 1}</span><span class="wp-ep-text"><b>${esc(a.name)}</b><span>${esc([`${local.path}/${a.folder}`, a.version && `version ${a.version}`].filter(Boolean).join(" · "))}</span></span></div>`;
        return li;
      }) : [Object.assign(document.createElement("li"), { className: "gen-hint", textContent: "No Buzz apps yet: Push to Buzz (PLAN.md, phase 6) puts each built app here." })]));
      if (!ol.isConnected) guide.before(ol);
    },
  });
  box.append(guide);
  host.append(box);
  showRepoSource("buzz-studio", host);
}

/** Draws each episode list into `host`, in LISTS' order, as cards in the Episodes tab's style. guide: false leaves out the
 *  content repo's steps, for a page that shows them elsewhere */
export async function drawEpisodeLists(host, { guide = true } = {}) {
  const got = await Promise.all(LISTS.map((list) => load(list).catch((err) => { console.warn(list.title, err); return null; })));
  LISTS.forEach((list, i) => host.append(draw(guide || !list.guide ? list : { ...list, guide: false }, got[i])));
  showRepoSource("content", host); // the content list's link: the user's fork, where it's known
}
