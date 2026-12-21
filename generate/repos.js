// repos.js: guides the user through getting the repos Generate works with, each a fork cloned into the webroot (PLAN.md):
//   content       DesktopFolders/content as content/: the user's movies and episode list (the content column of index.html,
//                 and Desktop Content in movie/index.html)
//   buzz-studio   DreamStudioCode/buzz-studio as buzz-studio/, beside buzz: the built Buzz apps (Buzz Studio in index.html)
// Two steps, each showing where it stands:
//   1. Your fork: a fork of the repo on GitHub, from its forks (GitHub's public API): the one chosen here (remembered in this
//      browser), else the clone's, else that of the account the bridge finds signed in to GitHub on this computer; with a
//      Fork on GitHub button when there's none yet.
//   2. On this computer: the fork cloned into its folder by the Generate bridge (bridge.mjs, which this page can't do
//      itself); with a Clone button, or how to start the bridge when it isn't running.
// After a clone, the page reloads, so its lists show what's there. Once the folder is a clone, the guide is one panel under
// the list with the clone's status, since the link above the list already shows the fork.
export const BRIDGE = "http://127.0.0.1:8788";
// Each repo's steps can have their own titles (fork, clone) and a line on getting it by hand (manual), shown until it's cloned
export const REPOS = {
  content: { upstream: "DesktopFolders/content", what: "your content repo" },
  "buzz-studio": {
    upstream: "DreamStudioCode/buzz-studio", what: "Buzz Studio",
    fork: "Add Buzz Studio for your App Output", clone: "Get it manually",
    manual: `Fork and clone <a href="https://github.com/DreamStudioCode/buzz-studio" target="_blank" rel="noopener">DreamStudioCode/buzz-studio ↗</a> into the webroot's <code>buzz-studio/</code> folder, beside buzz.`,
  },
};
const START = "node buzz/generate/bridge.mjs";
const forks_ = {}, mine_ = {}; // each repo's forks (a promise), and the user's fork once a guide has found it: { repo, url }

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const gh = (repo) => `https://github.com/${repo}`;
const ownerKey = (id) => `generate.owner.${id}`; // the user's GitHub account for this repo, chosen on the page

/** Points each link marked data-repo-source="<id>" (in root) at the user's fork of that repo once it's known, else at the
 *  repo it's forked from. The pages call it after redrawing a header that has one; the guide calls it when it finds the fork. */
export function showRepoSource(id, root = document) {
  const up = REPOS[id].upstream, fork = mine_[id];
  root.querySelectorAll(`a[data-repo-source="${id}"]`).forEach((a) => {
    a.href = fork?.url || gh(up);
    a.textContent = `${fork?.repo || up} ↗`;
    a.title = fork ? `Your fork of ${up}` : "Its source";
  });
}

/** The repo's forks, kept for 10 minutes (GitHub's API allows 60 calls an hour without signing in) */
function forks(id, fresh) {
  const up = REPOS[id].upstream, key = `generate.forks.${id}`;
  if (!fresh && forks_[id]) return forks_[id];
  try {
    const kept = JSON.parse(sessionStorage.getItem(key) || "null");
    if (!fresh && kept && Date.now() - kept.at < 600000) return (forks_[id] = Promise.resolve(kept.list));
  } catch {}
  return (forks_[id] = fetch(`https://api.github.com/repos/${up}/forks?per_page=100&sort=newest`).then(async (r) => {
    if (!r.ok) throw new Error(`GitHub: ${r.status}`);
    const list = (await r.json()).map((f) => ({ owner: f.owner.login, repo: f.full_name, url: f.html_url }));
    sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), list }));
    return list;
  }).catch((e) => { delete forks_[id]; throw e; }));
}

/** The bridge's answer, or null when it isn't running */
export async function bridge(pathname, body) {
  try {
    const r = await fetch(BRIDGE + pathname, { method: body ? "POST" : "GET", headers: { "X-Generate": "1", ...(body ? { "Content-Type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return await r.json();
  } catch { return null; }
}

/** The guide for repo `id`, as an element that redraws itself as the steps change. onStatus(local) gets the bridge's answer
 *  each time (null when it isn't running), for a page that shows what's in the clone. doneAfter: the element the one status
 *  panel goes after once it's cloned (such as the list's own panel), in place of the end of the guide's panel. title: a
 *  heading over the two steps while they show (until it's cloned). */
export function repoGuide(id, { onStatus, doneAfter, title } = {}) {
  const { upstream: UP, what, fork: FORK = "Your fork", clone: CLONE = "On this computer", manual } = REPOS[id];
  const by = (html) => (manual ? `${manual} ${html}` : html); // step 2's text, after the line on getting it by hand
  const box = document.createElement("div");
  box.className = "cg";
  let fresh = false;

  async function draw() {
    const [all, local] = await Promise.all([forks(id, fresh).catch(() => null), bridge(`/api/repo?id=${encodeURIComponent(id)}`)]);
    fresh = false;
    onStatus?.(local);
    const clonedOwner = local?.cloned && local.origin ? local.origin.split("/")[0] : null;
    let owner = localStorage.getItem(ownerKey(id)) || clonedOwner || local?.account; // chosen here, else the clone's, else who's signed in to GitHub here
    if (!owner && all?.length === 1) owner = all[0].owner;
    const mine = all?.find((f) => f.owner.toLowerCase() === (owner || "").toLowerCase());
    mine_[id] = mine ? { repo: mine.repo, url: mine.url } : null;
    showRepoSource(id);

    // 1. The fork
    let fork;
    if (!all) fork = step("wait", FORK, `GitHub's list of forks couldn't be loaded. <a href="${gh(UP)}/forks" target="_blank" rel="noopener">See the forks ↗</a>`, 1);
    else if (mine) fork = step("done", FORK, `<a href="${esc(mine.url)}" target="_blank" rel="noopener">${esc(mine.repo)} ↗</a>, forked from ${esc(UP)}`, 1);
    else fork = step("todo", FORK, owner ? `${esc(owner)} has no fork of ${esc(UP)} yet. Fork it on GitHub, then press Check again.` : `Fork ${esc(UP)} on GitHub, then choose your account here.`, 1);
    const pick = document.createElement("div");
    pick.className = "cg-row";
    const owners = [...new Set([...(all || []).map((f) => f.owner), ...(owner ? [owner] : [])])];
    pick.innerHTML = `<label>Account <select>${!owner ? '<option value="">Choose…</option>' : ""}${owners.map((o) => `<option${o === (mine?.owner || owner) ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`
      + (mine ? "" : `<a class="cg-btn" href="${gh(UP)}/fork" target="_blank" rel="noopener">Fork on GitHub ↗</a><button type="button" class="cg-btn cg-quiet">Check again</button>`);
    pick.querySelector("select").addEventListener("change", (e) => { if (e.target.value) localStorage.setItem(ownerKey(id), e.target.value); else localStorage.removeItem(ownerKey(id)); draw(); });
    pick.querySelector(".cg-quiet")?.addEventListener("click", () => { fresh = true; draw(); });
    fork.querySelector(".cg-text").append(pick);

    // 2. The clone
    let clone;
    if (!local) {
      clone = step("todo", CLONE, by(`${manual ? "Or have the Generate bridge clone it: ask" : "Cloning needs the Generate bridge. Ask"} your agent to <i>start the Generate bridge</i>, or run <code>${START}</code> in the webroot.`), 2);
      const row = document.createElement("div");
      row.className = "cg-row";
      row.innerHTML = `<button type="button" class="cg-btn">Copy the command</button><button type="button" class="cg-btn cg-quiet">Check again</button>`;
      row.firstChild.addEventListener("click", (e) => { navigator.clipboard?.writeText(START); e.target.textContent = "Copied"; });
      row.lastChild.addEventListener("click", draw);
      clone.querySelector(".cg-text").append(row);
    } else if (local.cloned) {
      const other = mine && local.origin && local.origin.toLowerCase() !== mine.repo.toLowerCase();
      clone = step("done", "On this computer", `Cloned to <code>${esc(local.path)}/</code> from ${esc(local.origin || "?")}${local.branch ? `, on ${esc(local.branch)}` : ""}${local.changes ? `, ${local.changes} changed file${local.changes > 1 ? "s" : ""}` : ""}.`
        + (other ? ` <b>It's not ${esc(mine.repo)}</b>: move ${esc(local.path)}/ aside to clone that one instead.` : ""), 2);
    } else if (local.here) {
      clone = step("todo", CLONE, `<code>${esc(local.path)}/</code> is here, but isn't a git clone. Move it aside to clone your fork.`, 2);
    } else {
      clone = step(mine ? "todo" : "wait", CLONE, manual ? by(mine ? "Or press Clone to have the bridge do it." : "")
        : mine ? `Not cloned yet. It goes in the webroot's <code>${esc(local.path)}/</code> folder, which CloudRoot doesn't commit.` : `Fork ${esc(what)} first, then clone it here.`, 2);
      if (mine) {
        const row = document.createElement("div");
        row.className = "cg-row";
        const b = Object.assign(document.createElement("button"), { type: "button", className: "cg-btn cg-go", textContent: `Clone ${mine.repo}` });
        const say = document.createElement("span");
        say.className = "cg-say";
        b.addEventListener("click", async () => {
          b.disabled = true; b.textContent = "Cloning…"; say.textContent = "";
          const r = await bridge("/api/repo/clone", { id, owner: mine.owner });
          if (r?.ok) { b.textContent = "Cloned"; location.reload(); return; }
          b.disabled = false; b.textContent = `Clone ${mine.repo}`;
          say.textContent = r ? `${r.error}${r.out ? `: ${r.out}` : ""}` : "The bridge stopped answering.";
        });
        row.append(b, say);
        clone.querySelector(".cg-text").append(row);
      }
    }
    // Once it's a clone, the steps are done: one panel, under the list, with the clone's status (the fork is the link above
    // the list). Until then, both steps, above it.
    const done = !!local?.cloned;
    box.classList.toggle("cg-below", done);
    if (done) box.replaceChildren(clone);
    else box.replaceChildren(...(title ? [Object.assign(document.createElement("h3"), { className: "cg-title", textContent: title })] : []), fork, clone);
    if (done && doneAfter) { if (doneAfter.nextElementSibling !== box) doneAfter.after(box); }
    else if (box.parentElement) {
      // Until then: under the list's header, or under the default list a list without its own shows first
      const head = (doneAfter || box.parentElement).querySelector(":scope > header");
      const at = head?.nextElementSibling?.classList.contains("gen-default") ? head.nextElementSibling : head;
      if (done) { if (box.parentElement.lastElementChild !== box) box.parentElement.append(box); }
      else if (at && box.previousElementSibling !== at) at.after(box);
    }
  }

  /** A step: its number (n), a check once it's done */
  function step(state, title, html, n) {
    const el = document.createElement("div");
    el.className = `cg-step cg-${state}`;
    el.innerHTML = `<span class="cg-mark" aria-hidden="true">${state === "done" ? "✓" : n}</span><div class="cg-text"><b>${esc(title)}</b><div>${html}</div></div>`;
    return el;
  }

  box.textContent = `Checking ${what}…`;
  draw();
  return box;
}
