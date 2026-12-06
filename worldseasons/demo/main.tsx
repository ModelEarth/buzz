// A small stand-in for Buzz's host, with only what WorldSeasons uses: React, a page, host.request (as fetch, so the
// local bridge on port 3703 answers when it runs), and, with ?buzz=1, one pretend Buzz agent ("Honey") that is woken in a
// direct conversation, uses a WorldSeasons tool the way a real agent would, and answers.
import * as React from "react";
import { createRoot } from "react-dom/client";
// @ts-expect-error the built module has no types
import * as plugin from "../buzz/plugin.js";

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
const relay = {
  snapshot: () => ({
    status: "ready",
    session: {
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
