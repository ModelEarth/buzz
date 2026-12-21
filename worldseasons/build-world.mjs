// Builds WorldSeasons Spring, a Buzz plugin of its own in buzz-spring/ (beside buzz/, WorldSeasons'): WorldSeasons as the
// intro, opening onto the episodes of Project Goals: Grove (Heritage Grove, below), then the five that build-goals.mjs in
// ../../worlds-plugin packages as the "Goals" plugin. This is that build, changed: the episodes, with every control it gives
// them (nav.js's Episodes tab, travel, tour, keys and tools; the fly-through, hotspots and floorplan, and assets to add), go
// into WorldSeasons in place of its garden.
//   pnpm build:world             ->  buzz-spring/manifest.json + buzz-spring/plugin.js, as WorldSeasons Spring 1.(n+1)
//   pnpm build:world --same      ->  the same, keeping the version number
// and spring/index.html, a page that runs it outside Buzz (demo/spring.html built, as preview/ is for WorldSeasons), at
// https://model.earth/buzz/worldseasons/spring/ once pushed. While working: pnpm preview and open
// http://localhost:8766/spring.html. In Buzz, load the buzz-spring folder.
//
// Nothing it reads is changed. What it reads:
//  * ../../worlds-plugin (../../../worlds-plugin from CloudRoot/buzz): City.html, jungle.html and Mars.html (the three scenes), goals/<story>/patches.js and their
//    hotspots, assets and floorplans, goals/nav.js and nav.css, and its node_modules/three for the scenes' ring
//  * ../../CloudRoot/project/goals: the episodes' order and goals, the cave and kelp worlds, Heritage Grove
//    (world/biodiversity/scene.html, and the src/ its tools/build.mjs builds it from), and the CSS the episodes share
//  * here: src/ (the intro, built with vite as for WorldSeasons, from src/spring.tsx), spring/bridge.js and spring/episode.css,
//    grove/ (Heritage Grove's patches.js, hotspots.csv, assets.csv and floorplan.svg, as a scene's in worlds-plugin), and
//    creators/ (the scene creators and their logos, creators.mjs, shared with build-goals.mjs; src/creators.ts shows them, bundled into the bridge too)
// The readable copies of the scenes (worlds-plugin's unminified/) are written by build-goals.mjs, not here: a patch that no
// longer applies is found by comparing those with the last ones.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, renameSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, transform } from 'esbuild';
import { build as viteBuild } from 'vite';
import { creatorsFor, CREATORS_TS } from './creators/creators.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
// From ~/GitHub/buzz, beside worlds-plugin and CloudRoot, or from CloudRoot's buzz submodule (CloudRoot/buzz), a folder deeper
const first = (...dirs) => dirs.map((d) => path.resolve(here, d)).find((d) => existsSync(d)) ?? path.resolve(here, dirs[0]);
const WP = first('../../worlds-plugin', '../../../worlds-plugin'); // the scenes, their patches, and the navigation every episode has
const GOALS = first('../../CloudRoot/project/goals', '../../project/goals'); // the Project Goals folder
// The keys every episode shares (world/keymap.js), for each scene's key list (worlds-plugin's goals/patch.js writeKeys, with the
// scene's own from its patches.js), read as text: the site's folder has no package.json that says its .js files are modules
const KM = await import('data:text/javascript,' + encodeURIComponent(readFileSync(path.join(GOALS, 'world/keymap.js'), 'utf8')));
const { writeKeys } = await import(pathToFileURL(path.join(WP, 'goals/patch.js')).href);
const OUT = path.join(here, 'buzz-spring');
const BASE = 'https://goals.buzz.invalid'; // the goals' files are fetched from here, and answered from the bundle (nav.js)
const SITE = 'https://cloud.model.earth'; // where a goal without an episode opens, in a new tab
const TOUR_SECONDS = 60;
// Where each episode comes from, as in build-goals.mjs. A world is a folder of the site's, with its world.js; a scene is an
// .html file in worlds-plugin. A scene's light is for what's added to it (goals/scene.js), plan the heights of its
// floorplan's two cuts, and flyKey says F starts the fly-through (canopy's F is its own).
// A page is a scene that's a finished page of the site's, a single file built by its own tools from a src/ folder: its goal's
// folder's scene.html (page), joined from src (the folder that holds src/, from the Project Goals folder) as its tools do
// (join: "wgsl", src/*.wgsl and *.js with the shaders in WGSL; "js", src/NN-*.js with the shaders inside), as in
// worlds-plugin's build-goals.mjs. Its patches, hotspots, assets and floorplan are in dir here (Heritage Grove's, grove), or
// else worlds-plugin's goals/<story>/ (Studio Square's), as a scene's are. mit: its MIT notice is at the top of its markup.
// Its place, title and goal's number are in world/episodes.js, as every episode's are. ownTour: its T is its own guided tour.
// Its name and second line in every episode list (label and line) are episodes.js's, as on the site and in the Goals plugin,
// so every list is the same. An episode episodes.js lists that has no
// source here is left out of WorldSeasons Spring.
const SOURCES = {
  biodiversity: { page: 'world/biodiversity', src: 'world/biodiversity', join: 'wgsl', mit: true, dir: 'grove', ownTour: true, flyKey: true, plan: [1, 6], light: { dir: [-.8, .45, .36], sun: [1.15, 1, .85], sky: [.32, .36, .42], fog: [.55, .58, .62, .004] } },
  cave: { world: 'world/groundwater', api: 'GroundwaterWorld', ownTour: true },
  kelp: { world: 'world/aquatic', api: 'AbyssWorld', license: 'abyssal-garden-license.md' },
  canopy: { file: 'jungle.html', avatar: '#cg', plan: [-38, -28], light: { dir: [.3, .9, .25], sun: [1.1, 1, .8], sky: [.25, .35, .2], fog: [.32, .42, .3, .006] } },
  meridian: { file: 'City.html', flyKey: true, plan: [4, 40], light: { dir: [.2, .7, .4], sun: [.35, .4, .6], sky: [.25, .25, .4], fog: [.06, .07, .14, .004] } },
  economy: { page: 'world/economy', src: '../../scenes/location/studiosquare', join: 'js', ownTour: true, flyKey: true, plan: [1.5, 8], light: { dir: [.42, .5, -.76], sun: [.4, .42, .62], sky: [.2, .22, .36], fog: [.03, .03, .06, .004] } },
  mars: { file: 'Mars.html', flyKey: true, plan: [-38, -20], light: { dir: [.5, .6, -.3], sun: [.62, .46, .34], sky: [.3, .2, .15], fog: [.5, .32, .22, .006] } },
};
// The scenes' creators (creators/creators.mjs, shared with worlds-plugin's build-goals.mjs), which an episode names in
// world/episodes.js (creator, a studio in buzz/generate/studios.json). An episode's avatar (a selector, such as Canopy's guide, #cg) is put in the upper-right column, under the logo
// (src/slots.ts), as the home page's avatar is.
for (const dir of [WP, GOALS]) if (!existsSync(dir)) throw new Error('Not found: ' + dir);
const read = (...p) => readFileSync(path.join(...p), 'utf8');
const count = (text, re) => (text.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;
const once = (text, re, what) => { const n = count(text, re); if (n !== 1) throw new Error(`${what}: found ${n} times, not once`); };

// ---- The version: buzz-spring/manifest.json's name is "WorldSeasons Spring 1.n", and each build makes it 1.(n+1)
const manifestFile = path.join(OUT, 'manifest.json');
const was = existsSync(manifestFile) ? /WorldSeasons Spring (\d+)\.(\d+)/.exec(JSON.parse(readFileSync(manifestFile, 'utf8')).name || '') : null;
const same = process.argv.includes('--same');
const version = was ? `${was[1]}.${Number(was[2]) + (same ? 0 : 1)}` : '1.1';
console.log(`WorldSeasons Spring ${version}${was ? ` (was ${was[1]}.${was[2]})` : ''}`);

// ---- The episodes: their order and titles from world/episodes.js (the one list of them), their goals from world.csv's Story
// column or the number episodes.js gives, and the goals' folder names and colors from world-goals.js (WORLD_ART), so they
// stay in step with the site
const episodesJs = read(GOALS, 'world/episodes.js'), list = /export const EPISODES = (\[[^]*?\]);/.exec(episodesJs);
if (!list) throw new Error('EPISODES not found in world/episodes.js');
// those with a source here, and the intro (Home Garden, the garden itself: intro in episodes.js), which isn't built as one
const ALL_EPISODES = new Function('return ' + list[1])(), INTRO = ALL_EPISODES.find((e) => e.intro);
const EPISODES = ALL_EPISODES.filter((e) => e.intro || SOURCES[e.story] || void console.log(`${e.story}: in episodes.js, with no source here, so left out`)).filter((e) => !e.intro);
const worldGoalsJs = read(GOALS, 'js/world-goals.js'), csv = read(GOALS, 'world.csv');
const parseCsv = (text) => { const [names, ...rows] = text.trim().split(/\r?\n/).map((l) => l.split(',')); return rows.map((r) => Object.fromEntries(names.map((n, i) => [n, r[i] || '']))); }; // world.csv has no quotes
const ART = Object.fromEntries([...worldGoalsJs.matchAll(/(\d+): \{ name: "([\w-]+)", color: "(#[0-9a-fA-F]{3,8})"(?:, short: "([^"]+)")?/g)].map((m) => [m[1], { key: m[2], color: m[3], ...(m[4] ? { short: m[4] } : {}) }]));
const GOAL_ROWS = parseCsv(csv);
const ORDER = EPISODES.map((e) => e.story);
const EPISODE = Object.fromEntries(EPISODES.map((e) => [e.story, e]));
const EP = {};
for (const e of EPISODES) {
  const src = SOURCES[e.story];
  const g = e.goal != null ? GOAL_ROWS.find((r) => Number(r.Number) === e.goal) : GOAL_ROWS.find((r) => r.Story === e.story);
  if (!g || !ART[g.Number]) throw new Error(`${e.story}: no goal in world.csv ${e.goal != null ? 'numbered ' + e.goal : 'with this story'}`);
  const { label, line } = e; // episodes.js's, as every list shows them
  EP[e.story] = { ...src, title: e.title, ...(label ? { label } : {}), ...(line ? { line } : {}), goal: Number(g.Number), name: e.name || g.Goal, ...ART[g.Number], icon: `/project/goals/world/img/icons/${ART[g.Number].key}.svg`, kind: src.file || src.page ? 'scene' : 'world' };
  console.log(`${e.story}: ${e.title}, goal ${g.Number}, ${g.Goal} (${ART[g.Number].key})`);
}
for (const s of Object.keys(SOURCES)) if (!EP[s]) throw new Error(`${s}: in SOURCES but not in episodes.js`);
// The creators the episodes name, each logo as a data: URL
const creators = await creatorsFor(ORDER, (id) => EPISODE[id].creator); // episodes.js's creator, a studio in buzz/generate/studios.json

// ---- Files nav.js answers fetch() with
const FILES = { '/project/goals/world.csv': csv, '/project/goals/world/plan.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>', '/project/goals/world/trees.csv': read(GOALS, 'world/trees.csv') };
for (const f of readdirSync(path.join(GOALS, 'world/img/icons')).filter((f) => f.endsWith('.svg'))) FILES['/project/goals/world/img/icons/' + f] = read(GOALS, 'world/img/icons', f);
for (const id of ORDER) {
  if (!FILES[EP[id].icon]) throw new Error('No icon: ' + EP[id].icon);
  const w = EP[id].world;
  if (w) { for (const f of ['hotspots.csv', 'assets.csv', 'floorplan.svg', 'found.csv', 'added.csv']) if (existsSync(path.join(GOALS, w, f))) FILES[`/project/goals/${w}/${f}`] = read(GOALS, w, f); }
  // a scene's own, kept in worlds-plugin beside its patches: goals/<story>/hotspots.csv, assets.csv and floorplan.svg (a page's
  // in its dir here)
  else { const d = EP[id].dir ? path.join(here, EP[id].dir) : path.join(WP, 'goals', id); for (const f of ['hotspots.csv', 'assets.csv', 'floorplan.svg']) if (existsSync(path.join(d, f))) FILES[`/goals/${id}/${f}`] = read(d, f); }
}

// ---- The site's modules, bundled: import.meta.url becomes a URL under BASE, so what they fetch comes from FILES
// Each episode's navigation (nav.js) lists the intro first, as a link: going there posts it to the garden, which goes home
const introEp = INTRO && { kind: 'link', title: INTRO.title, ...(INTRO.label ? { label: INTRO.label } : {}), ...(INTRO.line ? { line: INTRO.line } : {}), goal: null, name: INTRO.title, key: INTRO.icon, color: INTRO.color, icon: `/project/goals/world/img/icons/${INTRO.icon}.svg` };
const config = { base: BASE, site: SITE, tourSeconds: TOUR_SECONDS, order: INTRO ? [INTRO.story, ...ORDER] : ORDER, files: FILES, episodes: { ...(INTRO ? { [INTRO.story]: introEp } : {}), ...Object.fromEntries(ORDER.map((id) => { const { file, world, license, page, src, join, mit, dir, creator, avatar, ...e } = EP[id]; return [id, e]; })) } };
const goalsPlugin = {
  name: 'goals',
  setup(b) {
    b.onResolve({ filter: /^goals-config$/ }, () => ({ path: 'goals-config', namespace: 'goals-config' }));
    b.onLoad({ filter: /.*/, namespace: 'goals-config' }, () => ({ contents: 'export default ' + JSON.stringify(config), loader: 'js' }));
    b.onResolve({ filter: /^@goals\// }, (a) => ({ path: path.join(GOALS, a.path.slice(7)) }));
    b.onResolve({ filter: /^ws-creators$/ }, () => ({ path: CREATORS_TS })); // nav.js's logos (none here: the bridge adds them)
    b.onLoad({ filter: /\.js$/ }, (a) => {
      if (!a.path.startsWith(GOALS + path.sep)) return undefined;
      const rel = path.relative(GOALS, a.path).split(path.sep).join('/');
      let code = readFileSync(a.path, 'utf8').replaceAll('import.meta.url', JSON.stringify(`${BASE}/project/goals/${rel}`));
      // (the Episodes tab shows an episode's label and line, where it has them, as world/panels.js does itself)
      if (rel === 'js/world-goals.js') { once(code, /let sheet = false;/, 'world-goals.js sheet'); code = code.replace('let sheet = false;', 'let sheet = true; // its CSS is in the page'); }
      return { contents: code, loader: 'js' };
    });
  },
};
const bundle = async (entry, banner = '') => (await build({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', banner: { js: banner }, plugins: [goalsPlugin], logLevel: 'warning' })).outputFiles[0].text;
const NAV = await bundle(path.join(WP, 'goals/nav.js'));
// the bridge, with src/creators.ts (the creators' logos and card) bundled in
const BRIDGE = (await build({ entryPoints: [path.join(here, 'spring/bridge.js')], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', logLevel: 'warning' })).outputFiles[0].text;
const springCss = read(here, 'spring/episode.css'); // last, so its places win over the Goals plugin's
const sharedCss = [read(GOALS, 'css/world-goals.css'), read(GOALS, 'world/flythru.css'), read(GOALS, 'world/panels.css'), read(WP, 'goals/nav.css'), springCss];
const style = (parts) => {
  const css = parts.join('\n');
  for (const m of css.matchAll(/url\(\s*["']?(?!data:|#|%23)([^"')]+)/g)) throw new Error('A url() the plugin has no file for: ' + m[1]);
  return '<style>' + css.replace(/<\/style/gi, '<\\/style') + '</style>';
};
console.log(`nav: ${(NAV.length / 1024).toFixed(0)} kB js, bridge ${(BRIDGE.length / 1024).toFixed(1)} kB`);

const sceneCss = style(sharedCss);
const worlds = {}; // id -> { chunks, scripts, ring }: the page's html between its scripts
const rings = {}; // sha1 -> bundled ring script, shared when identical

// ---- groundwater and aquatic: their #fullscreen from index.html, their CSS, and world.js bundled
for (const id of ORDER.filter((id) => EP[id].kind === 'world')) {
  const { world, api, license } = EP[id], page = read(GOALS, world, 'index.html');
  const start = page.indexOf('<div id="fullscreen"'), end = page.indexOf('<div class="content contentpadding">');
  if (start < 0 || end < start) throw new Error(`${id}: #fullscreen and the readme's div not found in ${world}/index.html`);
  const markup = page.slice(start, end).replace(/\s+data-talk(?:-icon)?="[^"]*"/g, '').trim();
  const links = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => path.join(GOALS, world, m[1]));
  if (!links.length) throw new Error(`${id}: no stylesheets in ${world}/index.html`);
  // Without localsite: #fullscreen fills the page, and of the help below it only the credit stays, over the world
  const own = `html,body{margin:0;height:100%;overflow:hidden;background:#000;color:#eef4fb;font-family:system-ui,sans-serif}html body #fullscreen{position:relative;width:100%;height:100%}.gw-help,.abyss-credit>span:not(:last-child){display:none}.abyss-credit{position:absolute;left:12px;bottom:6px;z-index:5;padding:0;font-size:11px;opacity:.6}`;
  const css = [own, ...links.map((f) => readFileSync(f, 'utf8')), read(WP, 'goals/nav.css'), springCss];
  let banner = '';
  if (license) { const text = read(GOALS, world, license).replace(/\*\//g, '* /'); banner = `/*!\n${text}\n*/`; if (!/MIT License/.test(text)) throw new Error(`${id}: ${license} has no MIT License`); }
  const js = await bundle(path.join(GOALS, world, 'world.js'), banner);
  if (license && !js.includes('MIT License')) throw new Error(`${id}: the license isn't in the bundle`);
  const head = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${EP[id].title}</title>${style(css)}</head><body>`;
  worlds[id] = { chunks: [head + markup + '\n', '</body></html>'], scripts: [js] };
  console.log(`${id}: ${world}, ${(js.length / 1024).toFixed(0)} kB js, as window.${api}`);
}

// ---- Pages (Heritage Grove, Studio Square): a scene of the site's, which its tools/build.mjs joins from src/ into scene.html.
// Its script is joined here the same way (JOIN, as in worlds-plugin's build-goals.mjs), with each .js file as it's written
// (what its patches.js is written against), after checking that minified as there it's scene.html's own, so what's built is
// scene.html. Then its patches.js (script "html": in scene.html's markup), the CSS the scenes share before its </head>, and
// minified again. An MIT notice (mit) stays at the top of its markup.
const minify = async (code) => (await transform(code, { loader: 'js', minify: true, target: 'es2022', legalComments: 'none' })).code.trim();
// The Scene Builder's shared navigation (world/scene-nav.js), for the pages that load it
const SCENE_NAV = (await minify(read(GOALS, 'world/scene-nav.js'))).replace(/<\/script/gi, '<\\/script');
const JOIN = {
  // src/*.wgsl (comments and spaces taken out) as WGSL, then src/*.js
  wgsl: (srcDir) => {
    const files = readdirSync(srcDir).sort(), wgsl = {}, minWgsl = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ').replace(/\s*([{}();,:=])\s*/g, '$1').trim();
    for (const f of files) if (f.endsWith('.wgsl')) wgsl[f.replace('.wgsl', '')] = minWgsl(read(srcDir, f));
    const js = `(()=>{"use strict";\nconst WGSL=${JSON.stringify(wgsl)};\n${files.filter((f) => f.endsWith('.js')).map((f) => `// ---- ${f}\n` + read(srcDir, f)).join('\n')}\n})();`;
    return { js, built: js, ship: (code) => code };
  },
  // src/NN-*.js, the shaders inside them, whose spaces are taken out only for the minified page
  js: (srcDir) => {
    const shrink = (s) => s.replace(/(const (?:UDECL|WCOMMON|WSCENE|WPOST) = (?:\w+ \+ )?)`([\s\S]*?)`/g, (_, h, w) => h + '`' + w.replace(/\n\s*/g, '\n').replace(/[ \t]*([{}(),;:=<>+\-*/&|!?])[ \t]*/g, '$1') + '`');
    const js = `(()=>{${readdirSync(srcDir).filter((f) => /^\d\d-.*\.js$/.test(f)).sort().map((f) => `// ---- ${f} ----\n` + read(srcDir, f)).join('\n')}\n})();`;
    return { js, built: shrink(js), ship: shrink };
  },
};
for (const id of ORDER.filter((id) => EP[id].page)) {
  const { page, src, join, mit } = EP[id], html = read(GOALS, page, 'scene.html'), doctype = html.search(/<!doctype/i);
  const dir = EP[id].dir ? path.join(here, EP[id].dir) : path.join(WP, 'goals', id), where = EP[id].dir || `worlds-plugin's goals/${id}`;
  if (mit && (doctype < 0 || !/MIT License/.test(html.slice(0, doctype)))) throw new Error(`${id}: ${page}/scene.html has no MIT License above its <!doctype>`);
  const o = html.indexOf('<script>'), c = html.indexOf('</script>', o);
  if (o < 0 || c < 0 || html.indexOf('<script', c) >= 0) throw new Error(`${id}: ${page}/scene.html should have one inline <script>, at the end of its body`);
  if (!JOIN[join]) throw new Error(`${id}: join is ${join}, not one of ${Object.keys(JOIN).join(', ')}`);
  let { js, built, ship } = JOIN[join](path.join(GOALS, src, 'src'));
  if (await minify(built) !== html.slice(o + 8, c).trim()) throw new Error(`${id}: ${src}/src isn't what ${page}/scene.html was built from. Run node tools/build.mjs in ${src} (and copy its page to ${page}/scene.html), or change src back.`);
  let before = html.slice(0, o);
  // its patches.js imports worlds-plugin's goals/patch.js by a relative path: it's WP's, wherever this runs from
  const text = read(dir, 'patches.js').replace(/(from\s*['"])[^'"]*\bpatch\.js(['"])/g, (_, a, b) => a + pathToFileURL(path.join(WP, 'goals', 'patch.js')).href + b);
  const { default: patches, keys } = await import('data:text/javascript,' + encodeURIComponent(text));
  for (const p of patches) {
    const n = count(p.script === 'html' ? before : js, p.find);
    if (n !== 1) throw new Error(`${id} patch "${p.why}": found ${n} times in its ${p.script === 'html' ? 'markup' : 'script'}, not once. See ${where}/patches.js.`);
    if (p.script === 'html') before = before.replace(p.find, p.replace); else js = js.replace(p.find, p.replace);
  }
  // its key list, from the keys every episode shares and its own (keys in its patches.js)
  if (!keys) throw new Error(`${id}: ${where}/patches.js has no keys (its key list): see worlds-plugin's goals/patch.js keyList`);
  before = writeKeys(before, keys, KM, id);
  const head = before.indexOf('</head>');
  if (head < 0) throw new Error(`${id}: </head> not found in ${page}/scene.html`);
  before = before.slice(0, head) + sceneCss + before.slice(head);
  const code = (await minify(ship(js))).replace(/<\/script/gi, '<\\/script');
  // A scene from the Scene Builder loads the shared navigation, world/scene-nav.js, by a <script src> before its own: here that
  // tag is taken out and the file inlined as a script of its own, just before the scene's (the plugin fetches nothing from the site)
  const navTag = /<script src="\/project\/goals\/world\/scene-nav\.js"><\/script>/, navs = count(before, navTag);
  if (navs > 1) throw new Error(`${id}: ${page}/scene.html loads world/scene-nav.js ${navs} times`);
  if (navs) worlds[id] = { chunks: [before.replace(navTag, ''), '', html.slice(c + 9)], scripts: [SCENE_NAV, code] };
  else worlds[id] = { chunks: [before, html.slice(c + 9)], scripts: [code] };
  console.log(`${id}: ${page}/scene.html, ${patches.length} patch(es), ${(code.length / 1024).toFixed(0)} kB js${navs ? ', with world/scene-nav.js' : ''}`);
}

// ---- The three scenes: printed readably, then the changes, then minified again
const removeDiscarded = (id, html) => { // markup the scripts don't look up: the title and subtitle, and the "Other worlds" footer
  for (const [re, what] of [[/<h1>[^]*?<\/h1>/, 'title'], [/<p class=sub>[^]*?<\/p>/, 'subtitle'], [/<div id=f><nav aria-label="Other worlds">[^]*?<\/nav>[^]*?<\/div>/, '"Other worlds" footer']]) {
    once(html, re, `${id} ${what}`); html = html.replace(re, '');
  }
  return html;
};
for (const id of ORDER.filter((id) => EP[id].file)) {
  const { file } = EP[id];
  const src = read(WP, file);
  // split into html chunks and top-level inline scripts (inner </script> are escaped as <\/script> in the page)
  const chunks = [], scripts = [];
  let pos = 0;
  for (;;) {
    const o = src.indexOf('<script>', pos);
    if (o < 0) break;
    const c = src.indexOf('</script>', o);
    chunks.push(src.slice(pos, o));
    scripts.push(src.slice(o + 8, c));
    pos = c + 9;
  }
  chunks.push(src.slice(pos));
  // 1. Readable: each script printed a statement to a line (what the patches are written against), without what's discarded
  for (let k = 0; k < scripts.length; k++) scripts[k] = (await transform(scripts[k], { loader: 'js', charset: 'utf8', legalComments: 'inline' })).code;
  chunks[0] = removeDiscarded(id, chunks[0]);
  // 2. The patches (worlds-plugin's goals/<story>/patches.js), each found exactly once
  const patchFile = path.join(WP, 'goals', id, 'patches.js');
  let keys = null;
  if (existsSync(patchFile)) {
    const { default: patches, keys: k } = await import(pathToFileURL(patchFile).href);
    keys = k;
    for (const p of patches) {
      const k = p.script ?? 0, n = count(scripts[k], p.find);
      if (n !== 1) throw new Error(`${id} patch "${p.why}": found ${n} times in script ${k}, not once. Run build-goals.mjs in worlds-plugin and compare its unminified/${file} with the last one.`);
      scripts[k] = scripts[k].replace(p.find, p.replace);
    }
    console.log(`${id}: ${patches.length} patch(es)`);
  }
  // 3. The page's other changes: the CSS before its own </head>, and its key list (#k)
  const head = chunks[0].indexOf('</head>');
  if (head < 0) throw new Error(id + ': </head> not found before the scripts');
  chunks[0] = chunks[0].slice(0, head) + sceneCss + chunks[0].slice(head);
  // its key list, from the keys every episode shares and its own (keys in goals/<story>/patches.js): the arrow keys move, W A S
  // D turn and tilt (world/controls.js), and T is its cinematic mode (goals/nav.js presses its own C for it)
  if (!keys) throw new Error(`${id}: worlds-plugin's goals/${id}/patches.js has no keys (its key list): see goals/patch.js keyList`);
  chunks[0] = writeKeys(chunks[0], keys, KM, id);
  // 4. The ring page: NAME = `<!doctype ...` inside one of the scripts, its three.js bundled from worlds-plugin's node_modules
  let ring = null;
  for (let k = 0; k < scripts.length; k++) {
    const code = scripts[k], m = /([A-Za-z_$][\w$]*) = `<!doctype/.exec(code);
    if (!m) continue;
    if (ring) throw new Error(id + ': two ring pages');
    const name = m[1], start = m.index + m[0].length - '`<!doctype'.length;
    let end = start + 1;
    while (code[end] !== '`') end += code[end] === '\\' ? 2 : 1;
    const html = new Function('return `' + code.slice(start + 1, end) + '`')();
    const imap = html.match(/<script type="importmap">[^]*?<\/script>/), mod = html.match(/<script type="module">([^]*?)<\/script>/);
    if (!imap || !mod) throw new Error(id + ': ring scripts not found');
    const shell = html.replace(imap[0], '').replace(mod[0], '');
    let out = code.slice(0, start) + JSON.stringify(shell) + code.slice(end + 1);
    const re = new RegExp('([A-Za-z_$][\\w$]*)\\.srcdoc = ' + name.replace(/\$/g, '\\$') + '(?![\\w$])', 'g');
    if (count(out, re) !== 1) throw new Error(id + ': srcdoc assignment not found exactly once');
    out = out.replace(re, (_, el) => `${el}.srcdoc = ${name}.replace("</body>", '<script src="' + window.RING_URL + '"><\\/script></body>')`);
    scripts[k] = out;
    ring = { mod: mod[1] };
  }
  if (!ring) throw new Error(id + ': ring page not found');
  const r = await build({ stdin: { contents: ring.mod, resolveDir: WP, sourcefile: 'ring.js' }, bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' });
  const js = r.outputFiles[0].text, key = createHash('sha1').update(js).digest('hex').slice(0, 8);
  rings[key] = js;
  // 5. Minified again
  for (let k = 0; k < scripts.length; k++) scripts[k] = (await transform(scripts[k], { loader: 'js', minify: true, charset: 'utf8', legalComments: 'none' })).code.replace(/<\/script/gi, '<\\/script');
  worlds[id] = { chunks, scripts, ring: key };
  console.log(`${id}: ${file}, ${chunks.length - 1} script(s), ${(scripts.join('').length / 1024).toFixed(0)} kB js, ring ${key}`);
}

// ---- The intro: WorldSeasons, built by vite from src/spring.tsx into buzz-spring/plugin.js, titled "WorldSeasons Spring 1.n"
// in Buzz's list and in its greeting. Its episodes are declared above its code as __WS_SPRING__ (src/spring.tsx).
mkdirSync(OUT, { recursive: true });
// The garden (src/home-nav.ts) has the episodes' own icons and panel too: world/panels.js, bundled into the intro, with
// import.meta.url as BASE as in the episodes (its fetches are answered from __WS_SPRING__.homeFiles and the goals' icons).
const goalsForVite = {
  name: 'goals-shared',
  enforce: 'pre',
  transform(code, id) {
    const file = id.split('?')[0];
    if (!file.startsWith(GOALS + path.sep) || !file.endsWith('.js')) return null;
    const rel = path.relative(GOALS, file).split(path.sep).join('/');
    let out = code.replaceAll('import.meta.url', JSON.stringify(`${BASE}/project/goals/${rel}`));
    if (rel === 'js/world-goals.js') out = out.replace('let sheet = false;', 'let sheet = true; // its CSS is in the page');
    return { code: out, map: null };
  },
};
await viteBuild({
  configFile: path.join(here, 'vite.config.ts'),
  logLevel: 'warn',
  resolve: { alias: { '@goals': GOALS, '@engine': path.resolve(GOALS, '../../engine'), '@localsite': path.resolve(GOALS, '../../localsite') } },
  plugins: [goalsForVite],
  define: { __WS_VERSION__: JSON.stringify(`Spring ${version}`), __WS_GOALS_BASE__: JSON.stringify(BASE) },
  build: { outDir: OUT, lib: { entry: path.join(here, 'src/spring.tsx'), formats: ['es'], fileName: () => 'plugin.js' } },
});
const intro = readFileSync(path.join(OUT, 'plugin.js'), 'utf8');
if (!/\b__WS_SPRING__\b/.test(intro)) throw new Error('The built intro never reads __WS_SPRING__: see src/spring.tsx');
const q = (x) => JSON.stringify(x).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const spring = {
  order: ORDER,
  // with its goal's icon (an .svg, white on the goal's color), for the garden's Episodes menu
  episodes: Object.fromEntries(ORDER.map((id) => [id, { title: EP[id].title, ...(EP[id].label ? { label: EP[id].label } : {}), ...(EP[id].line ? { line: EP[id].line } : {}), ...(EP[id].avatar ? { avatar: EP[id].avatar } : {}), goal: EP[id].goal, name: EP[id].name, color: EP[id].color, key: EP[id].key, icon: FILES[EP[id].icon].replace(/<!--[^]*?-->/g, '').trim() }])),
  // the garden itself as the first episode (episodes.js's intro): Home Garden, with its icon
  ...(INTRO ? { home: { story: INTRO.story, title: INTRO.title, ...(INTRO.line ? { line: INTRO.line } : {}), color: INTRO.color, icon: FILES[introEp.icon].replace(/<!--[^]*?-->/g, '').trim() } } : {}),
  worlds, rings, nav: NAV, bridge: BRIDGE,
  // the scenes' creators (creators/creators.mjs), and which is each episode's
  creators,
  // For the garden's Goals tab, as world-goals.js draws them in each episode's: every goal in world.csv's order, with its
  // icon, and world-goals.css; a goal without an episode opens on the site
  goals: GOAL_ROWS.filter((g) => ART[g.Number]).map((g) => {
    const { key, color, short } = ART[g.Number], icon = FILES[`/project/goals/world/img/icons/${key}.svg`];
    if (!icon) throw new Error('No icon: ' + key);
    return { num: Number(g.Number), goal: g.Goal, key, color, ...(short ? { short } : {}), ...(g.Story && EP[g.Story] ? { story: g.Story } : {}), icon: icon.replace(/<!--[^]*?-->/g, '').trim() };
  }),
  goalsCss: read(GOALS, 'css/world-goals.css'),
  // what the garden's shared panel (src/home-nav.ts) fetches from BASE, other than the goals' icons, above
  homeFiles: { '/project/goals/world.csv': csv },
  site: SITE,
};
const kelp = EP.kelp?.license ? `// Abyssal Garden (the kelp episode) is MIT licensed: its notice is at the top of its script in __WS_SPRING__.worlds.kelp.\n` : '';
const pages = ORDER.filter((id) => EP[id].mit).map((id) => `// ${EP[id].title} (the ${id} episode) is MIT licensed: its notice is at the top of its page in __WS_SPRING__.worlds.${id}.chunks[0].\n`).join('');
const NUMBER = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][ORDER.length] ?? String(ORDER.length);
const pluginJs = `// WorldSeasons Spring ${version}, made by build-world.mjs in buzz/worldseasons. Don't edit it: each build overwrites it.
// The ${NUMBER} Project Goals episodes come first, then WorldSeasons (src/spring.tsx), which opens them in place of its garden.
${kelp}${pages}const __WS_SPRING__ = ${q(spring)};
${intro}`;

const titles = ORDER.map((id) => EP[id].title);
const ws = JSON.parse(read(here, 'buzz/manifest.json'));
const manifest = {
  id: 'earth.model.worldseasons.spring',
  name: `WorldSeasons Spring ${version}`,
  apiVersion: 1,
  description: `WorldSeasons' garden store and CareCraft garden, tended by caretaker bots, opening onto ${NUMBER} 3D worlds of Project Goals: ${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}, with a fly-through, hotspots, things to add and a tour.`,
  discovery: { category: ws.discovery?.category ?? 'productivity', tags: [...(ws.discovery?.tags ?? []), 'Goals', 'WebGPU'] },
  ...(ws.host ? { host: ws.host } : {}),
};
// Buzz skips a folder whose manifest breaks its rules, and says "No built plugins found"
for (const [field, max] of [['name', 80], ['description', 280]]) {
  const bytes = Buffer.byteLength(manifest[field]);
  if (!bytes || bytes > max || /[\u0000-\u001f\u007f]/.test(manifest[field])) throw new Error(`manifest.json ${field} is ${bytes} bytes: Buzz takes 1 to ${max}, without control characters`);
}
if (Buffer.byteLength(pluginJs) > 8 * 1024 * 1024) throw new Error(`plugin.js is ${(Buffer.byteLength(pluginJs) / 1048576).toFixed(1)} MiB, over the 8 MiB Buzz takes`);
writeFileSync(path.join(OUT, 'plugin.js'), pluginJs);
writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
console.log(`buzz-spring/plugin.js: ${(pluginJs.length / 1024).toFixed(0)} kB (intro ${(intro.length / 1024).toFixed(0)} kB), ${Object.keys(rings).length} distinct ring bundle(s)`);
console.log(`buzz-spring/manifest.json: ${manifest.name}`);

// ---- The page that shows it outside Buzz: demo/spring.html (the demo's stand-in host running buzz-spring/plugin.js), built
// with relative paths into spring/, as its index.html and assets/, beside the episode's bridge.js and episode.css there (so
// only the page's own files are cleared first)
const PAGE = path.join(here, 'spring');
rmSync(path.join(PAGE, 'assets'), { recursive: true, force: true });
rmSync(path.join(PAGE, 'index.html'), { force: true });
await viteBuild({
  configFile: path.join(here, 'demo/vite.config.ts'),
  root: path.join(here, 'demo'),
  logLevel: 'warn',
  build: { outDir: PAGE, emptyOutDir: false, chunkSizeWarningLimit: 6000, rolldownOptions: { input: path.join(here, 'demo/spring.html') } },
});
renameSync(path.join(PAGE, 'spring.html'), path.join(PAGE, 'index.html'));
console.log(`spring/index.html: ${readdirSync(path.join(PAGE, 'assets')).length} asset file(s)`);
