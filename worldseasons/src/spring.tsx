// The entry of WorldSeasons Spring: WorldSeasons as the intro, with the six Project Goals episodes. build-world.mjs builds it
// into buzz-spring/plugin.js and declares the episodes (their pages, scripts and the navigation that runs in each) at the top
// of that file as __WS_SPRING__, so the bundler never handles the megabytes they take.
import type { Context } from "@buzz/author";
import type { Spring } from "./episodes";
import { start } from "./index";
// The navigation every episode has, for the garden too (src/home-nav.ts): build-world.mjs resolves @goals to project/goals.
import { worldPanels } from "@goals/world/panels.js";
import panelsCss from "@goals/world/panels.css?raw";
// And the talk circle the site's scenes have (engine/js/talk-circle.js, which sets window.TalkCircle), styled with the season's
// colors and WorldSeasons' microphone (src/talk-circle.ts).
import "@engine/js/talk-circle.js";
import talkCss from "@engine/css/talk-circle.css?raw";

export { inject } from "./index";

declare const __WS_SPRING__: Spring | undefined;

export function apply(ctx: Context) {
  if (typeof __WS_SPRING__ === "undefined") throw new Error("WorldSeasons Spring was built without its episodes: run build-world.mjs");
  start(ctx, { ...__WS_SPRING__, shared: { worldPanels, css: panelsCss, talkCss } });
}
