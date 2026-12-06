import type { Context } from "@buzz/author";
import type { Store } from "./store";
import { uid } from "./store";
import type { Tools } from "./tools";

// Links the kiosk to the Buzz agents on this device, where the host has them (desktop Buzz):
// - every kiosk tool is added to every agent session, so any Buzz agent can build the world, order a drink or message the
//   caregiver for the person, and each call shows in the Tool Bench;
// - the community's agents are listed in the dock, and a message to one opens a direct conversation with it, wakes it
//   there, and shows what it says back.
// Each part is optional: a host without agents or a relay leaves the dock to the WorldSeasons crew.

export type BuzzLink = { send(agentKey: string, text: string): Promise<string> };

type AgentLite = { key: string; pubkey: string; name: string; picture?: string };
type Loose = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export function linkBuzz(ctx: Context, store: Store, tools: Tools): BuzzLink {
  let agents: Loose | null = null;
  let relay: Loose | null = null;
  const channels = new Map<string, string>(); // pubkey -> direct channel
  const watching = new Set<string>();

  let refreshAgents: (() => void) | null = null;
  // Buzz shows remote pictures only through the session's authenticated media path, never the raw URL (the raw URL
  // doesn't load in a plugin). Inline image data is used as is. Without the path, no picture: the face shows its emoji.
  const avatar = (raw: unknown): string | undefined => {
    if (typeof raw !== "string" || !raw) return undefined;
    if (raw.startsWith("data:image/")) return raw.startsWith("data:image/svg") ? undefined : raw;
    try {
      const media = relay?.snapshot?.()?.session?.media;
      return typeof media === "function" ? (media(raw, "small") as string | undefined) || undefined : undefined;
    } catch {
      return undefined;
    }
  };

  const inject = (ctx as unknown as { inject?: (deps: string[], fn: (c: Loose) => void | (() => void)) => void }).inject?.bind(ctx);
  if (!inject) return { send: async () => "Buzz agents aren't available here." };

  try {
    inject(["agents"], (c) => {
      agents = c.agents;
      for (const def of tools.defs) {
        try {
          c.agents.addTool({
            name: def.name,
            description: `WorldSeasons kiosk: ${def.description}`,
            inputSchema: def.inputSchema,
            async call(_client: unknown, context: Loose, args: Record<string, unknown>) {
              const name = (context?.agent?.name as string) || (context?.name as string) || "Buzz agent";
              const text = await tools.run(def.name, args, `buzz:${name}`);
              return { content: [{ type: "text", text }] };
            },
          });
        } catch {
          /* a host that can't add tools still lists agents */
        }
      }
      store.setLive(() => ({ buzzTools: true }));
      const refresh = () => {
        const snap = c.agents.snapshot?.();
        const list: AgentLite[] = [...(snap?.running ?? []), ...(snap?.agents ?? [])]
          .filter((a: Loose, i: number, all: Loose[]) => all.findIndex((b) => b.key === a.key) === i)
          .slice(0, 8)
          .map((a: Loose) => ({ key: a.key, pubkey: a.pubkey, name: a.name, picture: avatar(a.picture) }));
        store.setLive(() => ({ buzzAgents: list }));
      };
      refreshAgents = refresh;
      refresh();
      const off = c.agents.subscribe?.(refresh);
      return () => {
        off?.();
        agents = null;
        refreshAgents = null;
        store.setLive(() => ({ buzzAgents: [], buzzTools: false }));
      };
    });
  } catch {
    /* no agents service */
  }

  try {
    inject(["relay"], (c) => {
      relay = c.relay;
      // Who is signed in: the relay's viewer, named and pictured by their own profile.
      let asked = "";
      const readMe = () => {
        const snap = c.relay.snapshot?.();
        const viewer: string | undefined = snap?.viewer;
        const profiles = snap?.session?.profiles;
        if (!viewer || !profiles) return store.setLive(() => ({ me: null }));
        if (asked !== viewer) {
          asked = viewer;
          void profiles.ensure?.([viewer]).catch(() => {});
          offProfiles?.();
          offProfiles = profiles.subscribe?.(readMe);
        }
        const p = profiles.snapshot?.().get(viewer);
        const me = { name: p && !p.nameIsFallback ? String(p.name) : "You", picture: avatar(p?.picture) };
        const was = store.live().me;
        if (was?.name !== me.name || was?.picture !== me.picture) store.setLive(() => ({ me }));
      };
      let offProfiles: (() => void) | undefined;
      readMe();
      refreshAgents?.(); // agents listed before the relay arrived get their pictures now
      const off = c.relay.subscribe?.(readMe);
      return () => {
        off?.();
        offProfiles?.();
        relay = null;
        store.setLive(() => ({ me: null }));
      };
    });
  } catch {
    /* no relay */
  }

  const listenTo = (session: Loose, channel: string, pubkey: string, name: string) => {
    if (watching.has(channel) || typeof session?.subscribeIncoming !== "function") return;
    watching.add(channel);
    session.subscribeIncoming((messages: readonly Loose[]) => {
      for (const m of messages) {
        if (m.channelId !== channel || m.authorId !== pubkey) continue;
        store.update((s) => ({ chat: [...s.chat, { id: uid("b"), from: `buzz:${name}`, text: String(m.previewContent ?? ""), at: Date.now(), buzz: true }] }));
      }
    });
  };

  return {
    async send(agentKey, text) {
      const agent = store.live().buzzAgents.find((a) => a.key === agentKey);
      if (!agent) return "That Buzz agent isn't here anymore.";
      const session = (relay as Loose | null)?.snapshot?.().session;
      const dms = session?.directMessages;
      if (!agents || !dms?.available) return `I can't reach ${agent.name} from this device.`;
      try {
        let channel = channels.get(agent.pubkey);
        if (!channel) {
          channel = (await dms.open([agent.pubkey], new AbortController().signal)) as string;
          channels.set(agent.pubkey, channel);
        }
        listenTo(session, channel, agent.pubkey, agent.name);
        (agents as Loose).wake(agent.key, {
          channel,
          text: `From the WorldSeasons kiosk, on behalf of its user: ${text}\nYou can act on the kiosk with the worldseasons_* tools.`,
        });
        return `${agent.name} is on it.`;
      } catch (err) {
        return `${agent.name} couldn't be woken here: ${err instanceof Error ? err.message : String(err)}`;
      }
    },
  };
}
