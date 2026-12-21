// The entry of WorldSeasons Spring: WorldSeasons as the intro, with the six Project Goals episodes. build-world.mjs builds it
// into buzz-spring/plugin.js and declares the episodes (their pages, scripts and the navigation that runs in each) at the top
// of that file as __WS_SPRING__, so the bundler never handles the megabytes they take.
import type { Context } from "@buzz/author";
import type { Spring } from "./episodes";
import { start } from "./index";
// The navigation every episode has, for the garden too (src/home-nav.ts): build-world.mjs resolves @goals to project/goals.
import { worldPanels } from "@goals/world/panels.js";
import panelsCss from "@goals/world/panels.css?raw";
// The keys the episodes share (keymap.js), and Z to swap the arrows and W A S D (controls.js), for the garden too.
import { isKey, keymap, legend } from "@goals/world/keymap.js";
import { swapKey } from "@goals/world/controls.js";
// And the talk circle the site's scenes have (engine/js/talk-circle.js, which sets window.TalkCircle), styled with the season's
// colors and WorldSeasons' microphone (src/talk-circle.ts).
// Its info icon (ⓘ) opens the commands in localsite's page tabs, imported first so the circle finds window.PageTabs: Weather,
// Voices, Locations and Music, each a README from engine/info/, carried here (src/info-readmes.ts) as on /project/goals/.
import "@localsite/js/page-tabs.js";
import pageTabsCss from "@localsite/css/page-tabs.css?raw";
import weatherMd from "@engine/info/weather.md?raw";
import voicesMd from "@engine/info/voices.md?raw";
import locationsMd from "@engine/info/locations.md?raw";
import musicMd from "@engine/info/music.md?raw";
import { useInfoReadmes } from "./info-readmes";
import "@engine/js/talk-circle.js";
import talkCss from "@engine/css/talk-circle.css?raw";

export { inject } from "./index";

declare const __WS_SPRING__: Spring | undefined;

export function apply(ctx: Context) {
  if (typeof __WS_SPRING__ === "undefined") throw new Error("WorldSeasons Spring was built without its episodes: run build-world.mjs");
  const keys = { map: keymap(), isKey: (e: KeyboardEvent, a: string) => isKey(e, a), legend: (has?: Record<string, unknown>) => legend(has), mode: swapKey() };
  useInfoReadmes({ weather: weatherMd, voices: voicesMd, locations: locationsMd, music: musicMd });
  start(ctx, { ...__WS_SPRING__, shared: { worldPanels, css: panelsCss, talkCss: talkCss + "\n" + pageTabsCss, keys } });
}
