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

## An icon for each added episode

Every episode you add needs an `icon`. Always give it as a full, non-relative URL or as a `data:` URL, never as a relative path, because the list is read from pages in other folders and on other sites. For an external episode, try these in order:

1. **The site's own favicon.** Fetch the page and read the `<link rel="icon">`, `<link rel="shortcut icon">` or `<link rel="apple-touch-icon">` in its `<head>`.
   - Resolve its `href` against the page's URL to get the full URL, such as `https://example.org/static/icon.svg`.
   - If the `href` is already a `data:` URL, use it as it is. Georgia Tech Buzz's icon is one.
2. **`/favicon.ico` at the site's root.** Use `https://<host>/favicon.ico`, but only if it answers 200 with an image content type.
3. **A simple SVG icon you make.** If the site has neither, draw one in the site's colors: a shape, or one or two letters of its name. Give it as a `data:image/svg+xml,...` URL with `#` written as `%23`.
   - Keep it legible at 26 px.
   - Use the box's full `viewBox`, so it fills the icon square.

Before using an icon, check that the URL loads. A dead icon leaves an empty square.

**For `color`:** use the site's `<meta name="theme-color">` if it has one, otherwise the main color of its logo or header. The icon has to stand out on it.

**For a scene in the content repo** (not an external one): use step 3. The content repo isn't served from a fixed site yet, so a file in it has no full URL to point to.
