// The keys the episodes share, from project/goals/world/keymap.js (the set every episode in the collection reads), handed to
// the garden by src/spring.tsx in WorldSeasons Spring, where build-world.mjs bundles it. WorldSeasons on its own has none,
// and the garden keeps only its mouse and its own shortcuts.

/** keymap.js's map: the keys (by e.code) that move and look, the one that swaps them, the other actions, and the key list. */
export type Keymap = Readonly<{
  id: string;
  move: Readonly<{ forward: string; back: string; left: string; right: string; down: string; up: string }>;
  look: Readonly<{ up: string; down: string; left: string; right: string }>;
  swap: string;
  actions: Readonly<Record<string, string>>;
  legend: readonly Readonly<{ keys: string; does: string; when?: string }>[];
}>;
export type LegendRow = Readonly<{ keys: string; does: string }>;

export type SharedKeys = Readonly<{
  map: Keymap;
  /** Whether the event is that action's key (tour, tourAll, prev, next, episodes, goals, sound, menu...). */
  isKey(e: KeyboardEvent, action: string): boolean;
  /** The key list's lines for what the garden has. */
  legend(has?: Readonly<Record<string, unknown>>): LegendRow[];
  /** controls.js keyMode, with Z already listening (swapKey): whether W A S D move and the arrows turn. */
  mode: Readonly<{ swapped: boolean }>;
}>;
