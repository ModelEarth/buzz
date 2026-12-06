import type { Net } from "./brain";
import type { BuzzLink } from "./buzz";
import type { Live, State, Store } from "./store";
import type { Spring } from "./episodes";
import type { SceneApi, Tools } from "./tools";

export type InstallSource = Readonly<{ repository: string; reference: string; commit?: string; path?: string }>;
export type Installer = Readonly<{ requestInstall(source: InstallSource): Promise<string> }>;

export type Deps = Readonly<{
  store: Store;
  tools: Tools;
  net: Net | null;
  buzz: BuzzLink | null;
  installer: Installer | null;
  scene: { current: SceneApi | null };
  /** WorldSeasons Spring's episodes (build-world.mjs), or null in WorldSeasons. */
  spring: Spring | null;
  /** WorldSeasons Spring: back to the garden from an episode, closing the left panel (set by the app; cards call it). */
  garden: { current: (() => void) | null };
}>;

export type CardProps = Readonly<{ s: State; live: Live; d: Deps }>;
