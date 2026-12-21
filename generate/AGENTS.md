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
| `creator` | Optional: a key in ../worldseasons/creators/creators.json, which adds that creator's logo. |

**External episodes.** An external episode is a scene that is actually another website. Its `page` is a full URL on another site, such as Georgia Tech Buzz at `https://ramblin-ten.vercel.app/`. The list opens it in a new tab and marks it with ↗.

## Adding and editing an episode

The My Desktop list on the Generate page has an **Add** button (blue) that opens a form, which the user fills in. It takes:

- a scene name;
- a link, either a path on this site (`/scenes/water/carlsbad-desalination-plant`) or a full URL for an external episode;
- an optional second line;
- an icon: Auto, or one of the goals' icons (project/goals/world/img/icons).

Each row in both lists has a 3-dot menu with **Edit**, which opens the same form inside that row; several rows can be open at once. Saving goes through the bridge (`/api/episodes/edit`):

- **My Desktop:** it rewrites the episode in `content/episodes.json`, and can keep its icon or change it.
- **Goal Episodes:** it rewrites that episode's one-line entry in `project/goals/world/episodes.js`: its `label`, its `line` (removed when empty, so the list shows its goal) and its `page`, written relative to episodes.js. Its icon and color stay its goal's. That list feeds the world pages' Episodes tab, the Goals plugin and WorldSeasons Spring, so check them after an edit.

The Generate bridge (`/api/episodes/add` in bridge.mjs) then:

- checks that the path exists in the webroot, adding a trailing `/` to a folder;
- gives the episode a `story` from its name;
- finds or makes its icon and color, following the steps below;
- appends it to `content/episodes.json`, uncommitted.

The form's icon in use sits at the right of its Save and Cancel buttons. Pressing it shows the choices: Keep (when editing), Auto, the goals' icons, and a field for up to three characters, which the bridge draws in white as the icon. With Auto, the bridge uses the page's own icon; for a scene on this site without one, the goal icon for its topic (water scenes get the water icon), else a scene icon (a framed landscape). It uses letters only when they're typed there.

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
