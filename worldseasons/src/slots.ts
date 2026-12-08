// The upper-right column of WorldSeasons Spring, the same on the home page and in every episode: under the header's buttons,
// a scene creator's logo (src/creators.ts), then an avatar (a scene's guide, such as Canopy's Claudia) under it, or in the
// logo's place where there's none. Their right edges line up, left of a scene's own Menu button.
//   * The home page: an element with class ws-avatar-slot (src/styles.ts places it).
//   * An episode: its avatar is the element SOURCES' avatar names in build-world.mjs (a selector, such as "#cg"); bridge.js
//     finds it, marks it ws-avatar and places it (placeAvatar), and puts SLOT_CSS in the episode, which places the logo.
//     Moving it (dragging Claudia) still works: the scene's own inline styles take over.

/** In px: the column's right edge, from the page's right; the logo's height until it's measured (bridge.js measures it, as
 *  --ws-logo-h); and the gap under it. The column's width is --ws-slot-w (SLOT_CSS): the avatar's, and the logo's, which is
 *  RING wider on each side, as an avatar's frame has a RING px ring drawn outside it, so their outer edges line up. */
export const SLOT = { right: 56, logo: 66, gap: 12 } as const;
/** Where the header's buttons end, plus 8px: what an episode is sent as --ws-top-b (src/episodes.tsx), and the home page's. */
export const TOP_B = 68;
export const RING = 2;

/** The column's lengths as CSS custom properties, set on <html> in an episode and on .ws-root on the home page. Where a logo
 *  shows, the episode's <html> has class ws-has-logo, and the avatar's top moves down below it. */
export const slotVars = (): Record<string, string> => ({ "--ws-slot-right": `${SLOT.right}px`, "--ws-logo-h": `${SLOT.logo}px`, "--ws-slot-gap": `${SLOT.gap}px` });
export const AVATAR_TOP = "var(--ws-avatar-top, var(--ws-top-b, 68px))";

/** The CSS for the column: in the home page's stylesheet (src/styles.ts), and added to each episode by bridge.js. */
export const SLOT_CSS = `
html.ws-spring { ${Object.entries(slotVars()).map(([k, v]) => `${k}: ${v};`).join(" ")} }
.ws-root { ${Object.entries(slotVars()).map(([k, v]) => `${k}: ${v};`).join(" ")} --ws-top-b: ${TOP_B}px; }
html.ws-spring, .ws-root { --ws-avatar-top: var(--ws-top-b, ${TOP_B}px); --ws-slot-w: min(210px, 22vw, calc((100vh - var(--ws-top-b, ${TOP_B}px) - var(--ws-fly-b, 140px) - 230px) * .75)); }
html.ws-spring.ws-has-logo { --ws-avatar-top: calc(var(--ws-top-b, ${TOP_B}px) + var(--ws-logo-h) + var(--ws-slot-gap)); }
html.ws-spring .wsc-badge { top: var(--ws-top-b, ${TOP_B}px); right: calc(var(--ws-slot-right) - ${RING}px); width: calc(var(--ws-slot-w) + ${2 * RING}px); }
.ws-avatar-slot { position: absolute; z-index: 9; top: var(--ws-avatar-top); right: var(--ws-slot-right); width: var(--ws-slot-w); }
`;

/** Puts an episode's avatar in the column: fixed, its top under the logo (or the header's buttons), its right edge on the
 *  column's. Inline, as the scene's own dragging sets it, so a drag moves it from there. Its width is the scene's CSS, which
 *  sets it to var(--ws-slot-w) (spring/episode.css). */
export function placeAvatar(el: HTMLElement) {
  el.classList.add("ws-avatar");
  Object.assign(el.style, { position: "fixed", top: AVATAR_TOP, right: "var(--ws-slot-right)", left: "auto", bottom: "auto" });
}
