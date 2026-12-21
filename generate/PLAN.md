# Buzz Generate: plan

Status: **draft for review**. Phases 1 to 3 are done: `buzz/movies/` (git-ignored, apart from its README and index.html), the Generate page with its episode lists, and the Movies page with Add New, Edit, Copy and Upload Changes through the scene builder's bridge. Nothing has been uploaded yet.

## What this is for

- **Choose and build.** buzz/generate is where a producer picks the episode list, movies and settings that go into a Buzz version, then builds and publishes it.
- **Generate.** New scenes are generated with the scene builder (`/project/builder`) through a local agent CLI. That can be Claude Code, Codex or another one, so names here stay generic: "agent", "bridge" and "producer".
- **One home per movie.** A movie lives in exactly one place at a time, never in two:
  - `buzz/movies/` while it's new,
  - the scenes repo once it's a Goal Scene,
  - the user's content repo once it's Desktop Content.
- **Retire worldseasons.** buzz/worldseasons goes away. Its Home Garden scene moves to `scenes/garden/craftsman`, and its reusable Buzz app shell moves to `buzz/generate`.

## Where things live

| Path | Repo | Git | What it holds |
| --- | --- | --- | --- |
| `buzz/movies/<movie>/` | ModelEarth/buzz | ignored | Movies in initial production |
| `buzz/generate/` | ModelEarth/buzz | tracked | The Generate pages, the scripts the bridge runs, the Buzz app shell, and this plan |
| `buzz/generate/movie/` | ModelEarth/buzz | tracked | The Movies page: lists every episode list and movie (see below) |
| `buzz/generate/output/<target>/…` | ModelEarth/buzz | ignored | Built outputs, one folder per kind of target (see Outputs) |
| `scenes/<topic>/<movie>/` | ModelEarth/scenes | tracked | Goal Scenes, written by the builder (`topic` = goal or theme: water, location, garden, ancient, city, holiday…) |
| `scenes/garden/craftsman/` | ModelEarth/scenes | tracked | The Home Garden scene (from buzz/worldseasons) |
| `scenes/producer/` | ModelEarth/scenes | tracked | The episode flow: turns an episode list into the sequence the world pages and Buzz app play |
| `content/` | the user's fork of [DesktopFolders/content](https://github.com/DesktopFolders/content) | ignored in CloudRoot | Desktop Content movies and the user's own episode lists |
| `buzz-studio/` | the user's fork of [DreamStudioCode/buzz-studio](https://github.com/DreamStudioCode/buzz-studio) | ignored in CloudRoot | Built Buzz apps, one folder each, the folders the Buzz directory lists (see Pushing to Buzz) |
| `../buzz-delete/` | none | n/a | Discarded files, moved here rather than deleted (CloudRoot/buzz-delete) |

`content/` sits in CloudRoot the way `scenes/` does, and CloudRoot's `.gitignore` leaves it out (`/content`). The pages walk the user through getting it (`repos.js`). It appears in the content column of the Generate page and in Desktop Content on the Movies page, as two steps:

1. **Your fork.** The page loads the forks of DesktopFolders/content from GitHub's public API. The user's fork is chosen in this order:
   - the account picked on the page, which the browser remembers;
   - the account of the clone already in `content/`;
   - the account signed in to the GitHub CLI on this computer, as the bridge reports it.
   
   If that account has no fork yet, the step shows a Fork on GitHub button and a Check again button.
2. **On this computer.** This step shows whether `content/` is a clone yet: which fork it came from, its branch, and how many files have changed. A Clone button asks the Generate bridge to clone the fork, add DesktopFolders/content as `upstream`, and reindex the movies. When the bridge isn't running, the step shows the command that starts it.

## Episode lists

- **The default** is the goals list: `EPISODES` in `project/goals/world/episodes.js`, with each goal's name and color from `project/goals/world.csv`. Today's order is Home Garden (intro), Studio Square, Grove, Cave, Kelp, Canopy, Meridian, Mars.
- **The alternative** is an episode list in the user's content repo, which Generate can point at instead.
- **Proposed shared format:** an `episodes.json` holding an array with the same fields as `EPISODES`: `story`, `title`, `label`, `line`, `goal`, `intro`, `icon`, `color` and `page`. Two fields are added:
  - `source`: `scenes`, `content` or `movies`
  - `path`: the movie folder
- **External episodes:** an episode can be another website. Its `page` is a full URL, so the list opens it in a new tab. The first is Georgia Tech Buzz (`https://ramblin-ten.vercel.app/`), in ModelEarth/content's `episodes.json`.
- **Adding to the content list:** the My Desktop card has a blue Add button that opens a form: a name, a link (a path on this site or a full URL) and an optional second line. The bridge appends the episode to `content/episodes.json` with an icon, and the change stays uncommitted until it's pushed.
- **Studios:** `studios.json` lists the studios that make scenes (name, link, icon, logo, logoDark). The Studio dropdown in each form, right of the icon, sets an episode's `creator`, and its row shows that studio's logo.
- **The default list:** until `content/episodes.json` exists, My Desktop shows ModelEarth/content's list, and Add offers to copy it there (`/api/episodes/copy-default`) to start from.
- **Order:** rows in both lists can be dragged to change the order, which the bridge saves (`/api/episodes/order`); the goals list's intro stays first.
- **Icons:** each added episode gets an icon as a full URL or a `data:` URL: the site's favicon where it has one, otherwise one the agent draws. generate/AGENTS.md has the steps.
- **Converting the goals list:** the producer reads episodes.js as it is and turns it into this format, so the goals list itself doesn't have to change.
- Each Buzz version records which list it was built from.

## The Movies page (`buzz/generate/movie/`)

The page lists all the episode lists, plus every movie in each of three sources:

1. `buzz/movies/*`: In production
2. `scenes/<topic>/*`: Goal Scenes (the archive hidden by default)
3. `content/movies/*`: Desktop Content, the movies folder of the user's content fork

Home Garden (`buzz/worldseasons/spring`) is listed with In production until it moves to `scenes/garden/craftsman`.

**How the page finds the movies:** a static site can't list folders.

- `node buzz/generate/movies.mjs` indexes all three sources into `movie/movies.json`. That file belongs to one computer, so it's git-ignored.
- The script reads each movie's title, a line about it and a picture, plus its theme and location, from its `movie.json`, `README.md`, `index.html`, `config.json` and `screenshots/`/`mockups/` folders.
- Without the index, as on a live site, the page lists the scenes and content repos from GitHub's file tree.
- With the scene builder's bridge running, the page asks it for the list (`/api/movies`), which reruns the script first, and the bridge reruns it after each Copy, Edit and Upload Changes.

**Shared code:** the episode lists are drawn by `lists.js` with `generate.css`, which both pages share.

**Actions on each movie:**

- **Edit.** For a movie in production, this opens it in the builder with its folder chosen, or starts an agent session in that folder. A movie that has already been uploaded is edited where it now lives, in `scenes` or `content`. It isn't copied back into `buzz/movies`.
- **Copy.** Copies the movie into a new folder in `buzz/movies/`.
- **Add New.** Opens the builder (`/project/builder/#out=movies`) with its Output set to In production, so it writes into `buzz/movies/<new>`.
- **Upload Changes.** Asks for a destination:
  - **Goal Scene** moves the folder to `scenes/<topic>/<movie>`.
  - **Desktop Content** moves it to `content/movies/<movie>`.
  
  Either way, Review first shows what would be committed (the destination, the repo and branch, the commit message and the files, less what the repo ignores and the local-only logs, agent session and node_modules), and nothing moves until the user presses Upload and push. Then the bridge moves the folder, commits that folder alone (`git commit --only`, so the repo's other changes stay out), and pushes. A movie already in scenes or content isn't uploaded again: it's edited there, and its changes are committed in that repo.

**Metadata:** each movie has a small `movie.json` with its id, title, topic, destination (`goal-scene` or `desktop-content`), which outputs it goes to, and its links once published.

## Driving it: browser + local agent CLI

- **The Generate bridge, for now.** `buzz/generate/bridge.mjs` (port 8788, open to local pages that send `X-Generate`) runs git and `movies.mjs` with fixed arguments.
  - Its routes are `/api/health`, `/api/repo?id=` (a clone's status, buzz-studio's apps, and the GitHub account signed in here), `/api/repo/clone` and `/api/index`, for the repos `content` and `buzz-studio`.
  - It's kept apart so Generate works without restarting the builder's bridge. Its routes move into the one bridge below once that hook exists.
- **One bridge.** The pages talk to one local bridge, which runs the agent CLI and `.mjs` scripts on this computer. The builder already has one (`project/builder/bridge.mjs`, port 8787, open only to localhost and *.localhost origins), so Generate builds on it rather than starting a second.
- **Proposed split:**
  - Generate's routes live in `buzz/generate/bridge-routes.mjs`, and the builder's bridge loads that file when it exists.
  - The routes are `/api/movies`, `/api/movie/new`, `/api/movie/copy`, `/api/movie/upload`, `/api/output/build`, `/api/output/push` and `/api/episode-lists`.
  - This way Generate's code stays inside buzz, and `project/builder` gets only a small hook.
- **Generic agent:** today the bridge runs `CLAUDE_BIN || 'claude'`. This becomes:
  - `AGENT_BIN`, with `CLAUDE_BIN` and then `claude` as fallbacks, and an `AGENT` setting (`claude` | `codex`).
  - Each agent has its own argument template, since Claude Code and Codex differ in how they take a prompt, a session and permissions.
  - The pages say "agent" in their labels, not a product name.
- **Builder output folder:** the builder's own build target gains a choice between `buzz/movies/<movie>` (the new default for first production) and `scenes/<topic>/<movie>` (as today).
- **Pushes always ask first.** Every push shows the changes and waits for the user's OK, because pushes publish live sites.

## Outputs

Built files go under `buzz/generate/output/`, which is git-ignored. Each kind of target gets its own folder, and no output folder is called "buzz":

| Folder | What it is | Published to | Links shown |
| --- | --- | --- | --- |
| `output/buzz-app/<app>/` | `manifest.json`, `plugin.js` and a zip | The Buzz online system (below) | the Buzz App listing, plus a model.earth preview |
| `output/web/goals/<movie>/` | A static page for a goals scene | cloud.model.earth (CloudRoot) | `https://cloud.model.earth/…` |
| `output/web/neighborhood/<movie>/` | City, building and holiday scenes | neighborhood.org (CloudRoot) | `https://neighborhood.org/…` |
| `output/web/dreamstudio/<movie>/` | Ancient World scenes | `scenes/world/<movie>/` in the DreamStudio Cloudflare webroot (`../cloudflare`) | the DreamStudio URL |

**Which site a movie goes to** follows its topic: goals → cloud.model.earth; city, building and holiday → neighborhood.org; ancient → DreamStudio.

**Pushing to Buzz.** Buzz lists a plugin from a public GitHub repo, a branch and a folder, named in the directory's `sources.txt` (see `../PUBLISHING.md`).

- **Where built apps go:** `output/` stays ignored. "Push to Buzz" copies a built app from `output/buzz-app/<app>/` into `buzz-studio/<app>/`. That folder sits beside buzz in the webroot, outside the buzz repo, so our fork of buzz-plugins isn't cluttered with built files.
- **What buzz-studio is:** the user's fork of DreamStudioCode/buzz-studio, which so far holds only a README. CloudRoot's `.gitignore` will leave it out (`/buzz-studio`), as it does `content/`.
- **Getting it** (done): the Generate page's Buzz Studio card guides the user through forking DreamStudioCode/buzz-studio and cloning the fork, the same two steps as the content repo's (`repos.js`, and the bridge's `/api/repo/clone`). Once it's cloned, the card lists the apps in it: each folder with a `manifest.json`.
- **Checking and pushing:** Push to Buzz runs `pnpm run check-plugin buzz-studio/<app>` from the buzz checkout, then commits and pushes in buzz-studio after you confirm.
- Each app is added to `sources.txt` once, through a pull request to the directory. After that, each push updates the listing on the next crawl.

**Deploying the sites.**

- cloud.model.earth and neighborhood.org are both routes of the one CloudRoot Worker (`worker/wrangler.toml`), so both domains serve the same files.
- So "neighborhood.org for city, building and holiday" is decided by which domain the links use. A host-based rule in the Worker can come later if each site should show only its own scenes.
- `scenes/` is git-ignored in CloudRoot and is **not** checked out by `.github/workflows/deploy-worker.yml`, so scenes aren't live on either domain today. The deploy needs a step that checks out ModelEarth/scenes, as it already does for DesktopFolders/veil. Either that, or published scene pages get copied into a tracked folder.

## Moving Home Garden to `scenes/garden/craftsman`

The 3D scene moves, and the app shell stays in buzz (under generate). Proposed placement:

| From `buzz/worldseasons/` | To |
| --- | --- |
| `src/world.ts`, `world-kit/land/home/nature/estate/bots.ts`, `seasons.ts`, `catalog.ts`, `home-nav.ts`, `src/assets/` | `scenes/garden/craftsman/src/` |
| A built static page of the scene (today's `spring/`) | `scenes/garden/craftsman/index.html` + `assets/` |
| `grove/` (Grove's patches, hotspots, assets and floorplan) | `scenes/producer/episodes/biodiversity/` (it belongs to the episode flow, not the garden) |
| `build-world.mjs` (bundles the episodes into one plugin) | split: the episode flow goes to `scenes/producer/`, and the Buzz packaging to `buzz/generate/` |
| `src/app.tsx`, `talk-circle.ts`, `store.ts`, `styles.ts`, `voice.ts`, `brain.ts`, `tools.ts`, `episodes.tsx`, `cards.tsx`, `creators.ts`, `slots.ts`, `keys.ts`, `diag*`, `info-readmes.ts`, `pos.tsx`, `vizz.tsx`, `spring.tsx`, `index.tsx`, `buzz.ts`, `react.ts`, `deps.ts` | `buzz/generate/shell/` |
| `creators/`, `vendor/`, `package.json`, `tsconfig.json`, `vite.config.ts`, `demo/` | `buzz/generate/` |
| `buzz/`, `buzz-spring/`, `buzz-spring.zip`, `spring/`, `preview/` (old built outputs) | `../buzz-delete/worldseasons/` once the new outputs are built and checked |

**Untangling the scene from the shell.** Today `world.ts` imports `store` and `keys`, and `home-nav.ts` imports `episodes` and `tools`.

- The scene gets a small interface instead: settings in (season, contrast, quality…), plus callbacks out for navigation and the talk circle.
- That way the scene in the scenes repo doesn't import buzz code, and other movies can use the same shell.

**What runs the build.** `node_modules` stays in `buzz/generate`, and the scene sources are built from their path in the scenes repo, so the scenes repo needs no package install.

**Links to update when it moves:**

- `page` for Home Garden in `project/goals/world/episodes.js`
- the links in buzz/README.md and index.html
- buzz/AGENTS.md's WorldSeasons section, which becomes a Generate section

`https://model.earth/buzz/worldseasons/spring/` is live, so `buzz/worldseasons/spring/index.html` could stay behind as a one-line redirect to the new home.

## `scenes/producer`

- **What it does:** it orchestrates the project/goals/world episode flow:
  - reads an episode list (goals or content)
  - resolves each episode's movie folder
  - writes each episode's bridge (`bridge.js`, `episode.css`, as build-world.mjs does today)
  - hands the ordered set to buzz/generate for packaging
- **What it holds:** the per-episode extras that aren't part of a movie (Grove's patches, the creators' cards).
- **What it doesn't do:** it doesn't build Buzz plugins. That's buzz/generate's job, so another app could use the producer too.

## Phase 3 as built

- **Routes:** `buzz/generate/bridge-routes.mjs`, which the scene builder's bridge (`project/builder/bridge.mjs`, port 8787) loads when it's in the webroot: `/api/movies`, `/api/movie/copy`, `/api/movie/edit`, `/api/movie/attach`, `/api/movie/stop` and `/api/movie/upload`. They act only on movies the index lists, in the three sources, not archived. The Generate bridge (port 8788) keeps the episode lists and the content repo's clone.
- **Edit:** the bridge adds the request, dated, to the movie's `AGENTS.md`, then runs the agent in its folder, resuming the folder's session when it has one. The Movies page streams the log, as the builder shows a build's.
- **Agent:** `AGENT` (`claude`, the default, or `codex`) and `AGENT_BIN` (falling back to `CLAUDE_BIN`, then the agent's name). Codex's arguments (`codex exec --json --full-auto`) are untested here, since Codex isn't installed on this computer.
- **Builder output:** the builder's Output choice: Goal scene (`scenes/<topic>`, still the default) or In production (`buzz/movies`, the bridge's folder `movies/<name>`, with earlier builds in `buzz/movies/archive/`).

## Phases

1. **Scaffold** (done): `buzz/movies/`, the `.gitignore` entries, and this plan.
2. **Movies page, read-only** (done): lists the episode lists and the movies from all three sources (`movies.mjs`, `movie/index.html`), and links to `/project/builder`. Edit, Copy and Upload Changes show but are off until phase 3.
3. **Bridge routes** (done): Add New, Copy, Edit and Upload Changes, using the generic agent setting, plus the builder's option to write into `buzz/movies`.
4. **Move Craftsman:** add the scene's settings interface, move the files, and build the scene from `scenes/garden/craftsman`. Check that it matches today's Spring page.
5. **Producer:** move the episode flow out of build-world.mjs into `scenes/producer/`.
6. **Outputs and publishing:**
   - build `output/buzz-app` and `output/web/*`
   - the buzz-studio fork-and-clone steps, Push to Buzz into `buzz-studio/<app>/`, and the push to DreamStudio's `scenes/world/`
   - push to scenes or content, and the CloudRoot deploy checkout of scenes
   - links to each live result
7. **Retire buzz/worldseasons:** move what's left to `../buzz-delete/`, and leave the redirect behind.

## Decided

- **Built Buzz apps** go in `buzz-studio/<app>/`, the user's fork of DreamStudioCode/buzz-studio, cloned beside buzz in the webroot (see Pushing to Buzz). They aren't committed to the buzz repo.
- **Ancient World scenes** go in `scenes/world/<movie>/` in the DreamStudio webroot (`../cloudflare`). That folder doesn't exist yet: the first upload makes it. Pushing there is outside the CloudRoot webroot, so it needs your OK each time.
- **The content repo's episode list** is `episodes.json` at its top (ModelEarth/content has the first, with Georgia Tech Buzz).
- **Content repo movies** go in its `movies/` folder, as `movies/<movie>/`.
- **An uploaded movie is edited where it is**, in `scenes` or `content`. Edit doesn't move it back into `buzz/movies`.
- **Studios on the Goals plugin and WorldSeasons Spring:** both builds read each episode's `creator` from episodes.js, with each studio from `studios.json` (`../worldseasons/creators/creators.mjs`), so they show the same studios as the Generate page after their next build.

## Open questions

1. **Buzz App links.** Is there a public URL or deep link for a listed plugin in the Buzz App, or should links go to the directory listing?
2. **Topic for buildings.** "Building" isn't one of the builder's themes yet (ancient, garden, city, holiday). Should it be added, and should "garden" go to neighborhood.org or cloud.model.earth?
3. **Old URL.** Keep a redirect at model.earth/buzz/worldseasons/spring/, or let it go?
