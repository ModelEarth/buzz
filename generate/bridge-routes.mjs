// bridge-routes.mjs: the Movies page's routes (PLAN.md, phase 3), loaded by the scene builder's bridge
// (project/builder/bridge.mjs, port 8787) when this file is in the webroot, so Generate's code stays in buzz and the builder
// gets only a small hook. The bridge checks each request first (a local page, its X-Scene-Builder header), then gives the
// ones it doesn't answer itself to the function this file's default export returns.
//
//   GET  /api/movies                   reindexes the movies (movies.mjs) and answers movie/movies.json
//   POST /api/movie/copy   {path, name?}        copies a movie into buzz/movies/<name> (its folder name and "-copy" by default)
//   POST /api/movie/edit   {path, note, model?, permissionMode?}
//                                      runs the agent in the movie's folder, where it is (buzz/movies, scenes or content),
//                                      with the note as what to change, and streams its log as a build's is
//   GET  /api/movie/attach?path=       that log again: live while the agent runs, else the folder's build.log
//   POST /api/movie/stop   {path}       stops it
//   POST /api/movie/upload {path, to, topic?, confirm?}
//                                      moves a movie in buzz/movies to scenes/<topic>/<movie> (to: "goal-scene") or
//                                      content/movies/<movie> (to: "desktop-content"), then commits that folder alone in
//                                      that repo and pushes. Without confirm it changes nothing and answers what would be
//                                      committed, so the page can show it and ask first; pushes publish live sites.
//
// A path is a movie's folder from the webroot, as movies.json lists it. Only listed movies are acted on, and only ones in the
// three sources (not Home Garden, which buzz/worldseasons builds until it moves; not the archives).
import { spawn } from 'node:child_process';
import { readFile, writeFile, readdir, stat, rename, cp, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const INDEX = path.join(HERE, 'movie', 'movies.json');
const MAX_BODY = 64 * 1024;
const part = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9_-]/g, '-').replace(/-+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
// Never copied, and never committed: what only means something on the computer that made it
const LOCAL_ONLY = new Set(['.git', 'node_modules', 'build.log', 'build.jsonl', 'session.txt', 'timing.json', '.DS_Store']);
const DESTS = {
  'goal-scene': { repo: 'scenes', label: 'Goal Scene', at: (m, topic) => `scenes/${topic}/${m.folder}` },
  'desktop-content': { repo: 'content', label: 'Desktop Content', at: (m) => `content/movies/${m.folder}` },
};

export default function movieRoutes({ WEBROOT, AGENT, AGENT_NAME, jobs, send, follow, startJob, stopJob, git }) {
  const full = (rel) => path.join(WEBROOT, rel);
  /** The key a movie's agent run is kept under: the builder's own folder names where it has one, so a build and an edit
   *  can't run in the same folder at once (buzz/movies/x is the builder's movies/x, scenes/water/x its water/x). */
  const keyOf = (rel) => rel.startsWith('buzz/movies/') ? rel.slice('buzz/'.length) : rel.startsWith('scenes/') ? rel.slice('scenes/'.length) : rel;
  const busy = (rel) => { const j = jobs.get(keyOf(rel)); return j && !j.done; };

  /** Reindexes (movies.mjs) and reads the index */
  async function reindex() {
    await new Promise((done) => {
      const c = spawn(process.execPath, [path.join(HERE, 'movies.mjs')], { cwd: HERE });
      c.on('error', done); c.on('close', done);
    });
    return JSON.parse(await readFile(INDEX, 'utf8'));
  }
  /** A listed movie that can be acted on, or an error to send */
  async function movie(rel, { fresh = true } = {}) {
    rel = String(rel || '').replace(/^\/+|\/+$/g, '');
    const index = fresh || !existsSync(INDEX) ? await reindex() : JSON.parse(await readFile(INDEX, 'utf8'));
    const m = index.movies.find((x) => x.path === rel);
    if (!m) return { error: `${rel || 'That'} isn't a movie the index lists. Reload the Movies page.`, code: 404 };
    if (m.archived) return { error: `${rel} is an earlier build in an archive: copy it to work on it.`, code: 400 };
    if (!['buzz/movies/', 'scenes/', 'content/movies/'].some((d) => rel.startsWith(d))) return { error: `${m.title} is built elsewhere (${rel}): ${m.note || 'change it where its source is'}.`, code: 400 };
    const dir = full(rel);
    if (!dir.startsWith(WEBROOT + path.sep) || !existsSync(dir)) return { error: rel + ' is not here', code: 404 };
    return { m, dir };
  }
  async function body(req) {
    const chunks = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > MAX_BODY) return null; chunks.push(c); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return undefined; }
  }
  /** Files in a folder, from it, leaving out LOCAL_ONLY */
  async function files(dir, rel = '') {
    const out = [];
    for (const d of await readdir(path.join(dir, rel), { withFileTypes: true })) {
      if (LOCAL_ONLY.has(d.name)) continue;
      const r = rel ? `${rel}/${d.name}` : d.name;
      if (d.isDirectory()) out.push(...(await files(dir, r)));
      else if (d.isFile()) out.push({ path: r, size: (await stat(path.join(dir, r))).size });
    }
    return out;
  }
  async function readJson(f) { try { return JSON.parse(await readFile(f, 'utf8')); } catch { return {}; } }
  /** movie.json (PLAN.md, Metadata): what's given is set, the rest kept */
  async function stamp(dir, m, set) {
    const f = path.join(dir, 'movie.json'), now = await readJson(f);
    const next = { id: now.id || m.folder, title: now.title || m.title, ...(m.topic && !now.topic ? { topic: m.topic } : {}), ...now, ...set };
    await writeFile(f, JSON.stringify(next, null, 2) + '\n');
  }
  /** The repo a destination is in: its branch, remote and other uncommitted changes */
  async function repoState(repo) {
    const at = full(repo);
    if (!existsSync(path.join(at, '.git'))) return { error: `${repo}/ isn't a git clone here. ${repo === 'content' ? 'Clone your content fork from the Generate page first.' : 'The scene builder\'s bridge clones it when it needs a scene.'}` };
    const branch = (await git(['branch', '--show-current'], at)).out;
    const remote = (await git(['remote', 'get-url', 'origin'], at)).out;
    const pending = (await git(['status', '--porcelain'], at)).out.split('\n').filter(Boolean).length;
    return { at, branch, remote, pending };
  }

  return async function routes(req, res, p, url) {
    if (req.method === 'GET' && p === '/api/movies') {
      try { return send(res, 200, await reindex()), true; } catch (e) { return send(res, 500, { error: 'movies.mjs failed: ' + e.message }), true; }
    }
    if (req.method === 'GET' && p === '/api/movie/attach') {
      const rel = String(url.searchParams.get('path') || ''), key = keyOf(rel), state = jobs.get(key);
      if (state) return follow(res, state, key), true;
      const got = await movie(rel, { fresh: false });
      if (got.error) return send(res, got.code, { error: got.error }), true;
      try { return send(res, 200, await readFile(path.join(got.dir, 'build.log')), 'text/plain; charset=utf-8'), true; } catch { return send(res, 404, { error: 'no log yet' }), true; }
    }
    if (req.method !== 'POST' || !p.startsWith('/api/movie/')) return false;
    const b = await body(req);
    if (b === null) return send(res, 413, { error: 'too large' }), true;
    if (b === undefined) return send(res, 400, { error: 'bad json' }), true;

    if (p === '/api/movie/stop') {
      const key = keyOf(String(b.path || '')), state = jobs.get(key);
      if (!state || state.done) return send(res, 404, { error: 'nothing running in ' + b.path }), true;
      stopJob(state);
      return send(res, 200, { ok: true, stopping: b.path }), true;
    }

    const got = await movie(b.path);
    if (got.error) return send(res, got.code, { error: got.error }), true;
    const { m, dir } = got;

    if (p === '/api/movie/copy') {
      // Into buzz/movies/<name>: a new folder, never over one. Local-only records (logs, the agent's session) stay behind.
      const base = part(b.name) || part(m.folder + '-copy');
      let name = base;
      for (let i = 2; existsSync(full('buzz/movies/' + name)); i++) name = `${base}-${i}`;
      if (b.name && name !== part(b.name)) return send(res, 409, { error: `buzz/movies/${part(b.name)} is already there: choose another name.` }), true;
      const to = full('buzz/movies/' + name);
      await mkdir(path.dirname(to), { recursive: true });
      await cp(dir, to, { recursive: true, filter: (src) => !LOCAL_ONLY.has(path.basename(src)) });
      await stamp(to, m, { id: name, title: b.name ? String(b.name).slice(0, 80) : `${m.title} (copy)`, copiedFrom: m.path, destination: null });
      await reindex();
      return send(res, 200, { ok: true, path: 'buzz/movies/' + name, from: m.path }), true;
    }

    if (p === '/api/movie/edit') {
      // In place: an uploaded movie is edited where it lives (PLAN.md), so the change shows in its repo as uncommitted
      const note = String(b.note || '').trim().slice(0, 4000);
      if (!note) return send(res, 400, { error: 'Say what to change first.' }), true;
      const key = keyOf(m.path);
      if (busy(m.path)) return send(res, 409, { error: 'The agent is already working in ' + m.path }), true;
      let session = '';
      try { session = (await readFile(path.join(dir, 'session.txt'), 'utf8')).trim(); } catch {}
      if (!/^[\w-]{8,80}$/.test(session)) session = '';
      // What was asked goes in the folder's AGENTS.md first (what the scene builder's later builds of it follow), dated
      const agents = path.join(dir, 'AGENTS.md'), had = await readFile(agents, 'utf8').catch(() => '');
      await writeFile(agents, (had ? had.replace(/\s*$/, '\n\n') : '# AGENTS.md\n\nWhat was asked for after this scene was first built. A later build follows it.\n\n') + `## ${new Date().toISOString().slice(0, 10)}\n\n${note}\n`);
      const instruction = `Change the movie (a scene) in this folder, ${m.path} in the webroot, as the last dated entry in its AGENTS.md asks: ${note}${/[.!?]$/.test(note) ? '' : '.'}`
        + " Read this folder's AGENTS.md first and follow it: it has what was asked for after the scene was first built."
        + (existsSync(path.join(dir, 'prompt.md')) ? ' prompt.md has what it was first built from: keep to it where nothing later asks otherwise.' : '')
        + ' Change only this folder, and leave AGENTS.md as it is.';
      const job = { model: b.model, permissionMode: b.permissionMode };
      return follow(res, startJob(key, dir, '', job, { instruction, session, fresh: !session, phase: 'edit' }), key), true;
    }

    if (p === '/api/movie/upload') {
      // Only from buzz/movies: an uploaded movie is edited where it is, and its repo's own changes are pushed there
      if (m.source !== 'movies') return send(res, 400, { error: `${m.path} is already in ${m.source === 'scenes' ? 'the scenes repo' : 'your content repo'}: commit its changes there.` }), true;
      const dest = DESTS[b.to];
      if (!dest) return send(res, 400, { error: 'Choose Goal Scene or Desktop Content.' }), true;
      if (busy(m.path)) return send(res, 409, { error: 'The agent is still working in ' + m.path + ': wait for it to finish.' }), true;
      const topic = part(b.topic || m.topic || 'new');
      if (b.to === 'goal-scene' && (!topic || topic === 'archive')) return send(res, 400, { error: 'Choose a topic folder for the scene.' }), true;
      const repo = await repoState(dest.repo);
      if (repo.error) return send(res, 409, { error: repo.error }), true;
      const to = dest.at(m, topic), inRepo = to.slice(dest.repo.length + 1);
      if (existsSync(full(to))) return send(res, 409, { error: `${to} is already there. Edit that one, or Copy this movie under another name first.` }), true;
      // What would be committed: the movie's files, less what the repo ignores
      const list = (await files(dir)).map((f) => ({ ...f, path: `${inRepo}/${f.path}` }));
      const ignored = new Set((await new Promise((done) => {
        const c = spawn('git', ['check-ignore', '--no-index', '--stdin'], { cwd: repo.at });
        let o = ''; c.stdout.on('data', (d) => (o += d)); c.on('error', () => done('')); c.on('close', () => done(o));
        c.stdin.end(list.map((f) => f.path).join('\n') + '\n');
      })).split('\n').filter(Boolean));
      const commit = list.filter((f) => !ignored.has(f.path));
      if (!commit.some((f) => f.path === `${inRepo}/movie.json`)) commit.push({ path: `${inRepo}/movie.json`, size: 0, made: true }); // made on the way (stamp)
      const message = `Add ${m.title} (${inRepo}) from Generate`;
      const plan = { from: m.path, to, destination: dest.label, repo: dest.repo, branch: repo.branch, remote: repo.remote, otherChanges: repo.pending, message, files: commit, bytes: commit.reduce((n, f) => n + f.size, 0), left: list.length - commit.filter((f) => !f.made).length };
      if (commit.length < 2) return send(res, 400, { error: m.path + ' has no files to upload.' }), true;
      if (!b.confirm) return send(res, 200, { ok: true, preview: true, ...plan }), true;

      // Confirmed: move it, mark where it went, commit that folder alone, push
      await mkdir(path.dirname(full(to)), { recursive: true });
      await rename(dir, full(to));
      await stamp(full(to), m, { topic: b.to === 'goal-scene' ? topic : m.topic || null, destination: b.to });
      const excl = [...LOCAL_ONLY].flatMap((n) => [`:(exclude,glob)${inRepo}/**/${n}`, `:(exclude,glob)${inRepo}/**/${n}/**`]);
      const steps = [];
      const step = async (args) => { const r = await git(args, repo.at); steps.push({ cmd: 'git ' + args.join(' '), code: r.code, out: r.out.slice(-1200) }); return r.code === 0; };
      const added = await step(['add', '--', inRepo, ...excl]);
      const committed = added && await step(['commit', '-m', message, '--only', '--', inRepo]);
      const pushed = committed && await step(['push', 'origin', 'HEAD']);
      await reindex();
      return send(res, committed ? 200 : 500, { ok: pushed, moved: true, committed, pushed, ...plan, steps,
        ...(pushed ? {} : { error: committed ? `Committed in ${dest.repo}, but the push failed: push it from ${dest.repo}/ when you can.` : `Moved to ${to}, but the commit failed: see the steps.` }) }), true;
    }
    return false;
  };
}
