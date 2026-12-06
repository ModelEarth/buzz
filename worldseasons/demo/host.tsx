// A small stand-in for Buzz's host (main.tsx and spring.tsx use it), with only what WorldSeasons uses: React, a page, host.request (as fetch, so the
// local bridge on port 3703 answers when it runs), and, with ?buzz=1, one pretend Buzz agent ("Honey") that is woken in a
// direct conversation, uses a WorldSeasons tool the way a real agent would, and answers; plus a pretend signed-in "Loren".
import * as React from "react";
import { createRoot } from "react-dom/client";

/** Runs a built plugin.js with this host: WorldSeasons (main.tsx) or WorldSeasons Spring (spring.tsx). */
export function runPlugin(plugin: { apply(ctx: unknown): void }) {
  const root = createRoot(document.getElementById("root")!);
  const params = new URLSearchParams(location.search);
  type Tool = { name: string; call(client: unknown, context: unknown, args: Record<string, unknown>): Promise<{ content: { text: string }[] }> };
  const tools: Tool[] = [];
  const incoming = new Set<(m: unknown[]) => void>();

  const agents = {
    addTool: (t: Tool) => tools.push(t),
    snapshot: () => ({ status: "ready", running: [{ key: "honey-key", pubkey: "honey-pub", name: "Honey" }], agents: [] }),
    subscribe: () => () => {},
    wake(_key: string, wake: { channel: string; text: string }) {
      setTimeout(async () => {
        const ask = wake.text.toLowerCase();
        const tool = tools.find((t) => t.name === (ask.includes("drink") || ask.includes("tea") ? "worldseasons_order_drink" : "worldseasons_add_to_world"));
        const args = tool?.name === "worldseasons_order_drink" ? { drink: "tea", temperature: "iced" } : { kind: "sunflower", count: 2 };
        const r = tool ? await tool.call({}, { agent: { name: "Honey" } }, args) : { content: [{ text: "I have no tools." }] };
        const reply = `Bzz! I used ${tool?.name ?? "nothing"}: ${r.content[0].text}`;
        incoming.forEach((l) => l([{ channelId: wake.channel, messageId: String(Date.now()), createdAt: Date.now(), authorId: "honey-pub", previewContent: reply }]));
      }, 1200);
    },
  };
  // A pretend signed-in person, "Loren", whose picture comes only through session.media (the authenticated path Buzz
  // uses): the raw URL never loads, as in Buzz.
  const mePicture = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const g = c.getContext("2d")!;
    g.fillStyle = "#7a5cff";
    g.fillRect(0, 0, 96, 96);
    g.fillStyle = "#fff";
    g.font = "bold 56px system-ui";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("L", 48, 52);
    return c.toDataURL("image/png");
  })();
  const relay = {
    snapshot: () => ({
      status: "ready",
      viewer: "me-pub",
      session: {
        profiles: {
          ensure: async () => {},
          subscribe: () => () => {},
          snapshot: () => new Map([["me-pub", { name: "Loren Heyns", picture: "https://relay.invalid/media/loren.png" }]]),
        },
        media: (url: string) => (url === "https://relay.invalid/media/loren.png" ? mePicture : undefined),
        directMessages: { available: true, open: async () => "dm-honey" },
        subscribeIncoming: (l: (m: unknown[]) => void) => (incoming.add(l), () => incoming.delete(l)),
      },
    }),
  };

  const ctx = {
    react: React,
    effect() {},
    host: {
      async request(input: { url: string; method?: string; headers?: Record<string, string>; body?: string }) {
        if (params.get("bridge") === "0" && input.url.includes(":3703")) throw new Error("bridge=0: answering on the device");
        const r = await fetch(input.url, { method: input.method ?? "GET", headers: input.headers, body: input.body });
        return { status: r.status, headers: {}, body: await r.text() };
      },
    },
    pages: {
      register(page: { title: string; component: React.ComponentType }) {
        document.title = `${page.title} preview`;
        root.render(React.createElement(page.component));
      },
    },
    ...(params.get("buzz") === "1"
      ? { inject(deps: string[], fn: (c: unknown) => void) { if (deps[0] === "agents") fn({ agents }); if (deps[0] === "relay") fn({ relay }); } }
      : {}),
  };

  plugin.apply(ctx);
}
