// bridge.mjs: lets Generate's pages (buzz/generate) do what a static page can't, on this computer: clone the user's fork of
// DesktopFolders/content into the webroot's content/ folder, and index the movies (movies.mjs). Run "node bridge.mjs" here.
// It answers only pages on local names (localhost, *.localhost, 127.0.0.1) that send the X-Generate header, and it runs git
// and movies.mjs only, with fixed arguments. PLAN.md: its routes can join the scene builder's bridge (project/builder) later.
//
// Settings (optional environment variables):
//   GENERATE_PORT  default 8788
//   CONTENT_DIR    where the content repo is cloned. Default: the webroot's content/ folder (../../content from here)
import http from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.GENERATE_PORT || 8788);
const WEBROOT = path.resolve(HERE, '..', '..');
const CONTENT = path.resolve(process.env.CONTENT_DIR || path.join(WEBROOT, 'content'));
const UPSTREAM = 'DesktopFolders/content';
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

/** The local clone: { here, path, origin, upstream, branch, changes } */
async function contentStatus() {
  const rel = path.relative(WEBROOT, CONTENT) || '.';
  if (!existsSync(path.join(CONTENT, '.git'))) return { here: existsSync(CONTENT), cloned: false, path: rel };
  const git = (...a) => run('git', ['-C', CONTENT, ...a]).then((r) => (r.code === 0 ? r.out : ''));
  const [origin, upstream, branch, changes] = await Promise.all([git('remote', 'get-url', 'origin'), git('remote', 'get-url', 'upstream'), git('branch', '--show-current'), git('status', '--porcelain')]);
  return { here: true, cloned: true, path: rel, origin: repoOf(origin), upstream: repoOf(upstream), branch, changes: changes ? changes.split('\n').length : 0 };
}
// The GitHub account signed in on this computer (GitHub CLI, else git's github.user), so the page knows which fork is the user's
let account = null;
const whoAmI = () => (account ||= run('gh', ['api', 'user', '--jq', '.login']).then((r) => (r.code === 0 && OWNER.test(r.out) ? r.out : run('git', ['config', '--get', 'github.user']).then((g) => (OWNER.test(g.out) ? g.out : null)))));
const index = () => run(process.execPath, [path.join(HERE, 'movies.mjs')], HERE);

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
    if (req.method === 'GET' && p === '/api/content') return send(res, 200, { ...(await contentStatus()), account: await whoAmI() });
    if (req.method === 'POST' && p === '/api/content/clone') {
      // Clones https://github.com/<owner>/content into content/, adds DesktopFolders/content as upstream, then indexes the movies
      const { owner } = await readBody(req);
      if (!OWNER.test(String(owner || ''))) return send(res, 400, { error: 'not a GitHub account name' });
      if (existsSync(CONTENT)) return send(res, 409, { error: `${path.relative(WEBROOT, CONTENT)}/ is already here`, status: await contentStatus() });
      if (busy) return send(res, 409, { error: 'busy: try again in a moment' });
      busy = true;
      try {
        const c = await run('git', ['clone', `https://github.com/${owner}/content.git`, CONTENT]);
        if (c.code !== 0) return send(res, 502, { error: 'git clone failed', out: c.out });
        if (owner.toLowerCase() !== UPSTREAM.split('/')[0].toLowerCase()) await run('git', ['-C', CONTENT, 'remote', 'add', 'upstream', `https://github.com/${UPSTREAM}.git`]);
        const i = await index();
        return send(res, 200, { ok: true, out: c.out, indexed: i.out, status: await contentStatus() });
      } finally { busy = false; }
    }
    if (req.method === 'POST' && p === '/api/index') {
      const i = await index();
      return send(res, i.code === 0 ? 200 : 500, { ok: i.code === 0, out: i.out });
    }
    return send(res, 404, { error: 'not found' });
  } catch (e) {
    return send(res, 400, { error: String(e.message || e) });
  }
}).listen(PORT, '127.0.0.1', () => console.log(`Generate bridge: http://localhost:${PORT} (content: ${CONTENT})`));
