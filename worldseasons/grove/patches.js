// grove (Heritage Grove, ../../../CloudRoot/project/goals/world/biodiversity): what worlds-plugin's goals/scene.js needs from it,
// through window.SceneHook, so it has what the other scenes have: the fly-through and its controls, the mouse (drag to look, a
// click for mouse look, the wheel to zoom in it), the Episodes, Hotspots and Assets panel, and things to add.
// build-world.mjs builds its script from its src/ as its tools/build.mjs does (each .js file as written, so the names here are
// the source's own), checks that unpatched it's index.html's, and applies these. A patch with script "html" is found in
// index.html's markup instead. Each find has to be there exactly once, or the build stops and names it.
import { keyList, patch } from '../../../worlds-plugin/goals/patch.js';

// Its density for the fly-through's field and the floorplan (above 0 is solid, about a meter either way): the ground, the lake's
// water, the house, carriage house and tea house (SD.house, to their roofs), the water towers, and the woods to their crowns
const SDP = `window.SceneHook.sdp = (x, y, z) => {
    const g = groundY(x, z); let d = g - y;
    if (SD.lake(x, z) > 0) d = max(d, LAKE.y - y);
    const hs = SD.house(x, z);
    if (hs > -1.5) d = max(d, min(hs, g + (x < -18 ? 6.5 : z < -18 ? 4.5 : 10) - y));
    for (let i = 0; i < TOWERS.length; i++) d = max(d, min(1.2 - hypot(x - TOWERS[i][0], z - TOWERS[i][1]), g + 5.5 - y));
    const f = forestAt(x, z); if (f > .35) d = max(d, min((f - .35) * 8, g + 4 + 12 * f - y));
    return clamp(d, -1, 1);
  };`;

// The icon for its menu: a sun, half day and half night
const MENU_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 7.8a4.2 4.2 0 0 0 0 8.4z" fill="currentColor"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/></svg>';

// Its insides, once it runs. Its camera is cam ({ x, y, z, yaw, pitch, vx, vy, vz, fov }), its viewpoints POSES (position, yaw
// and pitch: here a point 10 m ahead is what each looks at), and U the view and projection (GF's first 16) and the eye, which
// the draw patch fills. Its guided tour stands in for a scene's cinematic mode (cine, the C key).
const READY = `const TAN0 = tan(cam.fov / 2);
  window.SceneHook.ready({ F: cam, X: 'x', Y: 'y', Z: 'z', YAW: 'yaw', PITCH: 'pitch', V: ['vx', 'vy', 'vz'],
    poses: POSES.map((p) => [p[0], p[1], p[2], p[0] + sin(p[3]) * cos(p[4]) * 10, p[1] + sin(p[4]) * 10, p[2] - cos(p[3]) * cos(p[4]) * 10]),
    look: (a, b, c, d, e, f) => { const p = lookAt(a, b, c, d, e, f); cam.x = p[0]; cam.y = p[1]; cam.z = p[2]; cam.yaw = p[3]; cam.pitch = p[4]; if (touring) { touring = false; syncUI(); } },
    canvas: cv, U: SCENE_U, device, format: 'rgba16float', depth: 'depth32float', samples: () => R.msaa,
    zoom: (k) => { cam.fov = 2 * atan(TAN0 / k); }, tan0: TAN0, menu: () => menu, cine: () => touring,
    bounds: { r: 105, y0: -8, y1: 30 },
    sound: { muted: () => !audioState(), mute: () => { audioToggle(); syncUI(); } } });
  // its sound starts with the visitor's first press or key (it was started for them, before they did anything)
  const wake = () => { if (AU.on && AU.ctx && AU.ctx.state !== 'running') AU.ctx.resume(); };
  addEventListener('pointerdown', wake, true); addEventListener('keydown', wake, true);
  // its menu (seasons, night, A Christmas Carol, its guided tour, Rearrange, sound), from a fourth icon after the panel's
  // (#worldIcons, which scene.js makes once its field is ready): it opens the menu, and closes it again (as Esc does)
  const menuIcon = () => {
    const icons = $('worldIcons'); if (!icons) { setTimeout(menuIcon, 250); return; }
    const b = document.createElement('button'); b.type = 'button'; b.id = 'grove-menu'; b.className = 'world-icon';
    b.title = 'Season, and day or night (Esc)'; b.setAttribute('aria-label', b.title); b.setAttribute('aria-expanded', String(menu));
    b.innerHTML = ${JSON.stringify(MENU_ICON)};
    b.addEventListener('click', () => { if (menu) closeMenu(false); else { const g = window.GoalsEpisodes; g?.panels?.hide(); g?.flight?.stop(); openMenu(); } });
    icons.append(b);
  };
  menuIcon();
  `;

// Its key list, written by the build from the keys every episode shares (world/keymap.js) and these of its own: Rearrange is
// R here, since G is Goals in every episode
export const keys = keyList(/(<p id="k">)[^]*?(<\/p>)/, { poses: 6, fly: true, overview: true, sound: true, mouseLook: true, still: true,
  own: [{ keys: 'R', does: 'Rearrange and resize' }, { keys: 'H', does: 'Stats' }] });

export default [
  // ---- its markup
  patch('<body class="l m">', '<body class="l">',
    "no menu while it loads: nav.js presses its start (#d) when the menu shows, which is once it's ready", 'html'),
  patch('id="go"', 'id="d"', 'its start button is #d', 'html'),
  patch('G leaves.', 'R leaves.', 'Rearrange is R', 'html'),

  // ---- its script
  patch("$('s').textContent = ''; $('go').hidden = false;", "$('s').textContent = ''; $('d').hidden = false;", 'its start button is #d'),
  patch("$('go').onclick = () => closeMenu(true);", "$('d').onclick = () => closeMenu(true);", 'its start button is #d'),
  patch('function closeMenu(lock) { menu = false;', "function closeMenu(lock) { menu = false; document.body.classList.add('on');",
    'body.on once it has started, as in the scenes'),
  patch("document.body.classList.toggle('m', menu); document.body.classList.toggle('e', !!S.edit);",
    "document.body.classList.toggle('m', menu); document.body.classList.toggle('e', !!S.edit); document.body.classList.toggle('cine', touring); $('grove-menu')?.setAttribute('aria-expanded', String(menu));",
    "body.cine while its guided tour has the camera, as a scene's cinematic mode, and its menu's icon pressed while it's open"),
  patch('else if (k === 84) { touring = !touring; if (touring) setEdit(0); syncUI(); enter(); }\n    else if (k === 71) { setEdit(!S.edit); enter(); }',
    'else if (k === 84) { touring = !touring; if (touring) setEdit(0); syncUI(); enter(); }\n    else if (k === 82) { setEdit(!S.edit); enter(); }',
    "Rearrange is R (G is the goals). T is its guided tour, which nav.js and scene.js press (ownTour), as every scene's tour is T"),
  patch('const k = e.keyCode; keys[k] = 1;', 'const k = keyOf(e); keys[k] = 1;',
    "keys pressed by nav.js and scene.js, which give only their code (KeyC, KeyM...), as the visitor's"),
  patch("addEventListener('keyup', e => { keys[e.keyCode] = 0; });",
    "addEventListener('keyup', e => { keys[keyOf(e)] = 0; });", 'and let go of'),
  patch('function syncUI() {', "const keyOf = (e) => e.keyCode || (/^(Key[A-Z]|Digit\\d)$/.test(e.code) ? e.code.charCodeAt(e.code.length - 1) : 0);\nfunction syncUI() {",
    "a key's keyCode, from its code where it has none"),
  patch('if (!locked && !menu && !S.edit && !touring && !bench.on) openMenu();', '',
    "leaving mouse look doesn't open the menu: the view is dragged instead, as in the scenes"),
  patch('  if (touring) { tourT += dt; tourCam(tourT); return; }\n',
    '  if (touring) { tourT += dt; tourCam(tourT); return; }\n  if (window.SceneHook.step(dt)) return;\n',
    "the fly-through moves the camera instead of the visitor's keys"),
  patch("  cv.addEventListener('pointerdown', e => {\n    if (!S.edit || menu) return;",
    "  addEventListener('pointerdown', e => {\n    if (e.target !== cv || !S.edit || menu) return; e.stopImmediatePropagation();",
    "in Rearrange a press on the view is its own, not scene.js's drag to look (heard first, on the window, before scene.js's)"),
  patch("  });\n  cv.addEventListener('pointermove', e => {", "  }, true);\n  cv.addEventListener('pointermove', e => {",
    "in the capture phase, as scene.js's is"),
  patch('function renderFrame(timeGPU) {', 'const SCENE_U = new Float32Array(36);\nfunction renderFrame(timeGPU) {',
    "its view and projection, and the eye, for what's added"),
  patch("  if (typeof drawExtra === 'function') drawExtra(p);\n  p.end();",
    "  if (typeof drawExtra === 'function') drawExtra(p);\n  for (let i = 0; i < 16; i++) SCENE_U[i] = GF[i];\n  SCENE_U[32] = cam.x; SCENE_U[33] = cam.y; SCENE_U[34] = cam.z; SCENE_U[35] = S.time;\n  window.SceneHook.draw(p);\n  p.end();",
    "what's added is drawn in its main pass"),
  patch('  requestAnimationFrame(t => { last = t; frame(t); });', '  ' + SDP + '\n  ' + READY + 'requestAnimationFrame(t => { last = t; frame(t); });',
    "its density and insides, once it's running"),
];
