# WorldSeasons

A Buzz plugin for a full-screen kiosk, made for seniors and their caregivers. `#fullscreen` spans the window with a 3D
garden whose sky, light, trees, ground and weather follow the season. A glass panel lists the plugins with checkboxes, and
the ones that are checked open as cards over the world and work together. A second list holds goals, for what the person
would like to make or order and how they'd like to stay in touch. A crew of agents answers by voice or text.

## Plugins it brings together

| In WorldSeasons | From | What it does here |
| --- | --- | --- |
| World Builder | Goals worlds (`worlds-plugin`) | The 3D garden: place trees, flowers, benches, ponds… by tapping the ground, or ask Juniper |
| Café | new | Drinks served in a tall cup, which appears on the garden's patio table |
| Caregiver | new | "I'm doing well", "Please call me", "I need help", messages, pictures and order approvals |
| Cup Counter | Counter (`block/buzz-app`) | Cups enjoyed today, filled by every drink that's delivered |
| Care Notes | Notes (`block/buzz-app`) | Notes shared with the caregiver, written or spoken, and logged by the crew |
| Shop | new | Everyday products, sent to the caregiver for approval |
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

Orders are requests in the kiosk: nothing is charged. The caregiver's replies are demo replies until the caregiver joins
in Buzz (a switch in the Caregiver card turns them off).
