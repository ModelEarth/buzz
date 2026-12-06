// The entry of WorldSeasons Spring: WorldSeasons as the intro, with the five Project Goals episodes. build-world.mjs builds it
// into buzz-spring/plugin.js and declares the episodes (their pages, scripts and the navigation that runs in each) at the top
// of that file as __WS_SPRING__, so the bundler never handles the megabytes they take.
import type { Context } from "@buzz/author";
import type { Spring } from "./episodes";
import { start } from "./index";

export { inject } from "./index";

declare const __WS_SPRING__: Spring | undefined;

export function apply(ctx: Context) {
  if (typeof __WS_SPRING__ === "undefined") throw new Error("WorldSeasons Spring was built without its episodes: run build-world.mjs");
  start(ctx, __WS_SPRING__);
}
