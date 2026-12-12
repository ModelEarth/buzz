// The scenes' creators, for both builds that show them: build-world.mjs here (WorldSeasons Spring) and build-goals.mjs in
// worlds-plugin (the Goals plugin). An episode names its creator in its build's SOURCES (creator). The logo (a file in this
// folder) is on the right of each of its episodes in the Episodes lists, and in WorldSeasons Spring larger in the upper right
// of its episodes; pressed, it opens a card (src/creators.ts): the logo large, linked to the creator's site (link), then its
// lines, each where it's given: intro, person and role, email, phone and site (as shown), and motto.
import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
/** src/creators.ts, which shows the logos and cards: bundled into the bridge here, and into nav.js in the Goals plugin. */
export const CREATORS_TS = path.join(here, '../src/creators.ts');

export const CREATORS = {
  senara: {
    name: 'Senara', logo: 'senara-logo.png', link: 'https://senaraworld.com',
    intro: 'Contact Senara at Tech Square for scene crafting.',
    person: 'Dorian White', role: 'Founder & Chief AI Officer',
    email: 'dorian@senaraworld.com', phone: '(404) 771-8248', site: 'senaraworld.com',
    motto: 'Technology for the Human Spirit.',
  },
};

const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
/** What the episodes get (src/creators.ts's Creators): the creators they name, each logo as a data: URL, and which is each
 *  episode's. order: the episodes' ids; creatorOf(id): the creator its SOURCES entry names, if any. */
export function creatorsFor(order, creatorOf) {
  const creators = { creators: {}, by: {} };
  for (const id of order) {
    const key = creatorOf(id);
    if (!key) continue;
    const c = CREATORS[key];
    if (!c) throw new Error(`${id}: its creator ${key} isn't in CREATORS (buzz/worldseasons/creators/creators.mjs)`);
    if (!creators.creators[key]) {
      const file = path.join(here, c.logo), type = MIME[path.extname(file).toLowerCase()];
      if (!existsSync(file) || !type) throw new Error(`${key}: its logo creators/${c.logo} isn't there, or isn't an image`);
      creators.creators[key] = { ...c, logo: `data:${type};base64,${readFileSync(file).toString('base64')}` };
    }
    creators.by[id] = key;
  }
  for (const key of Object.keys(creators.creators)) console.log(`${key}: the creator of ${order.filter((id) => creators.by[id] === key).join(', ')}`);
  return creators;
}
