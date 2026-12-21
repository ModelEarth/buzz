# WorldSeasons

A Buzz plugin of plugins for shoppers, and for the gardening crews and retailers, human and bot agents alike,
who support them. It began as a full-screen kiosk for seniors and their caregivers, and that use is still here as
**CareCraft for Seniors**. `#fullscreen` spans the window with a 3D garden whose sky, light, trees, ground and weather
follow the season. The crew of agents answers by voice or text.

## My Desktop: a garden store register

The menu (☰) opens My Desktop as a point-of-sale screen in the clean style of a Square register, since Buzz comes from
Block, the company behind Square. Plugins are photo-style tiles on the left, with a check in each corner to turn one on
or off. A last row holds My Goals, Garden Layout, Caretaker Bots and Start over. On the right is the open order: its
line items, Subtotal, Tax and Total, and a black **Pay** button. Nothing is charged: paying places the order in the
kiosk, and a caretaker bot that's bought walks out into the garden.

A switch at the top changes who the register is for:

- **Garden Store POS** (the default): for shoppers, merchant sellers and gardening crews. The plugins take store names
  (Garden Design, Café Counter, Customers, Shop & Bots, Crew Jobs, Sales Reports, Agents & Bots…), and the shop leads
  with plants, tools and caretaker bots.
- **CareCraft for Seniors**: for a senior and their caregiver. The plugins keep their care names, the shop leads with
  everyday things, and an order can be sent to the caregiver for approval.

## The garden

The garden on the home page is a WebGPU scene (three.js `WebGPURenderer`, which falls back to WebGL 2 where WebGPU
isn't there), made to match the realism of the Heritage Grove episode rather than a cartoon. A craftsman bungalow sits
in a lawn that rolls out into wildflower meadows and woods, under a physical sky:

- The bungalow: narrow and deep under a front gable, its ridge running front to back, with horizontal lap siding in a darker tan, bargeboards
  and knee braces, and clear windows that show the rooms inside. A deep porch across the front, set in under the
  gable's roofline, on stone piers with tapered columns, under a lower, flatter roof of its own, with rockers and a
  swing; and a screened porch on the back, with a trampoline in the backyard beyond it. The front door, beside a square of stained glass, opens into a red entrance
  room, with white-cased doorways back into the hall, into the living room and into the dining room, where an open closet of wooden
  shelves is set back into the kitchen wall. Each side of the center hall has three rooms, front, center and back, on
  both floors. Two red brick chimneys rise either side of the hall, in the walls between the front and center rooms,
  with a wide fireplace into each of those rooms, upstairs and down: eight in all; downstairs, a door beside each
  chimney joins its two rooms. Downstairs on the west: a living room with a coffee table set for checkers and cards, a
  dining room with a table for six, and at the back a kitchen of vintage-colored appliances that are modern inside
  (each one is in the Shop). On the east: a study, the bedroom, and at the back a bathroom with the washer and dryer
  off the hall and, in the corner, a second bathroom with a clawfoot tub, reached only from the bedroom. Upstairs, a
  children's room, a sewing room and an art studio on the west; a guest room, a reading and music room and two bathrooms
  over the two below on the east, the corner one reached from the music room. Each room has its own color: downstairs a light blue living room, a tan dining
  room, a white kitchen, a study in purple and tan floral wallpaper, a yellow bedroom and a deep red hall; upstairs bright yellow,
  coral, lime, lavender, teal and aqua off a tangerine hall. Each fireplace sits under a long mantel (the living room's in a blue wall across the corner at 45°, hiding its
  chimney), faced below it and on its hearth in a mosaic of the room's color with
  brighter colors and flecks of gold mixed in. The front and back rooms open out to wide gabled dormers, two on each side of the
  ridge; skylights light the center ones. Come in close, or pick a room from the hotspots, and the roof lifts away to
  show them. With My Desktop's menu closed, the number keys fly into the rooms (1 to 6 the rooms downstairs, 7 and 8
  the west and east sides upstairs, 9 the screened porch, 0 the front porch); with it open, they open its tabs.
- Home Garden, the garden's name as the first of the episodes (world/episodes.js lists it first, in every episode's
  menu too), has the keys every episode shares, from project/goals/world/keymap.js: the arrow keys move, W A S D turn and
  tilt, Z swaps them, Q and E go down and up, Shift is faster, T is a smooth fly-through high over the estate, and
  [ ], P, G, O and Shift T reach the episodes, the goals and the map. Big Keys lists them under the garden's own
  shortcuts, which keep clear of them: V talk, Y next season, X full screen, C CareCraft, U plugins.
- A long drive down to the road, which meets a crossroads, and a detached garage where the bots charge on their pads and
  are serviced at a workbench and lift.
- A kitchen garden in the middle of the front yard: 24 raised beds, six across and four deep either side of a middle path,
  each its own crop (tomatoes, lettuces, sunflowers, carrots, peppers, cabbages, beans on poles, strawberries, marigolds,
  kale, corn, chard, pumpkins, onions, lavender, eggplant, zinnias, herbs, squash and potatoes). A patio table under the
  oak where café drinks appear, drifts of wildflowers (no long grass), and a pond and beds fed by two small, plain
  air-to-water units. The **Water from Air** trailer, the air-to-water vehicle, is parked down the drive. The lake down
  the valley is blue by day, and on summer nights the fireflies keep to the woods.
- The same icons and panel as every episode (project/goals/world/panels.js): Episodes, Interaction (WorldSeasons' tools,
  which the crew and Buzz agents run) and Goals, and the garden's hotspots beside a floorplan of the yard. And the talk
  circle the site's scenes share (engine/js/talk-circle.js), in the season's colors with WorldSeasons' microphone: it asks
  one question at a time, and your answer goes to the crew or the Buzz agent you're talking to. Tapping someone in the
  agents column on the left sends them to the circle: their face shows in it, behind the question, and the circle comes
  back from its corner if it was there.
- About 12 caretaker bots at work at once, bought from the shop: a tortoise planter, heron waterer, beetle feeder,
  firefly weeders, crane harvester, hummingbird drones, rabbit pruner, hedgehog sweeper and an owl on night watch.
  Every bot shares the ceramic caretaker finish: softly glossy white ceramic shells with warm wood panels, joints and
  trim, small brushed brass details, big expressive eyes and soft accent lights. Bots walk, glide on legs or hover,
  never on wheels or tracks. Each has a thin status ring, green when active and amber while charging in the garage.

The scene lowers its own quality (post effects, then pixel ratio, then shadows) on slower computers. The Garden theme of
CloudRoot's project builder (`project/builder/`) carries the same choices, so future 3D garden generations reproduce it.

## Plugins it brings together

| In WorldSeasons | From | What it does here |
| --- | --- | --- |
| World Builder | Goals worlds (`worlds-plugin`) | The 3D garden: place trees, flowers, benches, ponds, trampolines and caretaker bots by tapping the ground anywhere in the scene, one each time it's chosen (hold ⌘ to place more), or ask Juniper |
| Café | new | Drinks served in a tall cup, which appears on the garden's patio table |
| Caregiver / Customers | new | "I'm doing well", "Please call me", "I need help", messages, pictures and order approvals |
| Cup Counter | Counter (`block/buzz-app`) | Cups enjoyed today, filled by every drink that's delivered |
| Care Notes | Notes (`block/buzz-app`) | Notes shared with the caregiver, written or spoken, and logged by the crew |
| Shop | new | Plants, garden tools and caretaker bots, and everyday products, which CareCraft sends to the caregiver for approval |
| Projects | Projects (`nickhenggeler/buzz-projects-plugin`) | Steps for each goal that tick themselves off from what happens in the kiosk |
| Vizz | Buzz Vizz (`block/buzz-vizz`) | Cups by hour, mood check-ins and the world as charts, with a table view |
| Moments | new | Pictures of the world, to keep or send to the caregiver |
| Tool Bench | Codex with MCP (`panosdigital/buzz-plugin-codex-with-mcp`) | The tools agents act through, a switch for each, and a log of what they did |
| Big Keys | Shortcut Counter (`block/buzz-app`) | Keyboard shortcuts for everything, with how often each is used |
| Marketplace | Community Marketplace (`../marketplace`) | The directory, with the plugins already inside WorldSeasons marked |
| Diagnostics | new | Checks, tests and a live log of the microphone, speech recognition, dictation and voices, with a report to copy |

Plugins hand things to each other, and a ribbon at the top shows each handoff as it happens. For example, an order goes
Café → World Builder (the cup on the table) → Cup Counter (+1) → Care Notes. A check-in goes Caregiver → Vizz (mood).

## Agents

- **The crew**: Sage (companion), Juniper (world builder), Bea (barista and shopper) and Cal (care coordinator). Talk to
  everyone or to one. In Buzz the crew answers on the device and understands the common requests. In the preview, with
  CloudRoot's local bridge running (`node engine/server/local-bridge.mjs`, port 3703), Claude answers as the crew and acts
  through the kiosk's tools with action tags. Buzz only lets a plugin reach `https://` origins, so the manifest can't
  declare the bridge's `http://localhost:3703`.
- **Buzz agents**: where Buzz runs agents on the device, every kiosk tool (`worldseasons_*`) is added to every agent
  session, and the community's agents appear in the dock. A message to one opens a direct conversation, wakes the agent
  there, and shows its answer.
- **Voice**: the microphone uses the browser's speech recognition. Where there isn't one, it records a WAV and sends it to
  the bridge's `/transcribe`. Buzz has no speech recognition permission (its WebKit answers `service-not-allowed`) and
  can't reach the bridge, so there the talk button readies the message box for the Mac's own Dictation (the 🎤 key, or
  🌐 fn twice) and sends what's said after a pause. Replies are spoken in a different voice for each crew member. Hands-free listens again after
  each reply.

## Seasons

Spring, Summer, Fall and Winter each set the interface's colors and the world's sky, light, ground, foliage (blossoms,
green, turning leaves, bare branches with snow) and weather (petals, fireflies, falling leaves, snow). Seasonal touches
come and go with them: pumpkins, a snowman, chimney smoke, a patio umbrella, and seasonal drinks and products. `S`
cycles through the seasons.

Each season also has a night version for dark mode: dark glass and light text in the season's colors, and the garden by
moonlight, with stars and lit windows. **☀️ Day / 🌙 Night** in the top bar (or `N`) switches it, and the Lists panel has
a third choice, **Like this computer**, which follows the system's appearance. That is the default.

## Building and checking

Node 24 and pnpm:

```sh
pnpm install
pnpm build          # tsc, raises the version (1.2.0 → 1.3.0, titled 1.3), then writes buzz/plugin.js (three.js bundled, minified)
pnpm preview        # http://localhost:8766/ runs the built buzz/plugin.js with a stand-in for Buzz's host
```

The preview takes `?bridge=0` to answer on the device even when the bridge runs, and `?buzz=1` for a pretend Buzz agent,
"Honey", that uses a kiosk tool when woken.

What Buzz installs is in [`buzz/`](./buzz): `manifest.json`, the built `plugin.js` and `buzz-listing.yaml`. To load it,
open **Settings → Plugins → Load from folder** in Buzz and choose the `buzz` folder itself (the picker selects folders,
so the files in it are grayed out). To list it in the directory, use `worldseasons/buzz` as the folder.

Orders are requests in the kiosk: nothing is charged, at the register or in the Shop. The caregiver's replies are demo replies until the caregiver joins
in Buzz (a switch in the Caregiver card turns them off).
