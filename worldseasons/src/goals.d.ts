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
