// Run by `pnpm build`: adds one to the middle number of package.json's version (1.2.0 becomes 1.3.0), and puts the
// first two numbers in the title Buzz lists the plugin under (manifest.json's name), as in "WorldSeasons 1.3". The page
// title shows the same two numbers, read at build time by vite.config.ts.
import { readFileSync, writeFileSync } from "node:fs";

const pkgUrl = new URL("../package.json", import.meta.url);
const manifestUrl = new URL("../buzz/manifest.json", import.meta.url);

const pkg = readFileSync(pkgUrl, "utf8");
const current = /"version":\s*"(\d+)\.(\d+)\.(\d+)"/.exec(pkg);
if (!current) throw new Error('package.json needs a "version" such as "1.2.0"');
const title = `${current[1]}.${Number(current[2]) + 1}`;
writeFileSync(pkgUrl, pkg.replace(current[0], `"version": "${title}.0"`));

const manifest = readFileSync(manifestUrl, "utf8");
const name = /"name":\s*"[^"]*"/;
if (!name.test(manifest)) throw new Error("buzz/manifest.json has no name");
writeFileSync(manifestUrl, manifest.replace(name, `"name": "WorldSeasons ${title}"`));

console.log(`WorldSeasons ${title} (${title}.0)`);
