// content.js: guides the user through getting their content repo, in Generate's pages (the content column of index.html, and
// Desktop Content in movie/index.html). Two steps, each showing where it stands:
//   1. Your fork: a fork of DesktopFolders/content on GitHub, from the repo's forks (GitHub's public API): the one chosen
//      here (remembered in this browser), else the clone's, else that of the account the bridge finds signed in to GitHub on
//      this computer; with a Fork on GitHub button when there's none yet.
//   2. On this computer: the fork cloned into the webroot's content/ folder, by the Generate bridge (bridge.mjs, which this
//      page can't do itself); with a Clone button, or how to start the bridge when it isn't running.
// After a clone, the page reloads, so its lists show what's in content/. Once content/ is a clone, the guide is one panel
// under the list with the clone's status, since the link above the list already shows the fork.
export const UPSTREAM = "DesktopFolders/content";
export const BRIDGE = "http://127.0.0.1:8788";
const KEY = "generate.contentOwner"; // the user's GitHub account, whose fork is theirs
const FORKS_KEY = "generate.contentForks"; // the forks, kept for 10 minutes (GitHub's API allows 60 calls an hour without signing in)
const START = "node buzz/generate/bridge.mjs";

let userFork = null; // the user's fork, once the guide has found it: { repo, url }

/** Points each link marked data-content-source (in root) at the user's fork once it's known, else at DesktopFolders/content.
 *  The pages call it after redrawing a header that has one; the guide calls it when it finds the fork. */
export function showContentSource(root = document) {
  const repo = userFork?.repo || UPSTREAM, url = userFork?.url || gh(UPSTREAM);
  root.querySelectorAll("a[data-content-source]").forEach((a) => {
    a.href = url;
    a.textContent = `${repo} ↗`;
    a.title = userFork ? `Your fork of ${UPSTREAM}` : "The list's source";
  });
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const gh = (repo) => `https://github.com/${repo}`;

async function forks(fresh) {
  try {
    const kept = JSON.parse(sessionStorage.getItem(FORKS_KEY) || "null");
    if (!fresh && kept && Date.now() - kept.at < 600000) return kept.list;
  } catch {}
  const r = await fetch(`https://api.github.com/repos/${UPSTREAM}/forks?per_page=100&sort=newest`);
  if (!r.ok) throw new Error(`GitHub: ${r.status}`);
  const list = (await r.json()).map((f) => ({ owner: f.owner.login, repo: f.full_name, url: f.html_url }));
  sessionStorage.setItem(FORKS_KEY, JSON.stringify({ at: Date.now(), list }));
  return list;
}

/** The bridge's answer, or null when it isn't running */
async function bridge(pathname, body) {
  try {
    const r = await fetch(BRIDGE + pathname, { method: body ? "POST" : "GET", headers: { "X-Generate": "1", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return await r.json();
  } catch { return null; }
}

/** The guide, as an element that redraws itself as the steps change */
export function contentGuide() {
  const box = document.createElement("div");
  box.className = "cg";
  let fresh = false;

  async function draw() {
    const [all, local] = await Promise.all([forks(fresh).catch(() => null), bridge("/api/content")]);
    fresh = false;
    const clonedOwner = local?.cloned && local.origin ? local.origin.split("/")[0] : null;
    let owner = localStorage.getItem(KEY) || clonedOwner || local?.account; // chosen here, else the clone's, else who's signed in to GitHub here
    if (!owner && all?.length === 1) owner = all[0].owner;
    const mine = all?.find((f) => f.owner.toLowerCase() === (owner || "").toLowerCase());
    userFork = mine ? { repo: mine.repo, url: mine.url } : null;
    showContentSource();

    // 1. The fork
    let fork;
    if (!all) fork = step("wait", "Your fork", `GitHub's list of forks couldn't be loaded. <a href="${gh(UPSTREAM)}/forks" target="_blank" rel="noopener">See the forks ↗</a>`);
    else if (mine) fork = step("done", "Your fork", `<a href="${esc(mine.url)}" target="_blank" rel="noopener">${esc(mine.repo)} ↗</a>, forked from ${esc(UPSTREAM)}`);
    else fork = step("todo", "Your fork", owner ? `${esc(owner)} has no fork of ${esc(UPSTREAM)} yet.` : `Fork ${esc(UPSTREAM)} on GitHub, then choose your account here.`);
    const pick = document.createElement("div");
    pick.className = "cg-row";
    pick.innerHTML = `<label>Account <select>${!owner ? '<option value="">Choose…</option>' : ""}${(all || []).map((f) => `<option${f.owner === mine?.owner ? " selected" : ""}>${esc(f.owner)}</option>`).join("")}${owner && !mine ? `<option selected>${esc(owner)}</option>` : ""}</select></label>`
      + (mine ? "" : `<a class="cg-btn" href="${gh(UPSTREAM)}/fork" target="_blank" rel="noopener">Fork on GitHub ↗</a><button type="button" class="cg-btn cg-quiet">Check again</button>`);
    pick.querySelector("select").addEventListener("change", (e) => { if (e.target.value) localStorage.setItem(KEY, e.target.value); else localStorage.removeItem(KEY); draw(); });
    pick.querySelector(".cg-quiet")?.addEventListener("click", () => { fresh = true; draw(); });
    fork.querySelector(".cg-text").append(pick);

    // 2. The clone
    let clone;
    if (!local) {
      clone = step("todo", "On this computer", `Cloning needs the Generate bridge. Ask your agent to <i>start the Generate bridge</i>, or run <code>${START}</code> in the webroot.`);
      const row = document.createElement("div");
      row.className = "cg-row";
      row.innerHTML = `<button type="button" class="cg-btn">Copy the command</button><button type="button" class="cg-btn cg-quiet">Check again</button>`;
      row.firstChild.addEventListener("click", (e) => { navigator.clipboard?.writeText(START); e.target.textContent = "Copied"; });
      row.lastChild.addEventListener("click", draw);
      clone.querySelector(".cg-text").append(row);
    } else if (local.cloned) {
      const other = mine && local.origin && local.origin.toLowerCase() !== mine.repo.toLowerCase();
      clone = step("done", "On this computer", `Cloned to <code>${esc(local.path)}/</code> from ${esc(local.origin || "?")}${local.branch ? `, on ${esc(local.branch)}` : ""}${local.changes ? `, ${local.changes} changed file${local.changes > 1 ? "s" : ""}` : ""}.`
        + (other ? ` <b>It's not ${esc(mine.repo)}</b>: move content/ aside to clone that one instead.` : ""));
    } else if (local.here) {
      clone = step("todo", "On this computer", `<code>${esc(local.path)}/</code> is here, but isn't a git clone. Move it aside to clone your fork.`);
    } else {
      clone = step(mine ? "todo" : "wait", "On this computer", mine ? `Not cloned yet. It goes in the webroot's <code>${esc(local.path)}/</code> folder, which CloudRoot doesn't commit.` : "Fork it first, then clone it here.");
      if (mine) {
        const row = document.createElement("div");
        row.className = "cg-row";
        const b = Object.assign(document.createElement("button"), { type: "button", className: "cg-btn cg-go", textContent: `Clone ${mine.repo}` });
        const say = document.createElement("span");
        say.className = "cg-say";
        b.addEventListener("click", async () => {
          b.disabled = true; b.textContent = "Cloning…"; say.textContent = "";
          const r = await bridge("/api/content/clone", { owner: mine.owner });
          if (r?.ok) { b.textContent = "Cloned"; location.reload(); return; }
          b.disabled = false; b.textContent = `Clone ${mine.repo}`;
          say.textContent = r ? `${r.error}${r.out ? `: ${r.out}` : ""}` : "The bridge stopped answering.";
        });
        row.append(b, say);
        clone.querySelector(".cg-text").append(row);
      }
    }
    // Once content/ is a clone, the steps are done: one panel, under the list, with the clone's status (the fork is the
    // link above the list). Until then, both steps, above it.
    const done = !!local?.cloned;
    box.classList.toggle("cg-below", done);
    if (done) box.replaceChildren(clone);
    else box.replaceChildren(fork, clone);
    if (box.parentElement && (done ? box.parentElement.lastElementChild !== box : box.previousElementSibling?.tagName !== "HEADER")) {
      if (done) box.parentElement.append(box);
      else box.parentElement.querySelector(":scope > header")?.after(box);
    }
  }

  function step(state, title, html) {
    const el = document.createElement("div");
    el.className = `cg-step cg-${state}`;
    el.innerHTML = `<span class="cg-mark" aria-hidden="true">${state === "done" ? "✓" : ""}</span><div class="cg-text"><b>${esc(title)}</b><div>${html}</div></div>`;
    return el;
  }

  box.textContent = "Checking your content repo…";
  draw();
  return box;
}
