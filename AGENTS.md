This repo is ModelEarth's fork of block/buzz-plugins. It holds the WorldSeasons (CareCraft) Buzz plugin in worldseasons/, and an index.html that GitHub Pages publishes at https://model.earth/buzz/.

Do not execute code external to this buzz folder, other than the steps below that use ../desktop and ../CloudRoot.
Do not modify files external to this buzz folder.
Request permission when accessing externally residing config files.

## Start

"Start", "Start Buzz" and "Start Website" all begin here. The port and steps come from the desktop repo beside this one: the buzz row in ../desktop/localhost.csv (shortcut buzz, port 8883, type static) and "Start Websites" in ../desktop/AGENTS.md. If those change, follow them.

1. Check whether it's already running with `lsof -iTCP:8883 -sTCP:LISTEN`.
2. If not, start it from this folder. Use this form of `python3 -m http.server 8883`, which sends .md files as plain text:

python3 -c "import http.server as h; h.SimpleHTTPRequestHandler.extensions_map['.md']='text/plain; charset=utf-8'; h.test(h.SimpleHTTPRequestHandler, h.ThreadingHTTPServer, port=8883)"

3. Once it responds (`curl -s -o /dev/null -w "%{http_code}" http://localhost:8883/`), check that the shortcut proxy responds at http://localhost/. If it doesn't, run `node localhost.mjs install` in ../desktop.
4. Open http://buzz.localhost/ in a Brave tab, using a target called "target-8883" to reuse an existing tab.

When "as kiosk" is requested (e.g. "Start Buzz as kiosk"), open it in a full-screen kiosk window instead, with no address bar or tabs:

open -na "Brave Browser" --args --kiosk --user-data-dir="$HOME/brave-kiosk" --no-first-run http://buzz.localhost/

The separate profile (`--user-data-dir`) lets the kiosk window open while Brave is already running. Cmd+Q closes it. More details are in "Kiosk Mode" in ../desktop/AGENTS.md.

index.html loads its header and README through /localsite/, which model.earth serves but the local static server doesn't. Locally those parts stay blank; the WorldSeasons interface above them still runs.

## WorldSeasons

The plugin's source is in worldseasons/src. Run these in worldseasons/ (if node_modules is missing, run `pnpm install` first):

- `pnpm build` adds one to the version's middle number, builds buzz/plugin.js (the file Buzz loads), and builds the static preview in preview/ that index.html shows.
- `pnpm preview` serves the interface at http://localhost:8766/ while you work, outside Buzz.
- `pnpm build:world` builds WorldSeasons Spring into buzz-spring/ (beside buzz/), a plugin of its own: WorldSeasons as the intro, opening onto the six Project Goals episodes (Grove, from ../../CloudRoot/project/goals/world/biodiversity/index.html, then the five of build-goals.mjs; Grove's patches, hotspots, assets and floorplan, which give it the fly-through, panel and assets the scenes have, are in worldseasons/grove/; the scene creators' logos and contact cards are in worldseasons/creators/creators.json (read by creators.mjs and by generate/index.html), named by an episode's `creator` in SOURCES, with their logos in worldseasons/creators/ and the card in src/creators.ts; a creator's logo and a scene's avatar, SOURCES' `avatar` selector such as Canopy's `#cg`, share an upper-right column with the home page's `.ws-avatar-slot`, placed by src/slots.ts), built from ../../worlds-plugin and ../../CloudRoot/project/goals as build-goals.mjs builds them. Each run adds one to its version (1.1, 1.2...); `pnpm build:world --same` keeps it. It also builds spring/index.html (and spring/assets/), a static page that runs it outside Buzz, beside the bridge.js and episode.css that build-world.mjs puts in each episode: http://buzz.localhost/worldseasons/spring/ here, and https://model.earth/buzz/worldseasons/spring/ once pushed. While working, check it at http://localhost:8766/spring.html. Load buzz-spring in Buzz as a plugin of its own.

After a build, the plugin is updated in Buzz by turning it off, reloading it from disk, and turning it on.

Voice answers come from the voice bridge on port 3703, which lives in CloudRoot. Start it only when requested, or when testing voice: in ../CloudRoot, run `node engine/server/local-bridge.mjs`, and check it with `lsof -iTCP:3703 -sTCP:LISTEN`. Without it, the interface says it can't reach Claude.

## Generate

buzz/generate is where Buzz versions are put together from movies and episode lists. Its plan is generate/PLAN.md. Follow generate/AGENTS.md there, which says how to add an episode and make its icon. Its pages are generate/index.html and generate/movie/index.html (the Movies page). Run `node movies.mjs` in generate/ to index the movies the Movies page lists.

"Start the Generate bridge" starts the bridge the pages use to clone the user's forks of the content repo and buzz-studio into the webroot, so the user doesn't have to run the command in another terminal. First check whether it's already listening with `lsof -iTCP:8788 -sTCP:LISTEN`, and if so, just say it's ready. Otherwise start it from generate/ as a background process: `node bridge.mjs`. Check that it answers (`curl -s -H "X-Generate: 1" http://127.0.0.1:8788/api/health`), then tell the user to press Check again on the page. "Stop the Generate bridge" stops only that process.

## Pull

"pull" runs `git pull --ff-only` in this folder. This repo has no submodules.

The upstream remote is block/buzz-plugins. Fetch or merge from it only when asked, and show what would come in first.

**Repository not found** on a pull or push usually means the wrong `gh` account is active. Run `gh auth status`, switch with `gh auth switch --user <account>` to the account for ModelEarth, and retry.

## Deploy

Deploying is pushing to `main` on GitHub: GitHub Pages then publishes https://model.earth/buzz/, usually within a minute. Run `pnpm build` in worldseasons/ first, so preview/ matches the source.

Before pushing, show the user what will be committed and confirm, since a push publishes the live site.

## Git Commits

Never add attribution for Claude or any other AI agent to commits or pull requests: no co-authored-by lines and no "Generated with" text.
