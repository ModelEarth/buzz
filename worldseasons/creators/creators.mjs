// The scenes' creators, for both builds that show them: build-world.mjs here (WorldSeasons Spring) and build-goals.mjs in
// worlds-plugin (the Goals plugin). An episode names its creator in project/goals/world/episodes.js (creator), a studio's key
// in buzz/generate/studios.json, the list the Generate page's Studio dropdown offers. A studio's name, link, icon and logo are
// there; creators.json here adds a card's lines (and may give its own logo, a file in this folder). The logo, or the icon and
// the name where a studio has no logo, is on the right of each of its episodes in the Episodes lists, and in WorldSeasons
// Spring larger in the upper right of its episodes; pressed, it opens a card (src/creators.ts): the logo large, linked to the
// creator's site (link), then its lines, each where it's given: intro, person and role, email, phone and site (as shown), and
// motto. Logos and icons become data: URLs: a path from the webroot (/localsite/...) is read from it, a web address fetched.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
/** src/creators.ts, which shows the logos and cards: bundled into the bridge here, and into nav.js in the Goals plugin. */
export const CREATORS_TS = path.join(here, '../src/creators.ts');

const WEBROOT = path.resolve(here, '../../..');
const STUDIOS_JSON = path.join(WEBROOT, 'buzz/generate/studios.json');
const STUDIOS = existsSync(STUDIOS_JSON) ? JSON.parse(readFileSync(STUDIOS_JSON, 'utf8')) : {};
const CARDS = JSON.parse(readFileSync(path.join(here, 'creators.json'), 'utf8'));
/** The creators, by key: studios.json's studios, with creators.json's cards (which the Generate page reads too) over them.
 *  On a dark badge a studio's logoDark is used in place of its logo. */
export const CREATORS = Object.fromEntries([...new Set([...Object.keys(STUDIOS), ...Object.keys(CARDS)])].map((key) => {
  const s = STUDIOS[key] || {}, c = CARDS[key] || {};
  return [key, { ...s, ...c, name: c.name || s.name || key, link: c.link || s.link || '', logo: c.logo || s.logoDark || s.logo || '', icon: c.icon || s.icon || '' }];
}));

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.avif': 'image/avif', '.gif': 'image/gif', '.ico': 'image/x-icon' };
/** An image as a data: URL: a file in this folder, a path from the webroot, or a web address (fetched). '' when it's missing. */
async function dataUrl(src, what) {
  if (!src) return '';
  if (/^https?:\/\//.test(src)) {
    try {
      const r = await fetch(src);
      if (!r.ok) throw new Error(String(r.status));
      const type = (r.headers.get('content-type') || '').split(';')[0] || MIME[path.extname(new URL(src).pathname).toLowerCase()];
      if (!/^image\//.test(type)) throw new Error('not an image: ' + type);
      return `data:${type};base64,${Buffer.from(await r.arrayBuffer()).toString('base64')}`;
    } catch (e) { console.warn(`${what}: couldn't fetch ${src} (${e.message}), so it's left out`); return ''; }
  }
  const file = src.startsWith('/') ? path.join(WEBROOT, src) : path.join(here, src), type = MIME[path.extname(file).toLowerCase()];
  if (!existsSync(file) || !type) throw new Error(`${what}: ${src} isn't there, or isn't an image`);
  return `data:${type};base64,${readFileSync(file).toString('base64')}`;
}

/** What the episodes get (src/creators.ts's Creators): the creators they name, each logo and icon as a data: URL, and which is
 *  each episode's. order: the episodes' ids; creatorOf(id): the creator its episodes.js entry names, if any. */
export async function creatorsFor(order, creatorOf) {
  const creators = { creators: {}, by: {} };
  for (const id of order) {
    const key = creatorOf(id);
    if (!key) continue;
    const c = CREATORS[key];
    if (!c) throw new Error(`${id}: its creator ${key} isn't a studio in buzz/generate/studios.json or in creators/creators.json`);
    if (!creators.creators[key]) {
      const logo = await dataUrl(c.logo, `${key}'s logo`), icon = logo ? '' : await dataUrl(c.icon, `${key}'s icon`);
      const { logoDark, ...rest } = c;
      creators.creators[key] = { ...rest, logo, icon };
    }
    creators.by[id] = key;
  }
  for (const key of Object.keys(creators.creators)) console.log(`${key}: the creator of ${order.filter((id) => creators.by[id] === key).join(', ')}${creators.creators[key].logo ? '' : ' (its name, with ' + (creators.creators[key].icon ? 'its icon' : 'no icon') + ')'}`);
  return creators;
}
