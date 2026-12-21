# Generate

These notes are for agents (Claude Code, Codex or another CLI) working in buzz/generate. Its plan is PLAN.md. Starting its bridge is covered in ../AGENTS.md, under "Generate".

## Episode lists

The Generate pages show two episode lists:

- **The goals list:** `EPISODES` in project/goals/world/episodes.js.
- **The user's own list:** `episodes.json` at the top of their content repo, which is cloned into the webroot as content/ (PLAN.md, Episode lists).

The pages draw both with lists.js.

`episodes.json` is either an array of episodes or `{ "title": "...", "episodes": [...] }`. Each episode has these fields:

| Field | What it is |
| --- | --- |
| `story` | Its id: short, lowercase, with hyphens (`georgia-tech-buzz`). Unique in the list. |
| `title` | Its full name. |
| `label` | Its name in the list, if shorter than the title. |
| `line` | The second line under its name. External episodes default to `Website · <host>`. |
| `page` | Where it opens: a path in the content repo for a scene there, or a full `https://` URL for an **external episode**. |
| `icon` | Its icon, as a full URL or a `data:` URL (see below). |
| `color` | The square behind the icon, and the card's hover color. |
| `creator` | Optional: the studio that made the scene, a key in studios.json here, whose logo shows on the right of its row. |

**External episodes.** An external episode is a scene that is actually another website. Its `page` is a full URL on another site, such as Georgia Tech Buzz at `https://ramblin-ten.vercel.app/`. The list opens it in a new tab and marks it with ↗.

## Studios

`studios.json` lists the studios that make scenes, by key (the key is what an episode's `creator` gives). Each has:

| Field | What it is |
|---|---|
| `name` | Its name, as the Studio dropdown shows it. |
| `link` | Its site. Its logo links there, unless it has a card. |
| `icon` | A square mark: a path on this site or a full URL. |
| `logo` | Its logo, often a wide wordmark, for a light background. |
| `logoDark` | Optional: its logo for a dark background. The rows are dark, so they use this one first. |

A row shows the studio's logo; without one, its icon and name; without either, its name. A badge-shaped logo (Senara's) fills the badge, and a wordmark sits inside it. A studio with a card in ../worldseasons/creators/creators.json (Senara) opens that card when its logo is pressed. To add a studio, add an entry here; leave a field empty ("") until it's known.

The Goals plugin (worlds-plugin's build-goals.mjs) and WorldSeasons Spring (../worldseasons/build-world.mjs) read `creator` from episodes.js too, through ../worldseasons/creators/creators.mjs, which takes each studio from studios.json (logoDark first, or its icon and name) and its card from creators.json. A studio set here shows in their Episodes lists after their next build; icons and logos given as web addresses are fetched and built in.

## Adding and editing an episode

The My Desktop list on the Generate page has an **Add** button (blue) that opens a form, which the user fills in. It takes:

- a scene name;
- a link, either a path on this site (`/scenes/water/carlsbad-desalination-plant`) or a full URL for an external episode;
- an optional second line;
- an icon: Auto, or one of the goals' icons (project/goals/world/img/icons);
- a studio, from the Studio dropdown at the right of the icon.

Each row in both lists has a 3-dot menu with **Edit**, which opens the same form inside that row; several rows can be open at once. Saving goes through the bridge (`/api/episodes/edit`):

- **My Desktop:** it rewrites the episode in `content/episodes.json`, and can keep its icon or change it.
- **Goal Episodes:** it rewrites that episode's one-line entry in `project/goals/world/episodes.js`: its `label`, its `line` (removed when empty, so the list shows its goal), its `creator` (removed for Studio..., the dropdown's first choice) and its `page`, written relative to episodes.js. Its icon and color stay its goal's. That list feeds the world pages' Episodes tab, the Goals plugin and WorldSeasons Spring, so check them after an edit.

Until the user's content repo has its own `episodes.json`, My Desktop's title is Desktop, and it shows the default list, ModelEarth/content's (read from GitHub, without menus or dragging), first, with the line naming its source under it, then the Add button, then the content repo's two steps under the heading Local Setup. Until the Generate bridge answers and `content/` is a clone, pressing Add hides it and opens a panel saying what it needs instead of the form: the bridge, with a Get CloudRoot button (github.com/modelearth/CloudRoot) to run it locally, or the content clone. Its Close brings Add back. Pressing Add then first offers to copy that list into `content/episodes.json` (the bridge's `/api/episodes/copy-default`, which writes it only when there's none yet), or the form starts a new list with one episode.

Rows in both lists can also be dragged to change the order. A short move starts the drag, so a plain click still opens the scene, and Escape puts the row back. The bridge (`/api/episodes/order`) saves the new order: it reorders `content/episodes.json`, or moves the one-line entries in `episodes.js`, keeping its intro (Home Garden) first. The order of episodes.js is the episodes' numbering everywhere, so a scene that reads it, such as Cave's "Go to episode n", follows it at once; the Goals plugin follows it once it's rebuilt.

The Generate bridge (`/api/episodes/add` in bridge.mjs) then:

- checks that the path exists in the webroot, adding a trailing `/` to a folder;
- gives the episode a `story` from its name;
- finds or makes its icon and color, following the steps below;
- appends it to `content/episodes.json`, uncommitted.

The form's icon in use sits at the right of its Save and Cancel buttons. Pressing it shows the choices: Keep (when editing), Auto, the goals' icons, and a field for up to three characters, which the bridge draws in white as the icon. With Auto, the bridge uses the page's own icon; for a scene on this site without one, the goal icon for its topic (water scenes get the water icon), else a scene icon (a framed landscape). It uses letters only when they're typed there.

## The Movies page's routes

The Movies page (`movie/`) asks the scene builder's bridge (`project/builder/bridge.mjs`, port 8787, at the address the builder page saved), not the Generate bridge. That bridge loads `bridge-routes.mjs` here when it's in the webroot, so restart it after editing this file. The routes (each described at the top of the file) list the movies (`movies.mjs` first), Copy into `buzz/movies/<name>`, Edit (the request goes dated into the movie's `AGENTS.md`, then the agent runs in its folder, where it lives) and Upload Changes (a preview without `confirm`; with it, the move, a commit of that folder alone, and a push). An upload always shows its preview first and waits for the user to press Upload and push, since a push publishes. Movies go to `scenes/<topic>/<movie>` or `content/movies/<movie>`; one already there is edited in place and isn't uploaded again.

## An icon for each added episode

Every episode you add needs an `icon`. Always give it as a full, non-relative URL or as a `data:` URL, never as a relative path, because the list is read from pages in other folders and on other sites. For an external episode, try these in order:

1. **The site's own favicon.** Fetch the page and read the `<link rel="icon">`, `<link rel="shortcut icon">` or `<link rel="apple-touch-icon">` in its `<head>`.
   - Resolve its `href` against the page's URL to get the full URL, such as `https://example.org/static/icon.svg`.
   - If the `href` is already a `data:` URL, use it as it is. Georgia Tech Buzz's icon is one.
2. **`/favicon.ico` at the site's root.** Use `https://<host>/favicon.ico`, but only if it answers 200 with an image content type.
3. **A simple SVG icon you make.** If the site has neither, draw a pictogram of what it shows, in white on its color, as the goals' icons are, not letters. Give it as a `data:image/svg+xml,...` URL with `#` written as `%23`.
   - Keep it legible at 26 px.
   - Use the box's full `viewBox`, so it fills the icon square.

Before using an icon, check that the URL loads. A dead icon leaves an empty square.

**For `color`:** use the site's `<meta name="theme-color">` if it has one, otherwise the main color of its logo or header. The icon has to stand out on it.

**For a scene on this site** (a path such as `/scenes/...`), or one in the content repo: use the page's own icon only if it's a `data:` URL, otherwise the goal icon that fits it best (as a `data:` URL made from project/goals/world/img/icons), otherwise step 3. These pages aren't served from one fixed site, so a file in them has no full URL to point to. A scene page with `<link rel="icon" href="data:,">` has no icon. For `color`, use its topic's color, as bridge.mjs does (`TOPIC_COLORS`: water is `#2f6f9f`).
