// bridge.mjs: lets Generate's pages (buzz/generate) do what a static page can't, on this computer: clone the user's forks into
// the webroot (DesktopFolders/content as content/, DreamStudioCode/buzz-studio as buzz-studio/, PLAN.md), and index the movies
// (movies.mjs), add and edit the episodes in the user's own list (content/episodes.json, with an icon found or chosen for each),
// and edit the goals list's entries (project/goals/world/episodes.js).
// Run "node bridge.mjs" here.
// It answers only pages on local names (localhost, *.localhost, 127.0.0.1) that send the X-Generate header, and it runs git
// and movies.mjs only, with fixed arguments. PLAN.md: its routes can join the scene builder's bridge (project/builder) later.
//
// Settings (optional environment variables):
//   GENERATE_PORT  default 8788
//   CONTENT_DIR      where the content repo is cloned. Default: the webroot's content/ folder (../../content from here)
//   BUZZ_STUDIO_DIR  where buzz-studio is cloned. Default: the webroot's buzz-studio/ folder, beside buzz
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.GENERATE_PORT || 8788);
const WEBROOT = path.resolve(HERE, '..', '..');
// The repos the pages guide the user to fork and clone: where each goes, and the repo it's a fork of
const REPOS = {
  content: { dir: path.resolve(process.env.CONTENT_DIR || path.join(WEBROOT, 'content')), upstream: 'DesktopFolders/content' },
  'buzz-studio': { dir: path.resolve(process.env.BUZZ_STUDIO_DIR || path.join(WEBROOT, 'buzz-studio')), upstream: 'DreamStudioCode/buzz-studio', apps: true },
};
const OWNER = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/; // a GitHub account name
const LOCAL = /^(localhost|([a-z0-9-]+\.)+localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i;
const originOk = (o) => { try { const u = new URL(o); return /^https?:$/.test(u.protocol) && LOCAL.test(u.host); } catch { return false; } };

function send(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}
/** Runs a command with fixed arguments (no shell): { code, out } */
function run(cmd, args, cwd = WEBROOT) {
  return new Promise((done) => {
    let out = '';
    const c = spawn(cmd, args, { cwd, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });
    c.stdout.on('data', (d) => (out += d));
    c.stderr.on('data', (d) => (out += d));
    c.on('error', (e) => done({ code: -1, out: String(e.message) }));
    c.on('close', (code) => done({ code, out: out.trim() }));
  });
}
const repoOf = (url) => url.match(/github\.com[/:]([^/]+\/[^/.]+?)(?:\.git)?\/?$/i)?.[1] || null;

/** A repo's local clone: { id, here, cloned, path, origin, upstream, branch, changes }, and for buzz-studio its apps: each
 *  folder with a manifest.json, as { folder, id, name, version } */
async function repoStatus(id) {
  const r = REPOS[id], rel = path.relative(WEBROOT, r.dir) || '.';
  if (!existsSync(path.join(r.dir, '.git'))) return { id, here: existsSync(r.dir), cloned: false, path: rel };
  const git = (...a) => run('git', ['-C', r.dir, ...a]).then((x) => (x.code === 0 ? x.out : ''));
  const [origin, upstream, branch, changes] = await Promise.all([git('remote', 'get-url', 'origin'), git('remote', 'get-url', 'upstream'), git('branch', '--show-current'), git('status', '--porcelain')]);
  const status = { id, here: true, cloned: true, path: rel, origin: repoOf(origin), upstream: repoOf(upstream), branch, changes: changes ? changes.split('\n').length : 0 };
  if (r.apps) status.apps = await apps(r.dir);
  return status;
}
async function apps(dir) {
  const found = [];
  for (const d of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (!d.isDirectory() || d.name.startsWith('.')) continue;
    try {
      const m = JSON.parse(await readFile(path.join(dir, d.name, 'manifest.json'), 'utf8'));
      found.push({ folder: d.name, id: m.id || null, name: m.name || d.name, version: m.version || null });
    } catch {}
  }
  return found;
}
// The GitHub account signed in on this computer (GitHub CLI, else git's github.user), so the page knows which fork is the user's
let account = null;
const whoAmI = () => (account ||= run('gh', ['api', 'user', '--jq', '.login']).then((r) => (r.code === 0 && OWNER.test(r.out) ? r.out : run('git', ['config', '--get', 'github.user']).then((g) => (OWNER.test(g.out) ? g.out : null)))));
const index = () => run(process.execPath, [path.join(HERE, 'movies.mjs')], HERE);

// ---- The episode lists' entries: adding to and editing the user's own list (content/episodes.json), and editing the goals list
// (project/goals/world/episodes.js). AGENTS.md here says how an episode and its icon are made.
const TOPIC_COLORS = { water: '#2f6f9f', location: '#7a4fa0', garden: '#4f8a3c', ancient: '#9a6a2f', world: '#9a6a2f', city: '#556677', holiday: '#a33a3a' };
const GOALS = path.join(WEBROOT, 'project', 'goals', 'world');
const GOAL_ICONS = path.join(GOALS, 'img', 'icons'); // the goals' icons, white on their goal's color: also the icons a user can pick
// A scene topic's icon, among the goals' icons, when its page has none (scenes/<topic>/...)
const TOPIC_ICONS = { water: 'water', garden: 'home', location: 'economy', city: 'transit', world: 'space', ancient: 'open', holiday: 'peace' };
// When nothing fits: a framed landscape, the sign of a scene (white, as the goals' icons are)
const SCENE_SVG = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240' fill='none' stroke='#fff' stroke-width='16' stroke-linejoin='round' stroke-linecap='round'><rect x='28' y='48' width='184' height='144' rx='18'/><path d='M44 176l52-60 36 40 24-26 40 46'/><circle cx='160' cy='92' r='16' fill='#fff' stroke='none'/></svg>`;
const svgData = (svg) => `data:image/svg+xml,${encodeURIComponent(svg.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim()).replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',')}`;
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'episode';
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}\\s*=\\s*["']([^"']*)["']`, 'i'))?.[1];

/** The goals' icons a user can pick: their names (img/icons/<name>.svg in project/goals/world) */
async function goalIcons() {
  return (await readdir(GOAL_ICONS).catch(() => [])).filter((f) => /^[a-z0-9-]+\.svg$/.test(f)).map((f) => f.slice(0, -4)).sort();
}
/** A goal's icon as a data: URL, so it works wherever the list is read */
async function goalIcon(name) {
  if (!/^[a-z0-9-]+$/.test(name)) return null;
  const svg = await readFile(path.join(GOAL_ICONS, `${name}.svg`), 'utf8').catch(() => null);
  return svg ? svgData(svg) : null;
}
/** A page's icon and theme color, from its <head>: { icon (href as written), color } */
function headOf(html) {
  const links = html.match(/<link\b[^>]*>/gi) || [];
  const icon = links.map((t) => ({ rel: (attr(t, 'rel') || '').toLowerCase(), href: attr(t, 'href') })).find((l) => /(^|\s)(icon|shortcut icon|apple-touch-icon)(\s|$)/.test(l.rel) && l.href)?.href;
  const meta = (html.match(/<meta\b[^>]*>/gi) || []).find((t) => (attr(t, 'name') || '').toLowerCase() === 'theme-color');
  return { icon, color: meta ? attr(meta, 'content') : null };
}
const usable = (href) => href && !/^data:[^,]*,\s*$/i.test(href.trim()); // data:, (or data:image/x-icon;,) is a page's way of saying it has no icon
async function loads(url) {
  try {
    const r = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(8000) });
    return r.ok && /^image\//i.test(r.headers.get('content-type') || '');
  } catch { return false; }
}
/** Up to three characters the user typed for an icon, drawn white and centered, as a data: URL */
function lettersIcon(text) {
  const chars = Array.from(String(text || '').replace(/[\p{C}]/gu, '').trim());
  if (!chars.length) throw new Error('Type one to three characters for the icon.');
  if (chars.length > 3) throw new Error('An icon has at most three characters.');
  const xml = chars.join('').replace(/[&<>'"]/g, (c) => `&#${c.charCodeAt(0)};`);
  // A rough width, in ems, so wide characters (W, M, emoji) still fit: the size is lowered to fit the icon's width, and what
  // the estimate misses is squeezed (by at most a quarter) rather than spilling off it
  const em = chars.reduce((w, c) => w + (/[WMmw@%]/.test(c) || c.codePointAt(0) > 0x2000 ? 0.95 : /[iljtfrI1.,:;!|' ]/.test(c) ? 0.38 : /[A-Z0-9]/.test(c) ? 0.72 : 0.58), 0);
  const size = Math.min([0, 216, 176, 152][chars.length], Math.floor(232 / (em * 0.75)));
  const fit = em * size > 232 ? ` textLength='232' lengthAdjust='spacingAndGlyphs'` : '';
  return svgData(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 240'><text x='120' y='128' text-anchor='middle' dominant-baseline='central' fill='#fff' font-family='system-ui,-apple-system,Segoe UI,Helvetica,Arial,sans-serif' font-weight='700' font-size='${size}'${fit}>${xml}</text></svg>`);
}
/** An episode's icon, as AGENTS.md here says. pick: "text" (the characters the user typed, text), or one of the goals' icons,
 *  chosen on the page; else ("auto") the page's own favicon (a full URL or a data: URL, never a relative path), else
 *  /favicon.ico on its site, else its topic's goal icon, else the scene icon. Letters only when the user types them. */
async function iconFor(pick, { page, html, topic }, text) {
  const { icon, color } = headOf(html || '');
  if (pick === 'text') return { icon: lettersIcon(text), color, how: 'the characters you typed' };
  if (pick && pick !== 'auto') {
    const own = await goalIcon(pick);
    if (!own) throw new Error(`There's no icon called ${pick}.`);
    return { icon: own, color, how: `the ${pick} icon` };
  }
  if (usable(icon)) {
    if (/^data:/i.test(icon)) return { icon, color, how: "the page's own icon" };
    if (/^https?:/i.test(page)) {
      const abs = new URL(icon, page).href;
      if (await loads(abs)) return { icon: abs, color, how: "the page's own icon" };
    }
  }
  if (/^https?:/i.test(page)) {
    const fav = new URL('/favicon.ico', page).href;
    if (await loads(fav)) return { icon: fav, color, how: "its site's favicon.ico" };
  }
  const own = TOPIC_ICONS[topic] && (await goalIcon(TOPIC_ICONS[topic]));
  if (own) return { icon: own, color, how: `the ${TOPIC_ICONS[topic]} icon, for ${topic} scenes` };
  return { icon: svgData(SCENE_SVG), color, how: 'the scene icon' };
}

/** A link the user gave: a path on this site (/scenes/water/...), which has to be in the webroot (a folder gets its trailing /),
 *  or a full URL on another site (an external episode). { page, html (its page, for its icon), topic, host } */
async function resolvePage(page) {
  page = String(page || '').trim();
  if (/^https?:\/\//i.test(page)) {
    try { page = new URL(page).href; } catch { throw new Error("That link isn't a web address."); }
    let html = '';
    try { const r = await fetch(page, { redirect: 'follow', signal: AbortSignal.timeout(10000) }); if (r.ok) html = await r.text(); } catch {}
    return { page, html, topic: null, host: new URL(page).host };
  }
  if (!/^\/[A-Za-z0-9._~\/-]*$/.test(page) || page.includes('..')) throw new Error('Paste a link that starts with / (a path on this site) or https://.');
  const local = path.join(WEBROOT, page);
  const s = await stat(local).catch(() => null);
  if (!s) throw new Error(`Nothing is at ${page} in the webroot.`);
  let html = '';
  if (s.isDirectory()) {
    if (!page.endsWith('/')) page += '/';
    html = await readFile(path.join(local, 'index.html'), 'utf8').catch(() => '');
    if (!html) throw new Error(`${page} has no index.html.`);
  } else if (page.endsWith('.html')) html = await readFile(local, 'utf8');
  return { page, html, topic: page.match(/^\/scenes\/([^/]+)\//)?.[1] || null, host: null };
}
const clean = (s, most, what) => {
  s = String(s ?? '').trim().replace(/\s+/g, ' ');
  if (s.length > most) throw new Error(`Keep ${what} to ${most} characters.`);
  return s;
};
const defaultLine = ({ host, topic }) => (host ? `Website · ${host}` : topic ? `Scene · ${topic}` : 'Scene');

/** The studio an episode names (creator): a key in studios.json here, or "" for none */
async function studioKey(creator) {
  const key = String(creator || '').trim();
  if (!key) return '';
  const studios = JSON.parse(await readFile(path.join(HERE, 'studios.json'), 'utf8'));
  if (!Object.hasOwn(studios, key)) throw new Error(`There's no studio called ${key} in studios.json.`);
  return key;
}
/** The default episode list, ModelEarth/content's, which My Desktop shows until the user's content repo has its own */
const DEFAULT_EPISODES = 'https://raw.githubusercontent.com/ModelEarth/content/main/episodes.json';
/** Copies the default list into the user's content repo as content/episodes.json, uncommitted, when it has none yet */
async function copyDefaultEpisodes() {
  const dir = REPOS.content.dir, file = path.join(dir, 'episodes.json');
  if (!existsSync(path.join(dir, '.git'))) throw new Error('Clone your content repo first.');
  if (existsSync(file)) throw new Error('content/episodes.json is already there: reload the page to see it.');
  const r = await fetch(DEFAULT_EPISODES, { signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!r?.ok) throw new Error("ModelEarth/content's episodes.json couldn't be fetched from GitHub.");
  let got;
  try { got = await r.json(); } catch { throw new Error("ModelEarth/content's episodes.json isn't JSON."); }
  const episodes = Array.isArray(got) ? got : got?.episodes;
  if (!Array.isArray(episodes) || !episodes.every((e) => e && typeof e.story === 'string' && typeof e.page === 'string')) throw new Error("ModelEarth/content's episodes.json isn't an episode list.");
  const data = Array.isArray(got) ? { title: 'My Desktop', episodes } : got;
  await writeFile(file, JSON.stringify(data, null, 2) + '\n');
  return { copied: episodes.length, from: DEFAULT_EPISODES };
}
async function readContent() {
  const dir = REPOS.content.dir, file = path.join(dir, 'episodes.json');
  if (!existsSync(path.join(dir, '.git'))) throw new Error('Clone your content repo first.');
  let data = { title: 'My Desktop', episodes: [] };
  if (existsSync(file)) {
    const got = JSON.parse(await readFile(file, 'utf8'));
    data = Array.isArray(got) ? { episodes: got } : { ...got, episodes: got.episodes || [] };
  }
  return { file, data, save: () => writeFile(file, JSON.stringify(data, null, 2) + '\n') };
}

/** Adds { name, page, line, icon } to the content repo's episodes.json. icon: one of the goals' icons, "auto", or "text" (with
 *  iconText, up to three characters). */
async function addEpisode({ name, page, line, icon: pick, iconText, creator }) {
  creator = await studioKey(creator);
  name = clean(name, 80, 'the name');
  if (!name) throw new Error('Give the episode a name.');
  line = clean(line, 120, 'the second line');
  const at = await resolvePage(page), { data, save } = await readContent();
  if (data.episodes.some((e) => e.page === at.page)) throw new Error(`${at.page} is already in your list.`);
  let story = slug(name), n = 2;
  while (data.episodes.some((e) => e.story === story)) story = `${slug(name)}-${n++}`;
  const { icon, color, how } = await iconFor(pick, at, iconText);
  const episode = { story, title: name, label: name, line: line || defaultLine(at), page: at.page, icon, color: color || TOPIC_COLORS[at.topic] || '#4a6a82', ...(creator ? { creator } : {}) };
  data.episodes.push(episode);
  await save();
  return { episode, href: episode.page, icon: how };
}

/** Edits an episode: list "content" (episodes.json: its name, second line, link and icon; icon "keep" leaves it) or "goals"
 *  (episodes.js: its name in the list, second line and link; its icon is its goal's). Returns the episode as saved, and href,
 *  its page as a path on this site or a full URL. */
async function editEpisode({ list, story, name, line, page, icon: pick, iconText, creator }) {
  creator = await studioKey(creator);
  name = clean(name, 80, 'the name');
  if (!name) throw new Error('Give the episode a name.');
  line = clean(line, 120, 'the second line');
  const at = await resolvePage(page);
  if (list === 'content') {
    const { data, save } = await readContent();
    const e = data.episodes.find((x) => x.story === story);
    if (!e) throw new Error(`${story} isn't in your list.`);
    if (data.episodes.some((x) => x !== e && x.page === at.page)) throw new Error(`${at.page} is already in your list.`);
    const moved = e.page !== at.page;
    Object.assign(e, { title: name, label: name, line: line || defaultLine(at), page: at.page });
    if (creator) e.creator = creator; else delete e.creator;
    let how = 'kept';
    if ((pick && pick !== 'keep') || !e.icon) {
      const got = await iconFor(pick === 'keep' ? 'auto' : pick, at, iconText);
      e.icon = got.icon; how = got.how;
      if (moved && got.color) e.color = got.color;
    }
    await save();
    return { episode: e, href: e.page, icon: how };
  }
  if (list === 'goals') return editGoal(story, { name, line, at, creator });
  throw new Error('No such list.');
}

/** Puts a list's episodes in a new order: order, every episode's story, each once. list "content" (episodes.json) or "goals"
 *  (episodes.js, one line each: the lines move, comments and all; its intro stays first). */
async function orderEpisodes({ list, order }) {
  if (!Array.isArray(order) || !order.every((x) => typeof x === 'string')) throw new Error('Give the new order as a list of stories.');
  const same = (have) => have.length === order.length && new Set(order).size === order.length && have.every((x) => order.includes(x));
  if (list === 'content') {
    const { data, save } = await readContent();
    if (!same(data.episodes.map((e) => e.story))) throw new Error('The list has changed since the page loaded: reload it and try again.');
    data.episodes.sort((a, b) => order.indexOf(a.story) - order.indexOf(b.story));
    await save();
    return { order };
  }
  if (list === 'goals') {
    const file = path.join(GOALS, 'episodes.js');
    const src = await readFile(file, 'utf8');
    const block = src.match(/^export const EPISODES = \[\n([\s\S]*?)^\];/m);
    if (!block) throw new Error("episodes.js doesn't have its EPISODES list where it's expected.");
    const lines = block[1].split('\n'), storyOf = (l) => l.match(/^\s*\{\s*story:\s*"([^"]+)"/)?.[1];
    const slots = lines.map((l, i) => (storyOf(l) ? i : -1)).filter((i) => i >= 0);
    const rows = new Map(slots.map((i) => [storyOf(lines[i]), lines[i]]));
    if (!same([...rows.keys()])) throw new Error('The list has changed since the page loaded: reload it and try again.');
    const intros = [...rows].filter(([, l]) => /\bintro:\s*true\b/.test(l)).map(([k]) => k);
    if (intros.some((k, i) => order[i] !== k)) throw new Error('The intro (Home Garden) stays first.');
    slots.forEach((at, i) => { lines[at] = rows.get(order[i]); });
    await writeFile(file, src.replace(block[1], () => lines.join('\n')));
    return { order };
  }
  throw new Error('No such list.');
}

/** Rewrites one entry of EPISODES in project/goals/world/episodes.js, which is one line each: its label (the name in the list),
 *  line (removed when empty, so the list shows its goal), creator (its studio, removed for none) and page (written relative
 *  to episodes.js, as the others are). */
async function editGoal(story, { name, line, at, creator }) {
  if (at.host) throw new Error('A goals episode links to a page on this site: give a path that starts with /.');
  const file = path.join(GOALS, 'episodes.js');
  const src = await readFile(file, 'utf8');
  const list = src.match(/^export const EPISODES = \[\n([\s\S]*?)^\];/m);
  if (!list) throw new Error("episodes.js doesn't have its EPISODES list where it's expected.");
  const lines = list[1].split('\n'), i = lines.findIndex((l) => l.includes(`story: ${JSON.stringify(story)}`));
  if (i < 0) throw new Error(`${story} isn't in the goals list.`);
  const row = lines[i], open = row.indexOf('{'), close = row.lastIndexOf('}', row.includes('//') ? row.indexOf('//') : row.length);
  let body = row.slice(open + 1, close);
  const STR = '"(?:[^"\\\\]|\\\\.)*"';
  // Sets key to value: in place, else before the first of `before` it has, else at the end
  const set = (key, value, ...before) => {
    const re = new RegExp(`(\\b${key}:\\s*)${STR}`);
    if (re.test(body)) { body = body.replace(re, (m, k) => k + JSON.stringify(value)); return; }
    const b = before.find((x) => new RegExp(`,\\s*${x}:`).test(body));
    if (b) body = body.replace(new RegExp(`,(\\s*)${b}:`), (m, sp) => `, ${key}: ${JSON.stringify(value)},${sp}${b}:`);
    else body = body.replace(/\s*$/, () => `, ${key}: ${JSON.stringify(value)} `);
  };
  const drop = (key) => { body = body.replace(new RegExp(`,\\s*${key}:\\s*${STR}`), ''); };
  let rel = path.relative(GOALS, path.join(WEBROOT, at.page)).split(path.sep).join('/');
  if (at.page.endsWith('/')) rel += '/';
  set('label', name, 'line', 'intro', 'goal', 'name', 'page');
  if (line) set('line', line, 'intro', 'goal', 'name', 'page'); else drop('line');
  if (creator) set('creator', creator, 'page'); else drop('creator');
  set('page', rel || './');
  lines[i] = row.slice(0, open + 1) + body + row.slice(close);
  await writeFile(file, src.replace(list[1], () => lines.join('\n')));
  const get = (key) => body.match(new RegExp(`\\b${key}:\\s*(${STR})`))?.[1];
  return { episode: { story, title: get('title') && JSON.parse(get('title')), label: name, line: line || null, page: rel, creator: creator || null }, href: at.page, icon: "its goal's" };
}

async function readBody(req) {
  let s = '';
  for await (const c of req) { s += c; if (s.length > 10000) throw new Error('too big'); }
  return s ? JSON.parse(s) : {};
}

let busy = false;
http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !originOk(origin)) return send(res, 403, { error: 'origin not allowed' });
  if (origin) { res.setHeader('Access-Control-Allow-Origin', origin); res.setHeader('Vary', 'Origin'); }
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Generate');
    res.setHeader('Access-Control-Max-Age', '600');
    if (req.headers['access-control-request-private-network']) res.setHeader('Access-Control-Allow-Private-Network', 'true');
    res.writeHead(204); return res.end();
  }
  if (req.headers['x-generate'] !== '1') return send(res, 403, { error: 'missing header' });
  const p = new URL(req.url, 'http://localhost').pathname;
  try {
    if (req.method === 'GET' && p === '/api/health') return send(res, 200, { ok: true, webroot: WEBROOT, busy });
    if (req.method === 'GET' && p === '/api/repo') {
      const id = new URL(req.url, 'http://localhost').searchParams.get('id');
      if (!Object.hasOwn(REPOS, id)) return send(res, 400, { error: 'no such repo' });
      return send(res, 200, { ...(await repoStatus(id)), account: await whoAmI() });
    }
    if (req.method === 'POST' && p === '/api/repo/clone') {
      // Clones https://github.com/<owner>/<repo> into its folder, adds the repo it's a fork of as upstream, then indexes the movies
      const { id, owner } = await readBody(req);
      if (!Object.hasOwn(REPOS, id)) return send(res, 400, { error: 'no such repo' });
      if (!OWNER.test(String(owner || ''))) return send(res, 400, { error: 'not a GitHub account name' });
      const r = REPOS[id], name = r.upstream.split('/')[1];
      if (existsSync(r.dir)) return send(res, 409, { error: `${path.relative(WEBROOT, r.dir)}/ is already here`, status: await repoStatus(id) });
      if (busy) return send(res, 409, { error: 'busy: try again in a moment' });
      busy = true;
      try {
        const c = await run('git', ['clone', `https://github.com/${owner}/${name}.git`, r.dir]);
        if (c.code !== 0) return send(res, 502, { error: 'git clone failed', out: c.out });
        if (owner.toLowerCase() !== r.upstream.split('/')[0].toLowerCase()) await run('git', ['-C', r.dir, 'remote', 'add', 'upstream', `https://github.com/${r.upstream}.git`]);
        const i = await index();
        return send(res, 200, { ok: true, out: c.out, indexed: i.out, status: await repoStatus(id) });
      } finally { busy = false; }
    }
    if (req.method === 'GET' && p === '/api/icons') return send(res, 200, { icons: await goalIcons() });
    if (req.method === 'POST' && p === '/api/episodes/copy-default') {
      try { return send(res, 200, { ok: true, ...(await copyDefaultEpisodes()) }); }
      catch (e) { return send(res, 400, { error: String(e.message || e) }); }
    }
    if (req.method === 'POST' && p === '/api/episodes/order') {
      try { return send(res, 200, { ok: true, ...(await orderEpisodes(await readBody(req))) }); }
      catch (e) { return send(res, 400, { error: String(e.message || e) }); }
    }
    if (req.method === 'POST' && (p === '/api/episodes/add' || p === '/api/episodes/edit')) {
      try { return send(res, 200, { ok: true, ...(await (p.endsWith('add') ? addEpisode : editEpisode)(await readBody(req))) }); }
      catch (e) { return send(res, 400, { error: String(e.message || e) }); }
    }
    if (req.method === 'POST' && p === '/api/index') {
      const i = await index();
      return send(res, i.code === 0 ? 200 : 500, { ok: i.code === 0, out: i.out });
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 400, { error: String(e.message || e) });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Generate bridge: http://localhost:${PORT} | ${Object.entries(REPOS).map(([id, r]) => `${id}: ${r.dir}`).join(' | ')}`));
