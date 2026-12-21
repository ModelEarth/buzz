// One module per plugin, so the styles are embedded and scoped by the `ws-` prefix. The kiosk keeps its own seasonal
// palette rather than Buzz's tokens: it is meant to be the whole screen, with large type and large targets.
import { SLOT_CSS } from "./slots";

export const styles = `${SLOT_CSS}
.ws-root { --ws-scale: 1; --ws-r: 22px; --ws-dock-h: calc(125px + 26px * var(--ws-scale)); --ws-font: ui-rounded, "SF Pro Rounded", "Nunito", system-ui, -apple-system, "Segoe UI", sans-serif;
  position: relative; height: 100%; min-height: 560px; font-family: var(--ws-font); color: var(--ws-ink); font-size: calc(17px * var(--ws-scale));
  -webkit-font-smoothing: antialiased; }
.ws-root { --ws-fill: rgba(255,255,255,.6); --ws-fill-hi: rgba(255,255,255,.85); --ws-solid: #ffffff; --ws-on-ink: #ffffff; --ws-edge: rgba(255,255,255,.55);
  --ws-halo: rgba(255,255,255,.8); --ws-shadow: rgba(20,20,40,.35); --ws-good: #17794a; --ws-warn: #8a5200; --ws-bad: #a32626; }
.ws-root[data-mode="dark"] { color-scheme: dark; --ws-fill: rgba(255,255,255,.07); --ws-fill-hi: rgba(255,255,255,.13); --ws-on-ink: #15151c; --ws-edge: rgba(255,255,255,.1);
  --ws-halo: rgba(0,0,0,.7); --ws-shadow: rgba(0,0,0,.6); --ws-good: #7fe0a8; --ws-warn: #ffc46b; --ws-bad: #ff9a9a; }
/* In dark mode a chosen tab, chip or pill, and the send button, stay dark: the season's color marks them instead of a white fill. */
.ws-root[data-mode="dark"] .ws-tab[aria-selected="true"], .ws-root[data-mode="dark"] .ws-chip[aria-pressed="true"], .ws-root[data-mode="dark"] .ws-pill[aria-pressed="true"] { background: var(--ws-glass-strong); color: var(--ws-ink); border-color: var(--ws-accent); box-shadow: inset 0 0 0 1px var(--ws-accent); }
.ws-root[data-mode="dark"] .ws-send { background: var(--ws-glass-strong); color: var(--ws-ink); box-shadow: inset 0 0 0 1.5px var(--ws-accent); }
.ws-root *, .ws-root *::before, .ws-root *::after { box-sizing: border-box; }
.ws-root, .ws-root * { transition-property: background-color, border-color, color, box-shadow; transition-duration: .6s; transition-timing-function: ease; }
#fullscreen.ws-stage { position: absolute; inset: 0; overflow: hidden; isolation: isolate;
  background: radial-gradient(120% 90% at 20% 0%, var(--ws-sky-1), transparent 60%), radial-gradient(110% 80% at 100% 100%, var(--ws-sky-3), transparent 55%), linear-gradient(160deg, var(--ws-sky-1), var(--ws-sky-2)); }
#fullscreen.ws-stage.ws-kiosk { position: fixed; inset: 0; z-index: 2147483000; }
.ws-world { position: absolute; inset: 0; z-index: 0; }
.ws-world-canvas { display: block; width: 100%; height: 100%; cursor: grab; touch-action: none; }
.ws-world-canvas:active { cursor: grabbing; }
.ws-move-bar { position: absolute; z-index: 12; left: 0; right: 0; margin: 0 auto; width: fit-content; top: 76px; display: flex; align-items: center; gap: 8px; padding: 8px 10px 8px 16px; border-radius: 999px; max-width: calc(100% - 32px); animation: ws-in .3s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-legend-head { margin: 14px 0 6px; font-size: .86em; color: var(--ws-ink-soft); }
.ws-legend { display: grid; grid-template-columns: auto 1fr; gap: 4px 12px; font-size: .84em; line-height: 1.35; }
.ws-legend b { white-space: nowrap; }
.ws-placing { position: absolute; z-index: 12; top: 74px; right: 16px; display: flex; align-items: center; gap: 12px; max-width: min(420px, calc(100% - 32px)); padding: 8px 8px 8px 16px; border-radius: 22px; color: var(--ws-ink); font-weight: 600; font-size: .92em; line-height: 1.3; animation: ws-in .3s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-placing .ws-btn { flex: none; }
.ws-asset-pop { position: absolute; z-index: 12; left: 0; right: 0; margin: 0 auto; top: 76px; width: min(600px, calc(100% - 32px)); max-height: calc(100% - 96px); overflow-y: auto; scrollbar-width: thin; padding: 18px 22px 18px; border-radius: 24px; color: var(--ws-ink); animation: ws-in .3s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-asset-pop-head { display: flex; align-items: center; gap: 12px; padding-right: 36px; }
.ws-asset-pop-head > span { font-size: 38px; line-height: 1; }
.ws-asset-pop-head b { display: block; font-size: 1.2em; }
.ws-asset-pop-head small { display: block; font-size: .85em; font-weight: 700; color: var(--ws-ink-soft); }
.ws-asset-pop p { margin: 10px 0 0; font-size: .95em; line-height: 1.45; }
.ws-asset-pop-shot { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; margin-top: 14px; border-radius: 16px; box-shadow: 0 10px 28px -16px var(--ws-shadow); }
.ws-asset-pop a.ws-chip { text-decoration: none; color: var(--ws-ink); }
/* Get Involved sits in the middle of the screen, top to bottom (auto margins, since the ws-in animation owns transform). */
.ws-asset-pop.ws-involved { top: 0; bottom: 0; margin: auto; height: fit-content; }
/* Drag it from anywhere but its buttons and links. */
.ws-asset-pop.ws-involved { cursor: grab; touch-action: none; user-select: none; -webkit-user-select: none; }
.ws-asset-pop.ws-involved[data-dragging="true"] { cursor: grabbing; }
.ws-asset-pop.ws-involved :is(a, button) { cursor: pointer; }
.ws-move-what { display: flex; align-items: center; gap: 10px; margin-right: 6px; min-width: 0; }
.ws-move-what > span:first-child { font-size: 28px; line-height: 1; }
.ws-move-what b { display: block; font-size: 1em; color: var(--ws-ink); }
.ws-move-what small { display: block; font-size: .78em; font-weight: 600; color: var(--ws-ink-soft); white-space: nowrap; }
.ws-move-turn { width: 46px; height: 46px; flex: none; display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--ws-line); background: var(--ws-fill); color: var(--ws-ink); cursor: pointer; }
.ws-move-turn:hover { background: var(--ws-fill-hi); }
.ws-move-delete { white-space: nowrap; }
.ws-move-delete:not([data-variant]) { background: var(--ws-fill); color: var(--ws-bad); border: 1px solid var(--ws-line); box-shadow: none; }
.ws-drift { position: absolute; inset: 0; z-index: 0; overflow: hidden; pointer-events: none; }
.ws-drift span { position: absolute; top: -8%; font-size: 26px; opacity: .8; animation: ws-fall linear infinite; filter: drop-shadow(0 4px 6px rgba(0,0,0,.12)); }
@keyframes ws-fall { 0% { transform: translate3d(0,-10vh,0) rotate(0) } 100% { transform: translate3d(var(--dx, 40px), 115vh, 0) rotate(var(--rot, 360deg)) } }
.ws-wipe { position: absolute; z-index: 1; width: 40px; height: 40px; border-radius: 50%; pointer-events: none; background: radial-gradient(circle, var(--ws-glow), transparent 70%);
  animation: ws-wipe 1.4s cubic-bezier(.2,.7,.2,1) forwards; }
@keyframes ws-wipe { from { transform: translate(-50%,-50%) scale(0); opacity: 1 } to { transform: translate(-50%,-50%) scale(80); opacity: 0 } }

.ws-glass { background: var(--ws-glass); backdrop-filter: blur(22px) saturate(1.5); -webkit-backdrop-filter: blur(22px) saturate(1.5);
  border: 0; box-shadow: 0 18px 50px -18px var(--ws-shadow); border-radius: var(--ws-r); }

/* top bar */
.ws-top { position: absolute; z-index: 10; top: 16px; left: 16px; right: 16px; display: flex; align-items: center; gap: 12px; pointer-events: none; }
.ws-top > * { pointer-events: auto; }
/* The lower-left corner, 10px in; the X (upper right) and ? (lower right) sit in its right edge. Closed, only the season icon shows. */
/* The info button holds the lower-left corner, centered beside the greeting, which sits right of it. */
.ws-corner { position: absolute; z-index: 9; left: 10px; bottom: 10px; display: flex; align-items: center; gap: 8px; max-width: calc(100% - 480px); pointer-events: none; }
.ws-corner > * { pointer-events: auto; }
.ws-corner-ideas { display: flex; gap: 8px; min-width: 0; }
.ws-corner-ideas button { flex: none; min-height: 38px; padding: 0 14px; border-radius: 999px; border: 1px dashed var(--ws-line); background: var(--ws-fill-hi); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: 0 6px 18px -12px var(--ws-shadow); font: inherit; font-size: .82em; font-weight: 600; color: var(--ws-ink); cursor: pointer; white-space: nowrap; animation: ws-in .3s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-corner-ideas button:hover { background: var(--ws-solid); border-style: solid; }
.ws-info { position: relative; flex: none; width: 44px; height: 44px; display: grid; place-items: center; padding: 0; border-radius: 50%; border: 1px solid var(--ws-line); color: var(--ws-ink); cursor: pointer; box-shadow: 0 6px 18px -12px var(--ws-shadow); }
.ws-info:hover { background: var(--ws-solid); }
.ws-info[aria-pressed="true"] { background: linear-gradient(135deg, var(--ws-accent), var(--ws-accent-2)); border-color: transparent; color: var(--ws-accent-ink); box-shadow: 0 6px 18px -6px var(--ws-accent); }
.ws-hello { position: relative; flex: none; display: flex; align-items: center; gap: 14px; padding: 10px 44px 10px 12px; }
.ws-hello[data-closed="true"] { padding: 6px; border-radius: 22px; }
.ws-hello .ws-hello-corner-x { position: absolute; top: 5px; right: 5px; width: 30px; height: 30px; margin: 0; }
/* The greeting's close X is a bare X, with no circle around it. */
.ws-root[data-mode] .ws-hello .ws-hello-corner-x { border: 0; background: none; box-shadow: none; opacity: .75; }
/* On hover a soft circle appears behind it, as on the Get Involved panel's X. */
.ws-root[data-mode] .ws-hello .ws-hello-corner-x:hover, .ws-root[data-mode] .ws-hello .ws-hello-corner-x:focus-visible { opacity: 1; background: var(--ws-fill-hi); }
.ws-hello-icon { flex: none; border: 0; padding: 0; cursor: pointer; width: 48px; height: 48px; border-radius: 16px; display: grid; place-items: center; font-size: 28px; background: linear-gradient(135deg, var(--ws-accent), var(--ws-accent-2)); box-shadow: 0 6px 18px -6px var(--ws-accent); }
.ws-hello-seasons { display: flex; gap: 10px; }
.ws-hello-season { width: 48px; height: 48px; border-radius: 16px; border: 0; padding: 0; display: grid; place-items: center; font-size: 28px; background: var(--ws-fill-hi); cursor: pointer; animation: ws-in .3s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-hello-season:nth-child(2) { animation-delay: .04s; }
.ws-hello-season:nth-child(3) { animation-delay: .08s; }
.ws-hello-season:nth-child(4) { animation-delay: .12s; }
.ws-hello-season[aria-pressed="true"] { background: linear-gradient(135deg, var(--ws-accent), var(--ws-accent-2)); box-shadow: 0 6px 18px -6px var(--ws-accent); }
.ws-hello-season:hover { background: var(--ws-solid); }
.ws-hello b { display: block; font-size: 1.2em; letter-spacing: -.01em; white-space: nowrap; }
.ws-hello b span { font-weight: 600; color: var(--ws-ink-soft); }
.ws-hello small { color: var(--ws-ink-soft); font-size: .85em; }
.ws-clock { font-variant-numeric: tabular-nums; font-weight: 700; font-size: 1.5em; padding: 10px 18px; letter-spacing: -.02em; }
.ws-spacer { flex: 1; }
.ws-pill { display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 16px; border-radius: 999px; font: inherit; font-size: .9em; font-weight: 600; color: var(--ws-ink);
  border: 1px solid var(--ws-line); background: var(--ws-glass); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); cursor: pointer; }
.ws-pill:hover { background: var(--ws-glass-strong); }
.ws-settings-wrap { position: relative; }
.ws-settings { position: absolute; top: calc(100% + 10px); right: 0; width: min(400px, calc(100vw - 32px)); padding: 16px 18px 18px; display: grid; gap: 16px; animation: ws-in .3s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-settings { max-height: calc(100vh - 110px); overflow-y: auto; scrollbar-width: thin; }
.ws-settings[data-wide="true"] { width: min(480px, calc(100vw - 32px)); }
.ws-settings .ws-h { margin: 0; font-size: 1.25em; letter-spacing: .02em; text-transform: none; color: var(--ws-ink); }
.ws-set-row { display: grid; gap: 6px; }
.ws-set-row > b { font-size: .8em; text-transform: uppercase; letter-spacing: .06em; color: var(--ws-ink-soft); }
.ws-set-status { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; }
.ws-set-row small { font-size: .82em; line-height: 1.4; }
.ws-set-choices { display: flex; gap: 8px; flex-wrap: wrap; }
/* A setting's slider, between its two ends' words, and a Reset chip after. */
.ws-set-slider { display: flex; align-items: center; gap: 10px; font-size: .84em; color: var(--ws-ink-soft); }
.ws-set-slider input[type=range] { flex: 1; min-width: 0; accent-color: var(--ws-accent); cursor: pointer; }
.ws-set-slider .ws-chip { font-size: 1em; }
.ws-set-slider .ws-chip:disabled { opacity: .45; cursor: default; }
.ws-pill-icon { width: 44px; padding: 0; justify-content: center; }
.ws-pill.ws-pill-icon[aria-pressed="true"] { background: var(--ws-glass); color: var(--ws-ink); border-color: var(--ws-line); }
.ws-pill[aria-pressed="true"] { background: var(--ws-ink); color: var(--ws-on-ink); border-color: transparent; }
.ws-dot { width: 10px; height: 10px; border-radius: 50%; background: #9aa; box-shadow: 0 0 0 3px rgba(150,170,170,.2); }
.ws-dot[data-on="true"] { background: #2fbf71; box-shadow: 0 0 0 3px rgba(47,191,113,.22); }

/* left panel */
/* The panel is as tall as what it holds, up to the space above the dock, where it starts to scroll. */
.ws-panel { position: absolute; z-index: 9; top: 92px; left: 126px; max-height: calc(100% - 92px - var(--ws-dock-h) - 30px); width: min(540px, calc(100% - 142px)); display: flex; flex-direction: column; overflow: hidden;
  transition: transform .45s cubic-bezier(.2,.8,.2,1), opacity .3s; }
.ws-panel[data-open="false"] { transform: translateX(calc(-100% - 134px)); opacity: 0; pointer-events: none; }
.ws-panel-scroll { overflow-y: auto; padding: 16px; display: grid; align-content: start; gap: 18px; scrollbar-width: thin; flex: 0 1 auto; min-height: 0; }
/* The tabs row: its buttons 44px, as the buttons on the right (.ws-top's .ws-pill-icon), on the same middle line 38px down */
.ws-tabs { position: absolute; z-index: 11; top: 38px; transform: translateY(-50%); left: 16px; right: 260px; display: flex; align-items: center; gap: 8px; overflow-x: auto; scrollbar-width: none; padding: 2px; transition: left .3s ease; }
/* The Talk Circle's icon (engine/css/talk-circle.css .talk-circle-dock, 52px), when it's moved to the upper left: first in
   the row, a little larger than the buttons and on their middle line; the tabs move over for it, and the episode icons
   after them (src/home-nav.ts measures the row) */
.ws-root .talk-circle-dock[data-pos="upper-left"] { top: 12px; left: 16px; }
.ws-root:has(.talk-circle-dock[data-pos="upper-left"]:not([hidden])) .ws-tabs { left: 74px; }
/* Only its buttons take the pointer: past them, what's under the row does (an episode's own icons, in WorldSeasons Spring). */
.ws-tabs { pointer-events: none; }
.ws-tabs > * { pointer-events: auto; }
.ws-tab { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; padding: 0 14px; border: 0; border-radius: 999px; background: var(--ws-fill); font: inherit; font-size: .86em; font-weight: 700; color: var(--ws-ink); cursor: pointer; flex: none; white-space: nowrap; background: var(--ws-glass); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: 0 8px 24px -14px var(--ws-shadow); }
.ws-tabs .ws-tab { border: 1px solid var(--ws-line); }
.ws-tab span { font-size: 1.2em; }
.ws-tab-name { font-weight: inherit; }
.ws-tab-narrow, .ws-tabs-more { display: none; }
.ws-tabs-menu { position: absolute; z-index: 12; top: calc(100% + 8px); left: 2px; min-width: 230px; max-height: calc(100vh - 120px); overflow-y: auto; padding: 6px; border-radius: 18px; background: var(--ws-solid); box-shadow: 0 18px 40px -16px var(--ws-shadow); display: grid; gap: 2px; animation: ws-in .25s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-tabs-menu button { display: flex; align-items: center; gap: 10px; min-height: 48px; padding: 0 14px; border: 0; border-radius: 12px; background: none; font: inherit; font-size: .95em; font-weight: 700; color: var(--ws-ink); text-align: left; cursor: pointer; }
.ws-tabs-menu button span { font-size: 1.3em; }
.ws-tabs-menu .ws-menu-care { display: none; }
.ws-tabs-menu button:hover { background: var(--ws-fill-hi); }
.ws-tabs-menu button[aria-current="true"] { background: var(--ws-fill-hi); box-shadow: inset 0 0 0 2px var(--ws-accent); }
.ws-tabs-more .ws-tab-menu[data-active="true"], .ws-tabs-more .ws-tab-menu[aria-expanded="true"] { box-shadow: 0 0 0 1.5px var(--ws-accent); }
.ws-tab:hover { background: var(--ws-glass-strong); }
.ws-tab[aria-selected="true"] { background: var(--ws-ink); color: var(--ws-on-ink); }
.ws-tab.ws-tab-menu { width: 44px; min-height: 44px; height: 44px; padding: 0; justify-content: center; border-radius: 50%; background: var(--ws-solid); color: var(--ws-ink); }
.ws-tab.ws-tab-menu[aria-selected="true"] { box-shadow: 0 0 0 1.5px var(--ws-accent); }
/* The arrow after My Desktop: folds the buttons after it away (pointing left), and back (pointing right) */
.ws-tabs .ws-tab.ws-tab-fold { width: 44px; min-height: 44px; height: 44px; padding: 0; justify-content: center; border-radius: 50%; color: var(--ws-ink); }
.ws-tab-fold svg { margin: 0; flex: none; transition: transform .25s ease; }
.ws-tab-fold[aria-expanded="false"] svg { transform: rotate(180deg); }
.ws-tabs[data-folded="true"] > :not(.ws-tab-desk):not(.ws-tab-fold) { display: none; }
.ws-root[data-mode="dark"] .ws-tab.ws-tab-menu { background: var(--ws-glass); color: var(--ws-ink); }
.ws-root[data-mode="dark"] .ws-tab.ws-tab-menu:hover, .ws-root[data-mode="dark"] .ws-tab.ws-tab-menu[aria-selected="true"] { background: var(--ws-glass-strong); }
.ws-panel .ws-card { padding: 0; background: none; border: 0; box-shadow: none; backdrop-filter: none; -webkit-backdrop-filter: none; animation: none; }
.ws-panel .ws-card-x { top: -8px; right: -8px; }
.ws-panel .ws-card-x.ws-panel-x { top: 6px; right: 6px; z-index: 1; }
.ws-panel-scroll.ws-panel-lists { padding-top: 14px; }
.ws-panel-sub { margin: -10px 0 0 4px; display: flex; flex-wrap: wrap; gap: 8px; }
.ws-panel-sub .ws-chip { min-height: 32px; padding: 0 12px; font-size: .8em; }
.ws-panel-title { margin: 0 44px 0 4px; font-size: 1.35em; font-weight: 800; letter-spacing: -.01em; color: var(--ws-ink); line-height: 34px; }
/* My Desktop as a point-of-sale screen: clean white, plugin tiles left, the order right (Square's register style). */
.ws-panel[data-pos="true"] { width: min(920px, calc(100% - 142px)); background: #fff; border: 1px solid rgba(0,0,0,.06); border-radius: 26px; box-shadow: 0 30px 70px -30px rgba(20,30,25,.45); -webkit-backdrop-filter: none; backdrop-filter: none; }
.ws-panel-pos { padding: 14px 16px 16px; }
.ws-pos { --pos-ink: #111; --pos-soft: #6b6f73; --pos-card: #f4f4f5; --pos-line: rgba(0,0,0,.08); color: var(--pos-ink); display: grid; gap: 14px; }
.ws-pos-head { display: flex; align-items: center; gap: 10px; }
.ws-pos-seg { display: inline-flex; padding: 4px; border-radius: 999px; background: var(--pos-card); gap: 2px; flex: 0 1 auto; min-width: 0; }
.ws-pos-seg button { border: 0; background: none; font: inherit; font-size: .84em; font-weight: 700; color: var(--pos-soft); padding: 8px 14px; border-radius: 999px; cursor: pointer; white-space: nowrap; }
.ws-pos-seg button[aria-checked="true"] { background: #fff; color: var(--pos-ink); box-shadow: 0 1px 3px rgba(0,0,0,.12), 0 4px 12px -6px rgba(0,0,0,.2); }
.ws-pos-close { margin-left: auto; width: 40px; height: 40px; border-radius: 50%; border: 0; background: var(--pos-card); color: var(--pos-ink); display: grid; place-items: center; cursor: pointer; flex: none; }
.ws-pos-close svg { width: 20px; height: 20px; }
.ws-pos-body { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 16px; align-items: start; }
.ws-pos-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
.ws-pos-tile { position: relative; aspect-ratio: 1; border-radius: 12px; overflow: hidden; box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); }
.ws-pos-tile::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(0,0,0,.55), rgba(0,0,0,0) 48%); pointer-events: none; }
.ws-pos-open { position: absolute; inset: 0; border: 0; padding: 0; background: none; cursor: pointer; font: inherit; color: #fff; text-align: left; }
.ws-pos-art { position: absolute; left: 50%; top: 42%; transform: translate(-50%, -50%); font-size: clamp(30px, 4.4vw, 46px); filter: drop-shadow(0 8px 10px rgba(0,0,0,.35)); transition: transform .25s cubic-bezier(.2,.8,.2,1.2); }
.ws-pos-open:hover .ws-pos-art { transform: translate(-50%, -54%) scale(1.06); }
.ws-pos-label { position: absolute; z-index: 1; left: 10px; right: 8px; bottom: 9px; font-size: .78em; font-weight: 700; line-height: 1.15; text-shadow: 0 1px 2px rgba(0,0,0,.4); }
.ws-pos-check { position: absolute; z-index: 2; top: 7px; right: 7px; width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,.8); background: rgba(0,0,0,.18); color: transparent; display: grid; place-items: center; padding: 0; cursor: pointer; }
.ws-pos-check svg { width: 15px; height: 15px; }
.ws-pos-tile[data-on="true"] .ws-pos-check { background: #fff; border-color: #fff; color: #111; }
.ws-pos-tile[data-on="false"] .ws-pos-art { opacity: .78; }
.ws-pos-key { position: absolute; z-index: 1; top: 9px; left: 10px; font-size: .66em; font-weight: 800; color: rgba(255,255,255,.75); }
.ws-pos-pastel { aspect-ratio: 1; border: 0; border-radius: 12px; font: inherit; font-size: .8em; font-weight: 700; color: #1d2320; text-align: left; padding: 10px; display: flex; flex-direction: column; justify-content: flex-end; gap: 4px; cursor: pointer; position: relative; }
.ws-pos-pastel span { font-size: 1.5em; position: absolute; top: 10px; left: 10px; }
.ws-pos-pastel em { font-style: normal; color: rgba(0,0,0,.45); }
.ws-pos-pastel[data-tone="cream"] { background: #f4ead2; }
.ws-pos-pastel[data-tone="green"] { background: #d6ecd2; }
.ws-pos-pastel[data-tone="blue"] { background: #d5e5f7; }
.ws-pos-pastel[data-tone="mint"] { background: #d3f0e6; }
.ws-pos-pastel:hover, .ws-pos-tile:hover { filter: brightness(1.04); }
.ws-pos-tiles #ws-goals { margin-top: 14px; }
.ws-pos-order { display: grid; gap: 10px; position: sticky; top: 0; }
.ws-pos-order-head { display: flex; align-items: center; justify-content: space-between; padding: 2px 2px 0 6px; }
.ws-pos-order-head b { font-size: 1.25em; font-weight: 800; letter-spacing: -.01em; }
.ws-pos-more { position: relative; }
.ws-pos-more > button { width: 38px; height: 38px; border-radius: 50%; border: 1px solid var(--pos-line); background: #fff; display: grid; place-items: center; cursor: pointer; color: var(--pos-ink); }
.ws-pos-more > button svg { width: 20px; height: 20px; fill: currentColor; }
.ws-pos-menu { position: absolute; right: 0; top: 44px; z-index: 3; min-width: 190px; padding: 6px; background: #fff; border-radius: 14px; box-shadow: 0 16px 40px -14px rgba(0,0,0,.35), 0 0 0 1px var(--pos-line); display: grid; }
.ws-pos-menu button { border: 0; background: none; font: inherit; font-size: .88em; font-weight: 600; text-align: left; padding: 10px 12px; border-radius: 9px; cursor: pointer; color: var(--pos-ink); }
.ws-pos-menu button:hover:not(:disabled) { background: var(--pos-card); }
.ws-pos-menu button:disabled { opacity: .4; cursor: default; }
.ws-pos-card { background: var(--pos-card); border-radius: 16px; padding: 4px 14px; }
.ws-pos-line { display: grid; grid-template-columns: 1fr auto auto; gap: 8px; align-items: start; padding: 11px 0; border-bottom: 1px solid var(--pos-line); width: 100%; border-left: 0; border-right: 0; border-top: 0; background: none; font: inherit; color: inherit; text-align: left; }
.ws-pos-line:last-child { border-bottom: 0; }
.ws-pos-line b { display: block; font-size: .88em; font-weight: 700; }
.ws-pos-line b span { font-weight: 600; color: var(--pos-soft); }
.ws-pos-line small { display: block; font-size: .76em; color: var(--pos-soft); margin-top: 2px; line-height: 1.3; }
.ws-pos-price { font-size: .88em; font-weight: 600; font-variant-numeric: tabular-nums; }
.ws-pos-minus, .ws-pos-plus { width: 22px; height: 22px; border-radius: 50%; border: 0; background: #fff; color: var(--pos-soft); font: inherit; font-weight: 700; line-height: 22px; text-align: center; cursor: pointer; padding: 0; }
.ws-pos-suggest { cursor: pointer; }
.ws-pos-suggest:hover b { text-decoration: underline; text-underline-offset: 2px; }
.ws-pos-empty { padding: 12px 0 4px; font-size: .74em; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--pos-soft); }
.ws-pos-totals { padding: 8px 14px; }
.ws-pos-totals div { display: flex; justify-content: space-between; padding: 5px 0; font-size: .88em; font-variant-numeric: tabular-nums; color: var(--pos-soft); }
.ws-pos-totals .ws-pos-total { color: var(--pos-ink); font-weight: 800; font-size: .98em; }
.ws-pos-pay { min-height: 54px; border: 0; border-radius: 999px; background: #111; color: #fff; font: inherit; font-size: 1em; font-weight: 700; cursor: pointer; }
.ws-pos-pay:disabled { background: #d9d9dc; color: #8a8d91; cursor: default; }
.ws-pos-pay:not(:disabled):hover { background: #000; }
.ws-root[data-mode="dark"] .ws-panel[data-pos="true"] { background: #161718; border-color: rgba(255,255,255,.08); }
.ws-root[data-mode="dark"] .ws-pos { --pos-ink: #f2f2f3; --pos-soft: #a1a4a8; --pos-card: #232426; --pos-line: rgba(255,255,255,.08); }
.ws-root[data-mode="dark"] .ws-pos-seg button[aria-checked="true"], .ws-root[data-mode="dark"] .ws-pos-more > button, .ws-root[data-mode="dark"] .ws-pos-menu, .ws-root[data-mode="dark"] .ws-pos-minus, .ws-root[data-mode="dark"] .ws-pos-plus { background: #333538; color: var(--pos-ink); }
.ws-root[data-mode="dark"] .ws-pos-pay { background: #f2f2f3; color: #111; }
.ws-root[data-mode="dark"] .ws-pos-pay:disabled { background: #2b2c2e; color: #6d7074; }
@media (max-width: 860px) { .ws-pos-body { grid-template-columns: 1fr; } .ws-pos-order { position: static; } }
@media (max-width: 520px) { .ws-pos-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } .ws-pos-seg button { padding: 8px 10px; font-size: .76em; } }
.ws-h { margin: 0 0 8px; font-size: .78em; font-weight: 800; text-transform: uppercase; letter-spacing: .1em; color: var(--ws-ink-soft); display: flex; align-items: center; justify-content: space-between; }
.ws-seasons { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.ws-diag-grid { display: grid; grid-template-columns: max-content 1fr; gap: 5px 12px; margin: 0 0 10px; font-size: .84em; }
.ws-diag-grid dt { color: var(--ws-ink-soft); font-weight: 600; }
.ws-diag-grid dd { margin: 0; font-weight: 700; overflow-wrap: anywhere; }
.ws-diag-grid dd[data-tone="good"] { color: var(--ws-good); }
.ws-diag-grid dd[data-tone="warn"] { color: var(--ws-warn); }
.ws-diag-grid dd[data-tone="bad"] { color: var(--ws-bad); }
.ws-diag-tests { display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px; }
.ws-diag-level { height: 10px; border-radius: 5px; background: var(--ws-fill-hi); overflow: hidden; margin-bottom: 10px; }
.ws-diag-level i { display: block; height: 100%; border-radius: 5px; background: var(--ws-accent); transition: width .08s linear; }
.ws-diag-log { font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, monospace; max-height: 300px; overflow: auto; padding: 8px 10px; border-radius: 12px; background: var(--ws-fill); }
.ws-diag-log div { padding: 2px 0; border-bottom: 1px solid var(--ws-line); overflow-wrap: anywhere; }
.ws-diag-log span { color: var(--ws-ink-soft); }
.ws-diag-log div[data-level="good"] { color: var(--ws-good); }
.ws-diag-log div[data-level="warn"] { color: var(--ws-warn); }
.ws-diag-log div[data-level="error"] { color: var(--ws-bad); font-weight: 700; }
.ws-diag-details { margin-top: 10px; font-size: .85em; }
.ws-diag-details summary { cursor: pointer; font-weight: 700; }
.ws-diag-report { margin-top: 6px; min-height: 160px; font: 11px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; resize: vertical; }
/* Day, Night and Match computer share one line. */
.ws-modes { display: flex; flex-wrap: nowrap; gap: 6px; margin-top: 8px; }
.ws-modes .ws-chip { min-height: 36px; padding: 0 10px; font-size: .8em; white-space: nowrap; flex: 0 1 auto; min-width: 0; }
.ws-season { display: grid; justify-items: center; gap: 2px; padding: 10px 0 8px; border-radius: 16px; border: 2px solid transparent; background: var(--ws-fill); cursor: pointer; font: inherit; font-size: .78em; font-weight: 700; color: var(--ws-ink); }
.ws-season span { font-size: 26px; transition: transform .4s cubic-bezier(.3,1.6,.4,1); }
.ws-season:hover span { transform: scale(1.18) rotate(-8deg); }
.ws-season[aria-pressed="true"] { border-color: var(--ws-accent); background: var(--ws-solid); box-shadow: 0 8px 20px -10px var(--ws-accent); }
.ws-list { display: grid; gap: 4px; margin: 0; padding: 0; list-style: none; }
.ws-check { display: grid; grid-template-columns: 30px 40px 1fr auto; align-items: center; gap: 10px; min-height: 58px; padding: 6px 10px; border-radius: 16px; cursor: pointer; user-select: none; }
.ws-check:hover { background: var(--ws-fill); }
.ws-check-box { display: grid; place-items: center; cursor: pointer; align-self: stretch; padding: 0; border: 0; background: none; color: inherit; }
button.ws-check { width: 100%; border: 0; background: none; font: inherit; color: inherit; text-align: left; }
.ws-check-open { grid-column: 2 / -1; display: grid; grid-template-columns: 40px 1fr auto; align-items: center; gap: 10px; padding: 0; border: 0; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; }
.ws-box { width: 30px; height: 30px; border-radius: 10px; border: 2.5px solid var(--ws-line); background: var(--ws-solid); display: grid; place-items: center; transition: all .25s cubic-bezier(.3,1.5,.4,1); }
.ws-box svg { width: 18px; height: 18px; stroke: white; stroke-width: 3.4; fill: none; stroke-dasharray: 24; stroke-dashoffset: 24; transition: stroke-dashoffset .3s ease .05s; }
.ws-check [aria-checked="true"] > .ws-box, .ws-check[aria-checked="true"] > .ws-box { background: var(--ws-accent); border-color: var(--ws-accent); transform: scale(1.06); }
.ws-check [aria-checked="true"] > .ws-box svg, .ws-check[aria-checked="true"] > .ws-box svg { stroke-dashoffset: 0; }
.ws-check-box:focus-visible, button.ws-check:focus-visible { outline: none; }
.ws-check-box:focus-visible > .ws-box, button.ws-check:focus-visible > .ws-box { outline: 3px solid var(--ws-accent-2); outline-offset: 2px; }
.ws-check-icon { width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; font-size: 22px; background: var(--ws-chip); }
.ws-check-text b { display: block; font-size: .98em; line-height: 1.15; }
.ws-check-text small { display: block; color: var(--ws-ink-soft); font-size: .78em; line-height: 1.25; margin-top: 2px; }
.ws-kbd { font: 700 .72em/1 var(--ws-font); padding: 5px 7px; border-radius: 7px; border: 1px solid var(--ws-line); color: var(--ws-ink-soft); background: var(--ws-fill); }
.ws-views { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; margin: 4px 0 10px; padding: 4px; border-radius: 14px; background: var(--ws-fill); width: fit-content; max-width: 100%; }
.ws-views button, .ws-panel .ws-views button { display: inline-flex; flex: none; white-space: nowrap; width: auto; align-items: center; gap: 5px; min-height: 30px; padding: 0 10px; border: 0; border-radius: 10px; background: none; font: inherit; font-size: .78em; font-weight: 700; color: var(--ws-ink-soft); cursor: pointer; }
.ws-views button span { font-size: 1.1em; line-height: 1; }
.ws-views button:hover { color: var(--ws-ink); background: var(--ws-fill-hi); }
.ws-views button[aria-pressed="true"] { color: var(--ws-ink); background: var(--ws-solid); box-shadow: 0 2px 8px -4px var(--ws-shadow); }
.ws-views .ws-views-sort { margin-left: 4px; border: 1px dashed var(--ws-line); }
.ws-views .ws-views-sort[aria-pressed="true"] { border-style: solid; border-color: var(--ws-accent); }
/* Tiles: a card per plugin, its on box in the corner. */
.ws-list[data-view="tiles"] { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 8px; }
/* The tiles in a row (and the icons) are as tall as its tallest, their icons at the same height across it. */
.ws-list[data-view="tiles"] > li, .ws-list[data-view="icons"] > li { display: grid; }
.ws-list[data-view="tiles"] .ws-check-open, .ws-list[data-view="icons"] .ws-check-open { height: 100%; justify-content: flex-start; }
.ws-list[data-view="tiles"] .ws-check, .ws-list[data-view="icons"] .ws-check { position: relative; display: block; padding: 0; background: var(--ws-fill); border: 1px solid var(--ws-line); }
.ws-list[data-view="tiles"] .ws-check-box, .ws-list[data-view="icons"] .ws-check-box { position: absolute; z-index: 1; top: 6px; left: 6px; }
.ws-list[data-view="tiles"] .ws-box, .ws-list[data-view="icons"] .ws-box { width: 24px; height: 24px; border-radius: 8px; }
.ws-list[data-view="tiles"] .ws-box svg, .ws-list[data-view="icons"] .ws-box svg { width: 14px; height: 14px; }
.ws-list[data-view="tiles"] .ws-check-open { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 100%; min-height: 132px; padding: 16px 10px 12px; text-align: center; }
.ws-list[data-view="tiles"] .ws-check-icon { width: 52px; height: 52px; font-size: 28px; border-radius: 16px; }
.ws-list[data-view="tiles"] .ws-check-text small { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.ws-list[data-view="tiles"] .ws-kbd { position: absolute; top: 8px; right: 8px; }
/* Icons: just each plugin's icon and name, many to a row; the ones that are off fade. */
.ws-list[data-view="icons"] { grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 6px; }
.ws-list[data-view="icons"] .ws-check-open { display: flex; flex-direction: column; align-items: center; gap: 5px; width: 100%; padding: 12px 4px 8px; text-align: center; }
.ws-list[data-view="icons"] .ws-check-icon { width: 46px; height: 46px; font-size: 26px; border-radius: 15px; }
.ws-list[data-view="icons"] .ws-check-text b { font-size: .74em; }
.ws-list[data-view="icons"] .ws-check-text small, .ws-list[data-view="icons"] .ws-kbd { display: none; }
.ws-list[data-view="icons"] .ws-check:has([aria-checked="false"]) .ws-check-open { opacity: .55; }
.ws-list[data-view="icons"] .ws-check:hover .ws-check-open { opacity: 1; }
.ws-goal-group { font-size: .8em; font-weight: 700; color: var(--ws-ink-soft); margin: 8px 0 2px 4px; }

/* cards */
.ws-card { position: relative; padding: 16px 18px 18px; animation: ws-in .5s cubic-bezier(.2,.9,.25,1.15) both; flex: none; }
.ws-card[data-focus="true"] { box-shadow: 0 0 0 3px var(--ws-accent), 0 18px 50px -18px var(--ws-shadow); }
@keyframes ws-in { from { opacity: 0; transform: translateY(18px) scale(.96) } to { opacity: 1; transform: none } }
.ws-card-head { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; padding-right: 30px; }
.ws-card-head h3 { margin: 0; font-size: 1.12em; letter-spacing: -.01em; }
.ws-card-head .ws-check-icon { width: 38px; height: 38px; }
.ws-card-head small { display: block; font-size: .72em; color: var(--ws-ink-soft); font-weight: 500; }
/* Icon buttons set their own padding and sizing, so a host page's button styles (Buzz adds padding) can't push the icon off center. */
.ws-x, .ws-more, .ws-move-turn, .ws-mic, .ws-send { padding: 0; box-sizing: border-box; }
.ws-x svg, .ws-more svg, .ws-move-turn svg, .ws-send svg { display: block; flex: none; }
/* Each round icon is pinned to the middle of its button, whatever alignment, margins or padding the host adds. */
.ws-x, .ws-more, .ws-move-turn, .ws-send, .ws-chat-x, .ws-hello-x { position: relative; }
.ws-pill-icon svg, .ws-tab-menu svg { margin: 0; flex: none; }
.ws-x svg, .ws-more svg, .ws-move-turn svg, .ws-send svg, .ws-chat-x svg, .ws-hello-x svg, .ws-mic-x svg { position: absolute; inset: 0; margin: auto; }
.ws-x { margin-left: auto; width: 38px; height: 38px; border-radius: 12px; border: 0; background: transparent; color: var(--ws-ink-soft); font-size: 22px; cursor: pointer; }
.ws-x:hover { background: var(--ws-fill-hi); color: var(--ws-ink); }
.ws-card-x { position: absolute; top: 3px; right: 3px; width: 40px; height: 40px; margin: 0; border-radius: 50%; display: grid; place-items: center; }
.ws-card-x svg { width: 24px; height: 24px; }
.ws-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.ws-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 8px; }
.ws-tile { display: grid; justify-items: center; gap: 4px; padding: 12px 6px 10px; min-height: 92px; border-radius: 16px; border: 2px solid transparent; background: var(--ws-fill); cursor: pointer;
  font: inherit; font-size: .82em; font-weight: 700; color: var(--ws-ink); text-align: center; line-height: 1.15; }
.ws-tile span { font-size: 30px; line-height: 1; transition: transform .3s cubic-bezier(.3,1.6,.4,1); }
.ws-tile:hover span { transform: scale(1.15) translateY(-2px); }
.ws-tile[aria-pressed="true"] { border-color: var(--ws-accent); background: var(--ws-solid); }
.ws-tile em { font-style: normal; font-weight: 600; color: var(--ws-ink-soft); font-size: .9em; }
.ws-views { display: flex; justify-content: flex-end; gap: 4px; margin: -4px 0 10px; }
.ws-views button { width: 44px; height: 40px; display: grid; place-items: center; border-radius: 12px; border: 1px solid var(--ws-line); background: transparent; color: var(--ws-ink-soft); cursor: pointer; }
.ws-views button:hover { background: var(--ws-fill); color: var(--ws-ink); }
.ws-views button[aria-pressed="true"] { background: var(--ws-fill-hi); color: var(--ws-ink); box-shadow: inset 0 0 0 2px var(--ws-accent); }
.ws-prod-rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.ws-prod-row { width: 100%; display: flex; align-items: center; gap: 14px; padding: 8px 14px 8px 8px; border-radius: 16px; border: 2px solid transparent; background: var(--ws-fill); color: var(--ws-ink); font: inherit; text-align: left; cursor: pointer; }
.ws-prod-row[aria-pressed="true"] { border-color: var(--ws-accent); background: var(--ws-solid); }
.ws-prod-pic { flex: none; width: 72px; height: 72px; display: grid; place-items: center; font-size: 44px; line-height: 1; border-radius: 12px; background: var(--ws-glass-strong); transition: transform .3s cubic-bezier(.3,1.6,.4,1); }
.ws-prod-row:hover .ws-prod-pic { transform: scale(1.06); }
.ws-prod-text { display: grid; gap: 2px; min-width: 0; }
.ws-prod-text b { font-size: 1.05em; }
.ws-prod-text small { color: var(--ws-ink-soft); font-weight: 600; }
.ws-prod-text em { font-style: normal; font-size: .85em; font-weight: 700; color: var(--ws-ink-soft); }
.ws-prod-row[aria-pressed="true"] .ws-prod-text em { color: var(--ws-ink); }
.ws-photo { position: absolute; inset: 0; z-index: 30; display: grid; grid-template-rows: 1fr auto auto; justify-items: center; align-items: center; gap: 18px; padding: 70px 24px 36px;
  background: var(--ws-solid); color: var(--ws-ink); animation: ws-photo-in .25s ease-out; }
@keyframes ws-photo-in { from { opacity: 0; } to { opacity: 1; } }
.ws-photo-pic { font-size: min(46vh, 60vw); line-height: 1; animation: ws-photo-pop .35s cubic-bezier(.3,1.4,.4,1); }
@keyframes ws-photo-pop { from { transform: scale(.85); opacity: .3; } to { transform: none; opacity: 1; } }
.ws-photo-text { display: grid; justify-items: center; gap: 6px; text-align: center; }
.ws-photo-text b { font-size: 2em; }
.ws-photo-text span { font-size: 1.2em; font-weight: 600; color: var(--ws-ink-soft); margin-bottom: 6px; }
.ws-photo-nav { display: flex; align-items: center; gap: 22px; }
.ws-photo-arrow, .ws-photo-x { display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--ws-line); background: var(--ws-fill); color: var(--ws-ink); cursor: pointer; }
.ws-photo-arrow { width: 68px; height: 68px; }
.ws-photo-arrow:hover, .ws-photo-x:hover { background: var(--ws-fill-hi); }
.ws-photo-count { min-width: 90px; text-align: center; font-size: 1.25em; font-weight: 800; font-variant-numeric: tabular-nums; }
.ws-photo-x { position: absolute; top: 18px; right: 18px; width: 56px; height: 56px; }
.ws-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 52px; padding: 0 20px; border-radius: 16px; border: 0; cursor: pointer;
  font: inherit; font-weight: 800; font-size: 1em; background: var(--ws-accent); color: var(--ws-accent-ink); box-shadow: 0 10px 24px -12px var(--ws-accent); }
.ws-btn:hover { filter: brightness(1.06); transform: translateY(-1px); }
.ws-btn:active { transform: translateY(1px); }
.ws-btn:disabled { opacity: .45; cursor: default; transform: none; }
.ws-btn[data-variant="soft"] { background: var(--ws-fill-hi); color: var(--ws-ink); box-shadow: none; border: 1px solid var(--ws-line); }
.ws-btn[data-variant="alt"] { background: var(--ws-accent-2); color: white; box-shadow: 0 10px 24px -12px var(--ws-accent-2); }
.ws-btn[data-variant="danger"] { background: #d63c3c; color: white; box-shadow: 0 10px 24px -12px #d63c3c; }
.ws-btn[data-size="sm"] { min-height: 40px; padding: 0 14px; font-size: .86em; border-radius: 12px; }
.ws-btn[data-block="true"] { width: 100%; }
.ws-chip { display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border-radius: 999px; border: 1.5px solid var(--ws-line); background: var(--ws-fill);
  font: inherit; font-size: .86em; font-weight: 700; color: var(--ws-ink); cursor: pointer; }
.ws-chip[aria-pressed="true"] { background: var(--ws-ink); color: var(--ws-on-ink); border-color: var(--ws-ink); }
.ws-muted { color: var(--ws-ink-soft); font-size: .86em; }
.ws-sub { margin: 14px 0 8px; font-size: .8em; font-weight: 800; color: var(--ws-ink-soft); text-transform: uppercase; letter-spacing: .08em; }
.ws-input { width: 100%; min-height: 52px; padding: 12px 16px; border-radius: 16px; border: 2px solid var(--ws-line); background: var(--ws-fill-hi); font: inherit; color: var(--ws-ink); outline: 0; }
.ws-input:focus { border-color: var(--ws-accent); }
.ws-items { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.ws-item { display: grid; grid-template-columns: auto 1fr auto; gap: 10px; align-items: center; padding: 10px 12px; border-radius: 14px; background: var(--ws-fill); font-size: .92em; }
.ws-item small { display: block; color: var(--ws-ink-soft); font-size: .8em; }
.ws-badge { display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 999px; font-size: .74em; font-weight: 800; background: var(--ws-chip); color: var(--ws-ink); white-space: nowrap; }
.ws-badge[data-tone="good"] { background: rgba(47,191,113,.18); color: var(--ws-good); }
.ws-badge[data-tone="warn"] { background: rgba(240,160,30,.2); color: var(--ws-warn); }
.ws-badge[data-tone="bad"] { background: rgba(214,60,60,.16); color: var(--ws-bad); }
.ws-steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; margin-top: 8px; }
.ws-steps i { height: 6px; border-radius: 3px; background: var(--ws-line); }
.ws-steps i[data-on="true"] { background: var(--ws-accent); }
.ws-steps i[data-now="true"] { background: linear-gradient(90deg, var(--ws-accent), rgba(255,255,255,.7), var(--ws-accent)); background-size: 200% 100%; animation: ws-shimmer 1.1s linear infinite; }
@keyframes ws-shimmer { to { background-position: -200% 0 } }
.ws-empty { padding: 16px; text-align: center; color: var(--ws-ink-soft); font-size: .9em; border: 2px dashed var(--ws-line); border-radius: 16px; }
.ws-split { display: grid; grid-template-columns: 110px 1fr; gap: 16px; align-items: center; }
.ws-big { font-size: 3em; font-weight: 800; letter-spacing: -.04em; line-height: 1; font-variant-numeric: tabular-nums; }
.ws-switch { position: relative; width: 52px; height: 30px; border-radius: 999px; border: 0; background: var(--ws-line); cursor: pointer; flex: none; }
.ws-switch::after { content: ""; position: absolute; top: 3px; left: 3px; width: 24px; height: 24px; border-radius: 50%; background: white; box-shadow: 0 2px 6px rgba(0,0,0,.2); transition: transform .25s cubic-bezier(.3,1.5,.4,1); }
.ws-switch[aria-checked="true"] { background: var(--ws-accent-2); }
.ws-switch[aria-checked="true"]::after { transform: translateX(22px); }
.ws-thread { display: grid; gap: 8px; max-height: 260px; overflow-y: auto; padding: 4px; }
.ws-msg { max-width: 85%; padding: 10px 14px; border-radius: 18px; font-size: .92em; line-height: 1.35; background: var(--ws-solid); justify-self: start; border-bottom-left-radius: 6px; }
.ws-msg[data-me="true"] { justify-self: end; background: var(--ws-accent); color: var(--ws-accent-ink); border-bottom-left-radius: 18px; border-bottom-right-radius: 6px; }
.ws-msg[data-kind="help"] { background: #d63c3c; color: white; }
.ws-msg[data-kind="approval"] { background: var(--ws-fill-hi); border: 2px dashed var(--ws-accent); }
.ws-msg img { display: block; width: 100%; border-radius: 12px; margin-bottom: 6px; }
.ws-msg small { display: block; opacity: .7; font-size: .76em; margin-top: 3px; }
.ws-care-actions { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ws-care-actions .ws-btn { flex-direction: column; min-height: 84px; font-size: .86em; gap: 2px; }
.ws-care-actions .ws-btn span { font-size: 28px; }
.ws-avatar { width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; font-size: 1.2em; color: white; background: linear-gradient(135deg, var(--ws-accent-2), var(--ws-accent)); flex: none; }
.ws-cupviz svg { width: 110px; height: 170px; display: block; }
.ws-gallery { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
.ws-gallery figure { margin: 0; position: relative; border-radius: 14px; overflow: hidden; background: var(--ws-fill); }
.ws-gallery img { display: block; width: 100%; aspect-ratio: 16/10; object-fit: cover; }
.ws-gallery figcaption { padding: 6px 8px; font-size: .78em; display: flex; justify-content: space-between; align-items: center; gap: 6px; }
.ws-keys { display: grid; grid-template-columns: repeat(auto-fill, minmax(118px, 1fr)); gap: 8px; }
.ws-key { display: grid; justify-items: center; align-content: start; gap: 6px; text-align: center; padding: 10px; border-radius: 14px; background: var(--ws-fill); font-size: .8em; }
.ws-key kbd { min-width: 40px; height: 40px; display: grid; place-items: center; border-radius: 10px; background: var(--ws-solid); border: 1px solid var(--ws-line); box-shadow: 0 3px 0 var(--ws-line); font: 800 1.1em var(--ws-font); }
.ws-key b { font-size: 1.05em; }
.ws-key[data-hot="true"] kbd { animation: ws-press .4s ease; }
@keyframes ws-press { 40% { transform: translateY(3px); box-shadow: none; background: var(--ws-accent); color: white } }
.ws-ring { width: 54px; height: 54px; flex: none; }
.ws-task { display: flex; gap: 10px; align-items: center; padding: 8px 4px; font-size: .92em; }
.ws-task i { width: 26px; height: 26px; flex: none; border-radius: 50%; border: 2.5px solid var(--ws-line); display: grid; place-items: center; font-style: normal; font-size: 14px; color: white; transition: all .3s cubic-bezier(.3,1.5,.4,1); }
.ws-task[data-done="true"] i { background: var(--ws-accent-2); border-color: var(--ws-accent-2); transform: scale(1.08); }
.ws-task[data-done="true"] span { color: var(--ws-ink-soft); text-decoration: line-through; text-decoration-thickness: 2px; }
.ws-project { padding: 12px; border-radius: 16px; background: var(--ws-fill); margin-bottom: 10px; }
.ws-project-head { display: flex; align-items: center; gap: 12px; }
.ws-project-head b { font-size: 1.02em; }
.ws-chart { width: 100%; height: auto; display: block; overflow: visible; }
.ws-chart text { font: 600 11px var(--ws-font); fill: var(--ws-ink-soft); }
.ws-chart .ws-mark { fill: var(--ws-accent); transition: opacity .2s; }
.ws-chart .ws-mark:hover { opacity: .75; }
.ws-chart .ws-line { fill: none; stroke: var(--ws-accent-2); stroke-width: 2; }
.ws-chart .ws-pt { fill: var(--ws-accent-2); stroke: var(--ws-solid); stroke-width: 2; }
.ws-chart .ws-grid-line { stroke: var(--ws-line); stroke-width: 1; }
.ws-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
.ws-stat { padding: 10px 12px; border-radius: 14px; background: var(--ws-fill); }
.ws-stat b { display: block; font-size: 1.6em; letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
.ws-stat small { color: var(--ws-ink-soft); font-size: .78em; }
.ws-drink { display: grid; grid-template-columns: 90px 1fr; gap: 14px; align-items: center; margin: 12px 0; padding: 12px; border-radius: 18px; background: var(--ws-fill); }
.ws-drink svg { width: 90px; height: 140px; }
.ws-opts { display: grid; gap: 8px; }
.ws-sweet { display: flex; gap: 6px; }
.ws-sweet button { width: 40px; height: 40px; border-radius: 12px; border: 1.5px solid var(--ws-line); background: var(--ws-fill-hi); cursor: pointer; font-size: 16px; }
.ws-sweet button[aria-pressed="true"] { background: var(--ws-accent); border-color: var(--ws-accent); }
.ws-tool { display: grid; grid-template-columns: 34px 1fr auto; gap: 10px; align-items: center; padding: 8px 10px; border-radius: 14px; background: var(--ws-fill); font-size: .88em; }
.ws-tool code { font: 600 .78em ui-monospace, Menlo, monospace; color: var(--ws-ink-soft); }
.ws-log { display: grid; gap: 6px; font-size: .82em; max-height: 220px; overflow-y: auto; }
.ws-log div { padding: 8px 10px; border-radius: 12px; background: var(--ws-fill); border-left: 4px solid var(--ws-accent-2); }
.ws-log div[data-ok="false"] { border-left-color: #d63c3c; }
.ws-market { display: grid; gap: 8px; }
.ws-listing { display: grid; grid-template-columns: 44px 1fr auto; gap: 10px; align-items: center; padding: 10px; border-radius: 14px; background: var(--ws-fill); }
.ws-listing-art { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; color: white; font-weight: 800; font-size: 1.2em; }
.ws-listing b { display: block; font-size: .95em; }
.ws-listing small { display: block; color: var(--ws-ink-soft); font-size: .78em; line-height: 1.3; }

/* interaction ribbon and toasts */
.ws-ribbon { position: absolute; z-index: 6; top: 92px; left: 50%; transform: translateX(-50%); display: grid; gap: 6px; justify-items: center; pointer-events: none; }
.ws-link { display: flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 999px; font-size: .86em; font-weight: 700; animation: ws-link 6.4s ease forwards; }
.ws-link .ws-flow { position: relative; width: 46px; height: 4px; border-radius: 2px; background: var(--ws-line); overflow: hidden; }
.ws-link .ws-flow::after { content: ""; position: absolute; inset: 0; width: 40%; border-radius: 2px; background: var(--ws-accent); animation: ws-flow 1s ease-in-out infinite; }
@keyframes ws-flow { from { transform: translateX(-100%) } to { transform: translateX(260%) } }
@keyframes ws-link { 0% { opacity: 0; transform: translateY(-10px) scale(.9) } 8%, 85% { opacity: 1; transform: none } 100% { opacity: 0; transform: translateY(-6px) } }
.ws-toasts { position: absolute; z-index: 7; left: 50%; bottom: calc(var(--ws-dock-h) + 30px); transform: translateX(-50%); display: grid; gap: 8px; justify-items: center; pointer-events: none; width: min(560px, 90%); }
.ws-toast { display: flex; align-items: center; gap: 12px; padding: 12px 18px; font-weight: 700; font-size: .98em; animation: ws-toast 5.2s ease forwards; background: var(--ws-glass-strong); }
.ws-toast span { font-size: 26px; }
.ws-toast[data-tone="good"] { box-shadow: 0 0 0 2px rgba(47,191,113,.5), 0 18px 50px -18px var(--ws-shadow); }
.ws-toast[data-tone="warn"] { box-shadow: 0 0 0 3px rgba(214,60,60,.6), 0 18px 50px -18px var(--ws-shadow); }
@keyframes ws-toast { 0% { opacity: 0; transform: translateY(20px) scale(.95) } 6%, 90% { opacity: 1; transform: none } 100% { opacity: 0; transform: translateY(10px) } }

/* dock */
.ws-dock { position: absolute; z-index: 8; left: 16px; right: 16px; bottom: 16px; display: grid; grid-template-columns: 1fr clamp(280px, 100% - 568px, 440px); gap: 14px; align-items: end; pointer-events: none; }
.ws-dock > * { pointer-events: auto; }
.ws-mic { position: absolute; z-index: 8; left: 50%; top: 50%; margin: -156px 0 0 -156px; width: 312px; height: 312px; border-radius: 50%; border: 0; cursor: pointer; display: grid; place-items: center; font-size: 120px; color: white;
  background: radial-gradient(circle at 35% 30%, color-mix(in srgb, color-mix(in srgb, var(--ws-accent) 70%, white) 55%, transparent), color-mix(in srgb, var(--ws-accent) 55%, transparent) 60%, color-mix(in srgb, color-mix(in srgb, var(--ws-accent) 70%, black) 55%, transparent));
  -webkit-backdrop-filter: blur(3px); backdrop-filter: blur(3px);
  box-shadow: 0 18px 40px -14px color-mix(in srgb, var(--ws-accent) 60%, transparent), 0 0 0 15px color-mix(in srgb, var(--ws-fill-hi) 45%, transparent); }
.ws-mic::before, .ws-mic::after { content: ""; position: absolute; inset: -6px; border-radius: 50%; border: 3px solid var(--ws-accent); opacity: 0; }
.ws-mic[data-on="true"]::before { animation: ws-ripple 1.6s ease-out infinite; }
.ws-mic[data-on="true"]::after { animation: ws-ripple 1.6s ease-out .8s infinite; }
@keyframes ws-ripple { from { transform: scale(1); opacity: .8 } to { transform: scale(1.7); opacity: 0 } }
.ws-mic svg { width: 126px; height: 126px; }
.ws-mic-face { position: relative; display: grid; place-items: center; width: 100%; height: 100%; font-size: 174px; line-height: 1; animation: ws-in .45s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-mic-face img { width: 252px; height: 252px; border-radius: 50%; object-fit: cover; }
.ws-mic .ws-mic-face .ws-mic-badge { position: absolute; right: 0; bottom: 0; width: 90px; height: 90px; padding: 16px; border-radius: 50%; background: var(--ws-accent); box-shadow: 0 0 0 3px var(--ws-fill-hi); }
.ws-mic-face { padding-bottom: 40px; }
.ws-mic-time { position: absolute; left: 0; right: 0; bottom: 30px; display: grid; justify-items: center; gap: 1px; font-size: 20px; font-weight: 800; line-height: 1.1; color: #1d1d24; font-variant-numeric: tabular-nums; pointer-events: none; }
.ws-mic-time span { font-size: 12px; font-weight: 700; opacity: .8; }
.ws-root[data-mode="dark"] .ws-mic-time { color: #fff; text-shadow: 0 1px 4px rgba(0,0,0,.45); }
.ws-mic .ws-mic-level { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 50%; pointer-events: none; }
.ws-mic .ws-mic-arc { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
.ws-mic-arc text { font-size: 7.6px; font-weight: 800; letter-spacing: .04em; fill: var(--ws-ink); paint-order: stroke; stroke: var(--ws-halo); stroke-width: .9px; stroke-linejoin: round; }
.ws-mic small { display: none; position: absolute; bottom: -48px; font-size: 24px; font-weight: 800; color: var(--ws-ink); white-space: nowrap; letter-spacing: .02em; text-shadow: 0 1px 2px var(--ws-halo); }
.ws-talk { min-width: 0; padding: 10px; display: grid; gap: 10px; }
/* Wide: down to just above the greeting in the corner (--ws-corner), with faces sized to fit (--ws-face); both from app.tsx. */
.ws-agents { position: absolute; z-index: 4; top: 92px; left: 16px; width: 104px; max-height: calc(100% - 92px - var(--ws-corner, 16px)); display: flex; flex-direction: column; align-items: center; gap: 10px;
  padding: 6px 0 12px; border-radius: 50px; overflow-y: auto; scrollbar-width: none; }
/* Its minimize button, last in the column; minimized, the column is one circle (whoever you're talking to) that opens it again. */
.ws-agents-toggle { flex: none; display: grid; place-items: center; width: 36px; height: 36px; margin: 2px 0 0; padding: 0; border: 1px solid var(--ws-line); border-radius: 50%; background: var(--ws-fill); color: var(--ws-ink); cursor: pointer; }
.ws-agents-toggle:hover, .ws-agents-toggle:focus-visible { background: var(--ws-fill-hi); }
.ws-agents[data-min="true"] { gap: 0; padding-bottom: 4px; }
.ws-agents[data-min="true"] .ws-agents-open { gap: 2px; }
.ws-agents-chev { color: var(--ws-ink); opacity: .7; }
.ws-agents-open:hover .ws-agents-chev { opacity: 1; }
.ws-agent { position: relative; display: grid; justify-items: center; gap: 5px; width: 96px; padding: 0; border: 0; background: none; cursor: pointer; font: inherit; font-weight: 700; font-size: .78em; color: var(--ws-ink); flex: none; }
.ws-agent-name { max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-bottom: 5px; }
.ws-agents .ws-agent-face { width: var(--ws-face, 88px); height: var(--ws-face, 88px); font-size: calc(var(--ws-face, 88px) * .7); box-shadow: 0 0 0 3px var(--ws-fill-hi); transition: box-shadow .25s, transform .25s cubic-bezier(.3,1.5,.4,1); }
.ws-me { cursor: default; }
.ws-me .ws-agent-face { --a: var(--ws-accent-2); }
.ws-agent:hover .ws-agent-face { transform: scale(1.06); }
.ws-agent[aria-pressed="true"] .ws-agent-face { box-shadow: 0 0 0 3px var(--ws-solid), 0 0 0 6px var(--a, var(--ws-accent)); }
.ws-agent[aria-pressed="true"] .ws-agent-name { margin-top: 2px; color: var(--ws-ink); text-decoration: underline 3px var(--a, var(--ws-accent)); text-underline-offset: 4px; }
.ws-agents .ws-think { position: absolute; top: 2px; right: 2px; margin: 0; padding: 3px 5px; border-radius: 999px; background: var(--ws-solid); }
.ws-talk-head { display: flex; align-items: center; gap: 8px; font-size: .9em; color: var(--ws-ink-soft); }
.ws-talk-head b { color: var(--ws-ink); }
.ws-more-wrap { position: relative; margin-left: auto; flex: none; }
.ws-more { width: 38px; height: 38px; border-radius: 50%; border: 0; background: var(--ws-fill-hi); color: var(--ws-ink); display: grid; place-items: center; cursor: pointer; }
.ws-more:hover, .ws-more[aria-expanded="true"] { background: var(--ws-solid); }
.ws-root[data-mode="dark"] .ws-more { background: rgba(0,0,0,.45); }
.ws-root[data-mode="dark"] .ws-more:hover, .ws-root[data-mode="dark"] .ws-more[aria-expanded="true"] { background: #000; }
.ws-more-menu { position: absolute; z-index: 12; right: 0; bottom: calc(100% + 8px); min-width: 200px; padding: 6px; background: var(--ws-solid); display: grid; gap: 2px; animation: ws-in .25s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-more-menu button { display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 12px; border: 0; border-radius: 12px; background: none; font: inherit; font-size: .95em; font-weight: 700; color: var(--ws-ink); text-align: left; cursor: pointer; }
.ws-more-menu button:hover { background: var(--ws-fill-hi); }
.ws-more-on { margin-left: auto; font-size: .75em; font-weight: 800; padding: 2px 8px; border-radius: 999px; background: var(--ws-accent); color: var(--ws-accent-ink); }
.ws-talk-to { font-size: 1.25em; }
/* The Talk to box's close X, at the right of its head; closed, a small button in its place, at the dock's right, brings it back. */
.ws-talk-x { position: relative; flex: none; margin-left: auto; width: 36px; height: 36px; padding: 0; display: grid; place-items: center; border: 0; border-radius: 50%; background: var(--ws-fill-hi); color: var(--ws-ink); cursor: pointer; transition: background .15s, transform .15s; }
.ws-talk-x:hover, .ws-talk-x:focus-visible { background: var(--ws-solid); transform: scale(1.06); }
.ws-talk-show { grid-column: 2; justify-self: end; align-self: end; display: inline-flex; align-items: center; gap: 8px; height: 44px; padding: 0 18px 0 14px; border-radius: 999px; border: 1px solid var(--ws-line); color: var(--ws-ink); cursor: pointer; font: inherit; font-size: .9em; font-weight: 700; }
.ws-talk-show:hover { background: var(--ws-glass-strong); }
.ws-talk-to small { font-size: .9em; font-weight: 600; color: var(--ws-ink-soft); }
.ws-agent-face { position: relative; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font-size: 20px; background: var(--a, var(--ws-accent)); color: white; overflow: hidden; }
.ws-agent-face img { width: 100%; height: 100%; object-fit: cover; }
.ws-agent[data-speaking="true"] .ws-agent-face { animation: ws-speak .5s ease-in-out infinite alternate; box-shadow: 0 0 0 3px var(--ws-solid), 0 0 0 8px color-mix(in srgb, var(--a) 45%, transparent); }
@keyframes ws-speak { to { transform: scale(1.1) } }
.ws-agent small { display: block; font-size: .72em; font-weight: 600; color: var(--ws-ink-soft); }
.ws-think { display: inline-flex; gap: 3px; margin-left: 2px; }
.ws-think i { width: 6px; height: 6px; border-radius: 50%; background: var(--a, var(--ws-accent)); animation: ws-bounce 1s ease-in-out infinite; }
.ws-think i:nth-child(2) { animation-delay: .15s } .ws-think i:nth-child(3) { animation-delay: .3s }
@keyframes ws-bounce { 0%, 80%, 100% { transform: translateY(0); opacity: .4 } 40% { transform: translateY(-5px); opacity: 1 } }
.ws-compose { display: flex; gap: 8px; align-items: center; }
.ws-compose .ws-input { flex: 1; min-height: 58px; font-size: 1.05em; border-radius: 18px; }
.ws-send { width: 58px; height: 58px; border-radius: 18px; border: 0; background: var(--ws-ink); color: var(--ws-on-ink); cursor: pointer; display: grid; place-items: center; flex: none; }
.ws-send svg { width: 24px; height: 24px; }
.ws-suggest { grid-column: 1; margin-left: var(--ws-lower-shift, 0px); margin-bottom: var(--ws-suggest-mb, 40px); display: flex; flex-wrap: wrap; align-content: flex-end; gap: 8px; min-width: 0; }
.ws-talk { grid-column: 2; }
.ws-suggest button { flex: none; min-height: 38px; padding: 0 14px; border-radius: 999px; border: 1px dashed var(--ws-line); background: var(--ws-fill-hi); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); box-shadow: 0 6px 18px -12px var(--ws-shadow); font: inherit; font-size: .82em; font-weight: 600; color: var(--ws-ink); cursor: pointer; }
.ws-suggest button:hover { background: var(--ws-solid); border-style: solid; }
.ws-suggest .ws-suggest-help { width: 38px; height: 38px; padding: 0; display: grid; place-items: center; border-radius: 50%; border-style: solid; font-size: 1.05em; font-weight: 800; }
.ws-suggest .ws-suggest-help[aria-pressed="false"] { background: var(--ws-glass-strong); }
/* The left-pointing arrow before the ideas tucks them back into itself; it then shows a ? that slides them out again.
   The items box clips at its left edge, beside the button, and the track inside it slides. */
.ws-suggest { flex-wrap: nowrap; align-items: flex-end; }
.ws-suggest .ws-suggest-help { position: relative; z-index: 1; align-self: flex-end; }
.ws-suggest .ws-suggest-help svg { position: absolute; inset: 0; margin: auto; }
.ws-root[data-mode="light"] .ws-suggest .ws-suggest-help svg { color: #8a8a90; }
/* Wide, the info button is in the corner beside the greeting (.ws-info); narrow, it is here, before the ideas. */
.ws-suggest .ws-suggest-help { display: none; }
.ws-suggest-items { flex: 1 1 auto; min-width: 0; clip-path: inset(-40px -40px -40px 0); }
.ws-suggest-track { display: flex; flex-wrap: wrap; align-content: flex-end; gap: 8px; transform-origin: left center; transition: transform .45s cubic-bezier(.5,0,.2,1), opacity .3s ease, visibility 0s 0s; }
.ws-suggest-items[data-hidden="true"] .ws-suggest-track { transform: translateX(calc(-100% - 8px)) scale(.6); opacity: 0; visibility: hidden; pointer-events: none; transition: transform .45s cubic-bezier(.5,0,.2,1), opacity .3s ease .15s, visibility 0s .45s; }
@media (prefers-reduced-motion: reduce) { .ws-suggest-track, .ws-suggest-items[data-hidden="true"] .ws-suggest-track { transition: none; } }
.ws-hello[data-open="true"] { padding-right: 10px; }
.ws-suggest .ws-suggest-season { display: inline-flex; align-items: center; gap: 6px; border-style: solid; font-weight: 700; }
.ws-suggest-season span { font-size: 1.25em; line-height: 1; }
/* WorldSeasons Spring: Explore 5 worlds (or Back to the garden) always shows, first of the ideas. */
.ws-suggest .ws-suggest-world { display: inline-flex; }
/* The episode in place of the garden (episodes.tsx). Its fly-through controls take the conversation's place while they show. */
.ws-episode { position: absolute; inset: 0; z-index: 0; display: block; width: 100%; height: 100%; border: 0; background: #000; }
.ws-root[data-fly="shown"] :is(.ws-chat, .ws-chat-head) { visibility: hidden; }
.ws-root[data-episode-panel="open"] :is(.ws-mic, .ws-mic-x) { visibility: hidden; }
/* The garden's Episodes button (in the tabs row, where an episode's own icons go) and its menu of the six. */
.ws-tab.ws-episodes-btn[aria-expanded="true"] { box-shadow: 0 0 0 1.5px var(--ws-accent); }
.ws-episodes { position: absolute; z-index: 12; width: min(380px, calc(100% - 32px)); max-height: calc(100% - 120px); overflow-y: auto; box-sizing: border-box; padding: 12px 10px 10px; border-radius: 18px; background: var(--ws-solid); color: var(--ws-ink); box-shadow: 0 18px 40px -16px var(--ws-shadow); }
/* Its tabs, as each episode's panel has them (project/goals/world/panels.css): Episodes, Interaction and Goals, drawn by
   world-goals.css (with spring) in the menu's colors, their line running under the X. */
.ws-episodes { --ink: var(--ws-ink); --ink-2: var(--ws-ink-soft); --grid: var(--ws-line); --border: var(--ws-line); --accent: var(--ws-accent); --tab-hover: var(--ws-ink); display: flex; flex-direction: column; padding: 4px 0 0; overflow: hidden; }
.ws-episodes[data-tab="goals"] { width: min(660px, calc(100% - 32px)); }
.ws-episodes-head { position: relative; flex: none; padding: 0 16px; }
.ws-episodes .ws-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.ws-episodes .goals-tabs { margin: 0; padding-right: 30px; }
.ws-episodes .goals-tabs button { padding: 10px 12px; font-size: .85em; }
.ws-episodes-x { position: absolute; top: 7px; right: 10px; display: grid; place-items: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 50%; background: none; color: inherit; opacity: .7; cursor: pointer; }
.ws-episodes-x:hover { opacity: 1; background: var(--ws-fill-hi); }
.ws-episodes-side { flex: 1 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 10px 10px 10px; }
.ws-episodes-hint { margin: 0 10px 10px; font-size: .8em; opacity: .75; }
.ws-episodes[data-tab="goals"] .ws-episodes-side { padding: 12px 16px 14px; }
.ws-episodes .goals-world { font-size: 13px; }
/* Interaction: each of the garden's tools, with its controls */
.ws-command { margin: 0 6px 8px; padding: 8px 10px 10px; border: 1px solid var(--ws-line); border-radius: 12px; font-size: .8em; }
.ws-command h3 { margin: 0 0 6px; font-size: 1em; }
.ws-command code { margin-left: 4px; font-size: .78em; font-weight: 400; opacity: .6; }
.ws-command-run { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
.ws-command-run button { min-height: 28px; padding: 0 12px; border: 1px solid var(--ws-line); border-radius: 999px; background: var(--ws-fill); color: var(--ws-ink); font: inherit; cursor: pointer; }
.ws-command-run button:hover { background: var(--ws-fill-hi); border-color: var(--ws-accent); }
.ws-command-run label { display: inline-flex; align-items: center; gap: 4px; }
.ws-command-run :is(input:not([type=range]), select) { min-width: 0; max-width: 150px; padding: 3px 6px; border: 1px solid var(--ws-line); border-radius: 8px; background: var(--ws-fill); color: var(--ws-ink); font: inherit; }
.ws-command-out { margin: 6px 0 0; color: var(--ws-good); }
.ws-command-out.bad { color: var(--ws-bad); }
.ws-command details { margin-top: 6px; opacity: .8; }
.ws-command details p { margin: 4px 0 0; }
.ws-episodes ol { list-style: none; margin: 0; padding: 0; display: grid; gap: 2px; }
.ws-episodes li { display: flex; align-items: center; gap: 4px; }
.ws-episodes li > .wsc-logo-btn { margin-right: 8px; }
.ws-episode-pick { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 6px 10px; border: 0; border-radius: 12px; background: none; font: inherit; color: inherit; text-align: left; cursor: pointer; }
.ws-episode-pick:hover, .ws-episode-pick:focus-visible { background: var(--ws-fill-hi); }
.ws-episode-num { width: 1em; flex: none; font-size: .85em; font-weight: 700; opacity: .55; }
.ws-episode-icon { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 11px; }
.ws-episode-icon svg { width: 26px; height: 26px; }
.ws-episode-pick b { display: block; font-size: .95em; }
.ws-episode-pick small { display: block; font-size: .78em; opacity: .7; }
.ws-episodes-tour { width: 100%; justify-content: center; margin-top: 8px; }
.ws-episode-num svg { display: block; }
.ws-episode-icon.ws-episode-home { background: var(--ws-accent); font-size: 22px; line-height: 1; }
.ws-episode-here { margin-left: auto; flex: none; padding: 2px 9px; border-radius: 999px; background: var(--ws-accent); color: #fff; font-size: .7em; font-style: normal; font-weight: 700; }
/* Only the idea buttons take the pointer, not the gaps between them, over the world or an episode. */
.ws-suggest-track { pointer-events: none; }
.ws-suggest-track > * { pointer-events: auto; }
.ws-hello-x { align-self: center; width: 30px; height: 30px; margin-left: 2px; display: grid; place-items: center; padding: 0; border-radius: 50%; border: 1px solid var(--ws-line); background: var(--ws-fill); color: var(--ws-ink); cursor: pointer; }
.ws-hello-x:hover { background: var(--ws-solid); }
.ws-chat { position: absolute; z-index: 7; top: 144px; right: 16px; bottom: var(--ws-chat-b, calc(var(--ws-dock-h) + 30px)); width: min(440px, calc(100% - 600px)); min-width: 280px; display: flex; flex-direction: column; justify-content: flex-end; gap: 8px; overflow: hidden; pointer-events: none; }
.ws-chat > * { flex: none; }
.ws-chat-head { position: absolute; z-index: 8; top: 92px; right: 16px; width: min(440px, calc(100% - 600px)); min-width: 280px; height: 40px; display: flex; align-items: center; justify-content: flex-end; gap: 8px; pointer-events: none; }
.ws-chat-head > * { pointer-events: auto; }
/* While its ⋯ menu is open, the row sits above the Talk to panel and the left panel, so the menu is never covered. */
.ws-chat-head[data-menu-open="true"] { z-index: 12; }
.ws-chat-head .ws-more-wrap { margin-left: 0; }
.ws-chat-brand { margin-left: auto; margin-right: 4px; font-size: 1.5em; line-height: 1; color: #fff; text-shadow: 0 1px 10px rgba(0,0,0,.55); pointer-events: none; white-space: nowrap; }
/* In light mode a deeper shadow keeps the white name readable over the bright garden. */
.ws-root[data-mode="light"] .ws-chat-brand { text-shadow: 0 1px 2px rgba(10,25,60,.7), 0 2px 12px rgba(10,25,60,.65); }
/* The CareCraft name shows only while the ⋯ menu beside it is open (it keeps its place, so the buttons don't move). */
.ws-chat-head:not([data-menu-open="true"]) .ws-chat-brand { visibility: hidden; }
.ws-chat-brand b { font-weight: 800; }
.ws-chat-brand i { font-weight: 500; font-style: italic; }
.ws-root[data-mode] .ws-chat-head .ws-more { width: 40px; height: 40px; border: 1px solid var(--ws-line); background: var(--ws-glass); -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: 0 8px 24px -14px var(--ws-shadow); }
.ws-root[data-mode] .ws-chat-head .ws-more:hover, .ws-root[data-mode] .ws-chat-head .ws-more[aria-expanded="true"] { background: var(--ws-glass-strong); }
.ws-chat-head .ws-more-menu { right: 0; left: auto; top: calc(100% + 8px); bottom: auto; }
.ws-chat-head[data-menu="up"] .ws-more-menu { top: auto; bottom: calc(100% + 8px); }
.ws-chat-head[data-hidden="true"] { visibility: hidden; }
.ws-chat-x, .ws-chat-show { display: inline-flex; align-items: center; justify-content: center; gap: 8px; height: 40px; border-radius: 999px; border: 1px solid var(--ws-line); background: var(--ws-glass); color: var(--ws-ink); cursor: pointer; font: inherit; font-size: .86em; font-weight: 700; -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px); box-shadow: 0 8px 24px -14px var(--ws-shadow); }
.ws-chat-x { width: 40px; padding: 0; }
.ws-chat-show { padding: 0 16px 0 12px; }
.ws-chat-x:hover, .ws-chat-show:hover { background: var(--ws-glass-strong); }
.ws-chat[data-hidden="true"] { visibility: hidden; }
.ws-chat > [data-cut="true"] { visibility: hidden; }
.ws-chat[data-open="true"] { justify-content: flex-start; pointer-events: auto; overflow-y: auto; padding: 12px; scrollbar-width: thin; }
.ws-chat[data-open="true"] > :first-child { margin-top: auto; }
.ws-bubble { display: flex; gap: 10px; align-items: flex-end; animation: ws-in .45s cubic-bezier(.2,.9,.25,1.15) both; }
.ws-bubble .ws-agent-face { width: 36px; height: 36px; font-size: 18px; flex: none; }
.ws-bubble p { display: flex; gap: 10px; align-items: flex-start; margin: 0; padding: 10px 16px 10px 10px; border-radius: 20px; background: var(--ws-glass-strong); box-shadow: 0 10px 30px -16px var(--ws-shadow); font-size: 1em; line-height: 1.38; }
.ws-bubble p b { display: block; font-size: .74em; color: var(--a); letter-spacing: .02em; margin-bottom: 1px; }
.ws-bubble[data-me="true"] { flex-direction: row-reverse; }
/* Every message spans the conversation's full width, so the panels line up on both the left and the right. */
.ws-bubble p { flex: 1 1 auto; min-width: 0; }
.ws-bubble[data-me="true"] p { padding: 12px 16px; background: #dedee4; color: #1d1d24; border-radius: 20px 20px 6px 20px; }
/* Your own messages at night: a darker shade of the season's message color, not black. */
.ws-root[data-mode="dark"] .ws-bubble[data-me="true"] p { background: color-mix(in srgb, var(--ws-glass-strong) 62%, #000); color: #fff; box-shadow: 0 10px 30px -16px var(--ws-shadow); }
.ws-bubble[data-old="true"] { opacity: .55; }
.ws-interim { font-style: italic; color: var(--ws-ink-soft); }
.ws-input[data-dictating="true"] { border-color: var(--ws-accent); box-shadow: 0 0 0 5px color-mix(in srgb, var(--ws-accent) 30%, transparent); }
.ws-dictate { position: absolute; z-index: 9; left: 50%; top: calc(50% + 190px); transform: translateX(-50%); width: min(520px, 90%); padding: 16px 22px; border-radius: 22px; display: grid; gap: 6px; text-align: center; color: var(--ws-ink); }
.ws-dictate b { font-size: 1.5em; color: var(--ws-accent); }
.ws-dictate .ws-card-x { top: 8px; right: 8px; }
.ws-dictate span { font-size: 1.15em; line-height: 1.45; }
.ws-dictate small { color: var(--ws-ink-soft); }
.ws-dictate kbd { display: inline-block; padding: 1px 8px; margin: 0 2px; border-radius: 8px; border: 2px solid var(--ws-line); border-bottom-width: 4px; background: var(--ws-fill-hi); font: inherit; font-weight: 800; }

@media (max-height: 860px) {
  .ws-mic { width: 250px; height: 250px; margin: -125px 0 0 -125px; }
  .ws-mic svg { width: 100px; height: 100px; }
  .ws-mic-face { font-size: 130px; padding-bottom: 34px; }
  .ws-mic-face img { width: 190px; height: 190px; }
  .ws-mic .ws-mic-face .ws-mic-badge { width: 70px; height: 70px; padding: 12px; }
  .ws-mic-time { bottom: 24px; font-size: 17px; }
  .ws-mic-time span { font-size: 11px; }
  .ws-mic small { bottom: -40px; font-size: 20px; }
  .ws-dictate { top: calc(50% + 158px); }
  .ws-mic-arc text { font-size: 8px; }
  .ws-mic-arc path { d: path("M -9.2 50 A 59.2 59.2 0 0 1 109.2 50"); }
}
@media (max-width: 1100px) {
  .ws-hello small { display: none; }
  .ws-hello b span { display: block; font-size: .8em; }
}
@media (max-width: 1100px) {
  .ws-panel { width: min(480px, calc(100% - 142px)); }
  .ws-chat, .ws-chat-head { width: min(360px, calc(100% - 540px)); }
  .ws-dock { grid-template-columns: 1fr clamp(280px, 100% - 508px, 360px); }
}
@media (max-width: 820px) {
  .ws-panel { left: 96px; width: calc(100% - 112px); z-index: 9; }
  .ws-chat { top: 128px; left: 96px; width: auto; }
  .ws-chat-head { top: 80px; left: 96px; width: auto; min-width: 0; }
  /* The agents column at 60% of its size, so the panel and conversation get the room. */
  /* The tabs row keeps only My Desktop, Caregiver and More; the More menu drops down on the left, clear of the buttons on the right. */
  .ws-tabs { right: auto; overflow: visible; gap: 6px; }
  .ws-tabs .ws-tab-extra { display: none; }
  .ws-tab-narrow, .ws-tabs-more { display: block; }
  .ws-tab-narrow { display: inline-flex; }
  .ws-agents { width: 70px; gap: 6px; padding: 8px 0 10px; border-radius: 35px; max-height: calc(100% - 92px - var(--ws-dock-h) - 30px); }
  .ws-agent { width: 58px; gap: 3px; font-size: .62em; }
  .ws-agent-name { margin-bottom: 3px; }
  .ws-agents .ws-agent-face { width: 53px; height: 53px; font-size: 37px; }
  .ws-agents .ws-think { top: 0; right: 0; padding: 2px 3px; }
  .ws-hello, .ws-info, .ws-corner-ideas { display: none; }
  .ws-suggest .ws-suggest-help { display: grid; }
  .ws-mic-time { display: none; }
  .ws-mic-face { padding-bottom: 0; }
  .ws-clock, .ws-hello small { display: none; }
  .ws-hello b span { display: block; font-size: .8em; }
  .ws-root { --ws-dock-h: calc(170px + 26px * var(--ws-scale)); }
  .ws-dock { padding-left: 100px; grid-template-columns: 1fr; }
  .ws-talk, .ws-talk-show { grid-column: 1; }
  .ws-suggest { grid-column: 1; grid-row: 2; margin-bottom: 0; flex-wrap: nowrap; }
  .ws-suggest-items { overflow-x: auto; scrollbar-width: none; }
  .ws-suggest-track { flex-wrap: nowrap; width: max-content; }
  .ws-dictate { top: auto; bottom: calc(var(--ws-dock-h) + 30px); }
  .ws-mic { left: 22px; top: auto; bottom: 50px; margin: 0; width: 80px; height: 80px; font-size: 40px; box-shadow: 0 18px 40px -14px var(--ws-accent), 0 0 0 6px var(--ws-fill-hi); }
  .ws-mic svg { width: 42px; height: 42px; }
  .ws-mic-face { font-size: 44px; }
  .ws-mic-face img { width: 64px; height: 64px; }
  .ws-mic .ws-mic-face .ws-mic-badge { width: 30px; height: 30px; padding: 5px; }
  .ws-mic small { display: block; bottom: -24px; font-size: 12px; }
  .ws-mic .ws-mic-arc { display: none; }
}
/* The talk circle's close X, up and to the right of the circle, and the expand button on the small corner button it closes to. */
.ws-mic-x { position: absolute; z-index: 9; display: grid; place-items: center; padding: 0; border-radius: 50%; border: 1px solid var(--ws-line); background: var(--ws-glass-strong); color: var(--ws-ink); cursor: pointer; -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); box-shadow: 0 6px 16px -8px var(--ws-shadow); }
.ws-mic-x:hover { background: var(--ws-solid); }
.ws-mic-x { width: 38px; height: 38px; left: calc(50% + 100px); top: calc(50% - 138px); }
/* The talk circle closed: no circle and no corner button; the microphone moves into the talk box, before "Talk to". */
.ws-root[data-mic="small"] .ws-mic { display: none; }
.ws-root[data-mic="small"] .ws-dock { padding-left: 0; }
.ws-root[data-mic="small"] .ws-dictate { top: auto; bottom: calc(var(--ws-dock-h) + 30px); }
.ws-talk-mic { position: relative; flex: none; width: 36px; height: 36px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 50%; background: var(--ws-accent); color: var(--ws-accent-ink); cursor: pointer; box-shadow: 0 6px 16px -8px var(--ws-accent); }
.ws-talk-mic:hover { filter: brightness(1.08); }
.ws-talk-mic:disabled { opacity: .5; cursor: default; }
.ws-talk-mic[data-on="true"]::after { content: ""; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid var(--ws-accent); animation: ws-ripple 1.6s ease-out infinite; }
@media (max-height: 860px) {
  .ws-mic-x { left: calc(50% + 80px); top: calc(50% - 116px); }
}
@media (max-width: 820px) {
  .ws-mic-x { display: none; }
}
/* The Talk Circle's icon in the upper right or lower left (engine/css/talk-circle.css .talk-circle-dock, 52px, dragged or
   moved there): in the corner, centered on the buttons there, which move over for it */
.ws-root .talk-circle-dock[data-pos="upper-right"] { top: 12px; right: 16px; }
.ws-root:has(.talk-circle-dock[data-pos="upper-right"]:not([hidden])) .ws-top { right: 80px; }
.ws-root .talk-circle-dock[data-pos="lower-left"] { left: 10px; bottom: 14px; width: 52px; height: 52px; }
.ws-root:has(.talk-circle-dock[data-pos="lower-left"]:not([hidden])) .ws-corner { left: 72px; }
@media (max-width: 820px) {
  /* where the ⓘ is in the lower left, under the Talk to box */
  .ws-root:has(.talk-circle-dock[data-pos="lower-left"]:not([hidden])) .ws-suggest { padding-left: 62px; }
}
@media (max-width: 600px) {
  /* closer, so My Desktop, the fold arrow and More clear the four buttons on the right */
  .ws-top { gap: 6px; }
  .ws-tabs { gap: 4px; }
  .ws-tabs .ws-tab-care { width: 44px; padding: 0; justify-content: center; }
  .ws-tabs .ws-tab-care .ws-tab-name { display: none; }
  /* With the More menu there, Customers (or Caregiver) is in it, so the row clears the buttons on the right */
  .ws-tabs:has(> .ws-tabs-more) > .ws-tab-care { display: none; }
  .ws-tabs-menu .ws-menu-care { display: flex; }
  /* With the Talk Circle's icon in an upper corner as well, there's room only without the fold arrow (which here would only
     fold the More button away) and with closer buttons; folded, the arrow stays, to unfold it */
  .ws-root:has(.talk-circle-dock[data-pos="upper-left"]:not([hidden])) .talk-circle-dock[data-pos="upper-left"] { left: 12px; }
  .ws-root:has(.talk-circle-dock[data-pos="upper-left"]:not([hidden])) .ws-tabs { left: 68px; }
  .ws-root .talk-circle-dock[data-pos="upper-right"] { right: 12px; }
  .ws-root:has(.talk-circle-dock[data-pos="upper-right"]:not([hidden])) .ws-top { right: 68px; }
  .ws-root:has(.talk-circle-dock:is([data-pos="upper-left"], [data-pos="upper-right"]):not([hidden])) .ws-tabs { gap: 4px; }
  .ws-root:has(.talk-circle-dock:is([data-pos="upper-left"], [data-pos="upper-right"]):not([hidden])) .ws-tabs:not([data-folded="true"]) > .ws-tab-fold { display: none; }
  .ws-root:has(.talk-circle-dock:is([data-pos="upper-left"], [data-pos="upper-right"]):not([hidden])) .ws-top { gap: 4px; }
}
@media (prefers-reduced-motion: reduce) {
  .ws-root *, .ws-root *::before, .ws-root *::after { animation-duration: .01ms !important; animation-iteration-count: 1 !important; }
  .ws-drift { display: none; }
}
`;
