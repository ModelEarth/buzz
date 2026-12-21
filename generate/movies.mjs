// movies.mjs: indexes the movies Generate can list (PLAN.md, The Movies page) into movie/movies.json, which movie/index.html
// reads. A static site can't list folders, so this does it on this computer: run "node movies.mjs" in buzz/generate after a
// movie is added, copied or moved. The bridge's Movies routes (bridge-routes.mjs) run it before and after each change.
//
// Sources, each a folder of the webroot (the folder that holds buzz):
//   buzz/movies     In production: movies in their first round, as <movie>, here until Upload Changes moves them, with
//                   earlier builds (the scene builder's Regenerate) in archive/
//   scenes          Goal Scenes: the scenes repo (ModelEarth/scenes), as <topic>/<movie>, with earlier builds in archive/
//   content/movies  Desktop Content: the movies folder of the user's fork of DesktopFolders/content (cloned to the webroot
//                   as content/), as <movie>
//   buzz/worldseasons/spring   Home Garden, until it moves to scenes/garden/craftsman (PLAN.md)
//
// A movie is a folder with index.html, movie.json or prompt.md in it, at its source's depth (<movie> or <topic>/<movie>).
// What's listed: its title (movie.json, else README.md's first heading, else index.html's <title>), a line about it (README.md's
// first paragraph), its page, a picture (from screenshots/, mockups/ or report/), its theme and location (config.json, as the
// scene builder writes it) and when it last changed. Only reads: it writes movie/movies.json and nothing else.
import { readdir, readFile, stat, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEBROOT = path.resolve(HERE, '..', '..');
const OUT = path.join(HERE, 'movie', 'movies.json');

const SOURCES = [
  { id: 'movies', label: 'In production', dir: 'buzz/movies', depth: 1, archive: 'archive' },
  { id: 'scenes', label: 'Goal Scenes', dir: 'scenes', depth: 2, repo: 'https://github.com/ModelEarth/scenes', archive: 'archive' },
  { id: 'content', label: 'Desktop Content', dir: 'content/movies', depth: 1, repo: 'https://github.com/DesktopFolders/content' },
];
// Movies that aren't in a source's folder yet, listed with it
const EXTRA = [
  { source: 'movies', dir: 'buzz/worldseasons/spring', title: 'Home Garden', topic: 'garden', about: 'WorldSeasons Spring: the craftsman home and garden the goals episodes open from.', note: 'Moves to scenes/garden/craftsman (PLAN.md)' },
];
const MARKS = ['index.html', 'movie.json', 'prompt.md'];
const SKIP = new Set(['node_modules', 'archive', 'src', 'tools', 'tests', 'report', 'mockups', 'screenshots', 'assets', 'dist']);
const PICS = ['screenshots', 'mockups', 'report', '.'];

const read = (f) => readFile(f, 'utf8').catch(() => '');
const json = async (f) => { try { return JSON.parse(await read(f)); } catch { return null; } };

async function dirs(at) {
  try { return (await readdir(at, { withFileTypes: true })).filter((d) => d.isDirectory() && !d.name.startsWith('.')).map((d) => d.name).sort(); }
  catch { return []; }
}

/** Movie folders under `at`, up to `depth` levels down; a movie's own folders aren't searched */
async function find(at, depth, rel = '') {
  const found = [];
  for (const name of await dirs(at)) {
    if (SKIP.has(name)) continue;
    const full = path.join(at, name), r = rel ? `${rel}/${name}` : name;
    if (MARKS.some((m) => existsSync(path.join(full, m)))) found.push(r);
    else if (depth > 1) found.push(...(await find(full, depth - 1, r)));
  }
  return found;
}

/** When anything at the movie's top level last changed */
async function updated(full) {
  let t = 0;
  for (const d of await readdir(full, { withFileTypes: true }).catch(() => [])) {
    if (d.name.startsWith('.')) continue;
    const s = await stat(path.join(full, d.name)).catch(() => null);
    if (s && s.mtimeMs > t) t = s.mtimeMs;
  }
  return t ? new Date(t).toISOString() : null;
}

async function picture(full, rel) {
  for (const sub of PICS) {
    const names = (await readdir(path.join(full, sub)).catch(() => [])).filter((n) => /\.(png|jpe?g|webp)$/i.test(n)).sort();
    if (names.length) return `/${rel}/${sub === '.' ? '' : sub + '/'}${names[0]}`;
  }
  return null;
}

async function describe(source, rel, extra = {}) {
  const full = path.join(WEBROOT, rel);
  const meta = (await json(path.join(full, 'movie.json'))) || {};
  const config = (await json(path.join(full, 'config.json'))) || {};
  const readme = await read(path.join(full, 'README.md'));
  const heading = readme.match(/^#\s+(.+)$/m)?.[1]?.trim();
  const para = readme.split(/\n\s*\n/).map((s) => s.trim()).find((s) => s && !s.startsWith('#'));
  const title = (await read(path.join(full, 'index.html'))).match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
  const inSource = rel.slice(source.dir.length + 1), parts = inSource.split('/');
  return {
    source: source.id,
    path: rel,
    folder: parts.at(-1),
    topic: extra.topic || meta.topic || (parts.length > 1 ? parts[0] : null),
    title: extra.title || meta.title || heading || title || parts.at(-1),
    about: extra.about || meta.about || (para ? para.replace(/\s+/g, ' ').slice(0, 240) : null),
    page: existsSync(path.join(full, 'index.html')) ? `/${rel}/` : null,
    picture: await picture(full, rel),
    theme: [].concat(meta.theme || config.theme || []),
    location: meta.location || config.location || null,
    updated: await updated(full),
    archived: !!extra.archived,
    note: extra.note || null,
  };
}

const movies = [], sources = [];
for (const s of SOURCES) {
  const at = path.join(WEBROOT, s.dir), here = existsSync(at);
  sources.push({ id: s.id, label: s.label, dir: s.dir, repo: s.repo || null, here });
  if (!here) continue;
  for (const rel of await find(at, s.depth)) movies.push(await describe(s, `${s.dir}/${rel}`));
  if (s.archive) for (const rel of await find(path.join(at, s.archive), s.depth)) movies.push(await describe({ ...s, dir: `${s.dir}/${s.archive}` }, `${s.dir}/${s.archive}/${rel}`, { archived: true }));
}
for (const e of EXTRA) {
  const s = SOURCES.find((x) => x.id === e.source);
  if (existsSync(path.join(WEBROOT, e.dir))) movies.push(await describe({ ...s, dir: path.posix.dirname(e.dir) }, e.dir, e));
}

await mkdir(path.dirname(OUT), { recursive: true });
await writeFile(OUT, JSON.stringify({ made: new Date().toISOString(), sources, movies }, null, 2) + '\n');
console.log(`${path.relative(WEBROOT, OUT)}: ${movies.length} movies | ${sources.map((s) => `${s.dir}: ${s.here ? movies.filter((m) => m.source === s.id).length : 'not here'}`).join(' | ')}`);
