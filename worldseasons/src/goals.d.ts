// Project Goals' shared modules, which build-world.mjs bundles into WorldSeasons Spring (src/spring.tsx) from project/goals.
declare module "@goals/world/panels.js" {
  export const worldPanels: import("./home-nav").WorldPanels;
}
declare module "@goals/world/panels.css?raw" {
  const css: string;
  export default css;
}
declare module "@engine/js/talk-circle.js";
declare module "@engine/css/talk-circle.css?raw" {
  const css: string;
  export default css;
}
// The info icon's tabs (localsite's page tabs, which set window.PageTabs) and their READMEs, as text.
declare module "@localsite/js/page-tabs.js";
declare module "@localsite/css/page-tabs.css?raw" {
  const css: string;
  export default css;
}
declare module "@engine/info/*.md?raw" {
  const md: string;
  export default md;
}
declare module "@goals/world/keymap.js" {
  export const UNIVERSAL: import("./keys").Keymap;
  export function keymap(win?: Window): import("./keys").Keymap;
  export function isKey(e: KeyboardEvent, action: string, map?: import("./keys").Keymap): boolean;
  export function legend(has?: Record<string, unknown>, map?: import("./keys").Keymap): import("./keys").LegendRow[];
}
declare module "@goals/world/controls.js" {
  export function swapKey(win?: Window): { readonly swapped: boolean; toggle(): void; on(f: (swapped: boolean) => void): () => void };
}
