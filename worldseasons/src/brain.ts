import { CREW, GOALS, MODULES, WORLD_KINDS, agentById, type AgentId } from "./catalog";
import { THEMES } from "./seasons";
import type { Store } from "./store";
import { matchDrink, matchKind, matchProduct, summary, type Tools } from "./tools";

export type Reply = Readonly<{ agent: string; text: string }>;
export type Net = (input: { url: string; method?: "GET" | "POST"; headers?: Record<string, string>; body?: string; timeoutMs?: number }) =>
  Promise<{ status: number; body: string }>;

/** CloudRoot's local bridge (engine/server/local-bridge.mjs) answers through Claude when it runs on this computer. */
export const BRIDGE = "http://localhost:3703/api/voice-chat";

export async function bridgeOnline(net: Net) {
  try {
    const r = await net({ url: `${BRIDGE}/health`, timeoutMs: 2500 });
    return r.status === 200;
  } catch {
    return false;
  }
}

const NAMES = CREW.map((a) => a.name).join("|");

function crewPrompt(store: Store, target: string, tools: Tools) {
  const one = agentById(target);
  return [
    "[WorldSeasons kiosk] You are a crew of helpers on a full-screen kiosk used by an older adult, who builds a 3D garden,",
    "orders drinks served in a tall cup and everyday products, and keeps in touch with their caregiver. The crew:",
    ...CREW.map((a) => `- ${a.name}, ${a.role}: ${a.persona}.`),
    one
      ? `Only ${one.name} answers this time.`
      : "Answer as whichever crew member fits best; a second may add one short line when their area is involved.",
    `Begin each speaker's line with their name and a colon, like "${CREW[2].name}: ...". Use 1-3 short, warm sentences each,`,
    "plain words a person hears aloud, no markdown or lists. When the person asks for something a page action does, use it:",
    `${tools.defs.map((d) => d.name).join(", ")}. Never claim something happened without its action.`,
    `The kiosk now: ${JSON.stringify(summary(store))}`,
  ].join("\n");
}

function parseBridge(raw: string) {
  let text = "";
  let error = "";
  for (const line of raw.split("\n")) {
    if (!line.trim()) continue;
    try {
      const m = JSON.parse(line) as { t: string; v?: unknown };
      if (m.t === "text") text += String(m.v ?? "");
      if (m.t === "error") error = String(m.v ?? "");
    } catch {
      /* a partial line */
    }
  }
  if (!text && error) throw new Error(error);
  const actions: { name: string; input: Record<string, unknown> }[] = [];
  for (const m of text.matchAll(/<action[^<>]*>([\s\S]*?)<\/action>/g)) {
    try {
      const a = JSON.parse(m[1]);
      if (a && typeof a.name === "string") actions.push({ name: a.name, input: a.input ?? {} });
    } catch {
      /* not JSON */
    }
  }
  const spoken = text.replace(/<(mood|action|important|summary)\b[^>]*>[\s\S]*?<\/\1>/g, "").replace(/\[\[|\]\]/g, "").trim();
  return { actions, spoken };
}

function splitSpeakers(spoken: string, fallback: string): Reply[] {
  const out: Reply[] = [];
  const re = new RegExp(`(?:^|\\n)\\s*\\**(${NAMES})\\**\\s*:\\s*`, "gi");
  const parts = spoken.split(re);
  if (parts.length < 3) return spoken ? [{ agent: fallback, text: spoken }] : [];
  if (parts[0].trim()) out.push({ agent: fallback, text: parts[0].trim() });
  for (let i = 1; i < parts.length; i += 2) {
    const agent = CREW.find((a) => a.name.toLowerCase() === parts[i].toLowerCase())?.id ?? fallback;
    const text = parts[i + 1]?.trim();
    if (text) out.push({ agent, text });
  }
  return out;
}

export async function askBridge(net: Net, store: Store, tools: Tools, text: string, target: string): Promise<Reply[]> {
  const history = store.get().chat.slice(-10).map((m) => ({
    role: m.from === "me" ? "user" : "assistant",
    content: m.from === "me" ? m.text : `${agentById(m.from)?.name ?? m.from}: ${m.text}`,
  }));
  const messages = [...history, { role: "user", content: `${crewPrompt(store, target, tools)}\n\nThe person says: ${text}` }];
  const r = await net({
    url: BRIDGE,
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      messages,
      pageName: "WorldSeasons",
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      tools: tools.defs.map((d) => ({ name: d.name, description: d.description, inputSchema: d.inputSchema })),
    }),
    timeoutMs: 120000,
  });
  if (r.status !== 200) throw new Error(`The bridge answered ${r.status}`);
  const { actions, spoken } = parseBridge(r.body);
  const lead = agentById(target)?.id ?? leadFor(store, text);
  for (const a of actions) await tools.run(a.name, a.input, lead);
  const replies = splitSpeakers(spoken, lead);
  if (!replies.length && actions.length) return [{ agent: lead, text: "Done!" }];
  return replies;
}

// ---------- On-device crew: understands the common requests when Claude isn't reachable ----------

const NUMBERS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, couple: 2, pair: 2, three: 3, few: 3, some: 3, four: 4, five: 5, six: 6, several: 4 };

function countIn(t: string) {
  const m = t.match(/\b(\d+|a|an|one|two|couple|pair|three|few|some|four|five|six|several)\b/);
  if (!m) return 1;
  return Number.isFinite(+m[1]) ? Math.min(6, +m[1]) : NUMBERS[m[1]] ?? 1;
}

function leadFor(store: Store, text: string): AgentId {
  const t = text.toLowerCase();
  if (/\b(order|drink|coffee|tea|cocoa|latte|lemonade|cup|buy|shop|socks|blanket)\b/.test(t)) return "bea";
  if (/\b(caregiver|call|message|tell|help|note|approve|share|send)\b/.test(t) || t.includes(store.get().care.name.toLowerCase())) return "cal";
  if (/\b(world|garden|tree|plant|build|bench|flower|pond|season|spring|summer|fall|autumn|winter)\b/.test(t)) return "juniper";
  const goal = GOALS.find((g) => store.get().goals.includes(g.id));
  return goal?.lead ?? "sage";
}

export async function localReply(store: Store, tools: Tools, text: string, target: string): Promise<Reply[]> {
  const t = ` ${text.toLowerCase().replace(/[’']/g, "'")} `;
  const s = store.get();
  const care = s.care.name;
  const replies: Reply[] = [];
  const say = (agent: AgentId, line: string) => replies.push({ agent: target in AGENTS ? target : agent, text: line });
  const act = async (agent: AgentId, tool: string, args: Record<string, unknown>) => say(agent, await tools.run(tool, args, target in AGENTS ? target : agent));
  let did = false;

  if (/\b(help me|emergency|i fell|i've fallen|can't get up|chest pain|hurt myself)\b/.test(t)) {
    await act("cal", "message_caregiver", { text: text.trim(), kind: "help" });
    say("sage", "I'm right here with you. Help is on the way.");
    return replies;
  }
  if (/\b(call me|phone me|give me a call|to call me|a call)\b/.test(t)) {
    await act("cal", "message_caregiver", { text: `Could you call me? ${/afternoon|morning|evening|tonight|today|tomorrow/.exec(t)?.[0] ?? ""}`.trim(), kind: "call" });
    did = true;
  } else if (/\b(tell|message|text|let|send|say)\b.*\b(caregiver|daughter|son|nurse|family|know)\b/.test(t) || t.includes(` ${care.toLowerCase()} `)) {
    if (!/\b(picture|photo)\b/.test(t)) {
      const body = /\b(?:that|i'm|i am)\b(.*)$/.exec(text)?.[0]?.replace(/^that\s+/i, "") ?? text;
      await act("cal", "message_caregiver", { text: body.trim(), kind: /\b(well|good|fine|great|okay|ok)\b/.test(t) ? "ok" : "message" });
      did = true;
    }
  }
  if (/\b(picture|photo|snapshot)\b/.test(t)) {
    await act("juniper", "take_picture", { share: /\b(send|share|show)\b/.test(t) });
    did = true;
  }
  const season = /\b(spring|summer|fall|autumn|winter)\b/.exec(t)?.[1];
  if (season && (/\b(make|switch|change|set|turn|it's|let's|go to|show)\b/.test(t) || t.trim().split(/\s+/).length <= 3)) {
    await act("juniper", "set_season", { season });
    did = true;
  }
  const wantsOrder = /\b(order|get me|want|would like|i'd like|have a|bring|make me|could i|can i|craving|thirsty)\b/.test(t);
  const product = matchProduct(t);
  if (product && /\b(order|buy|need|get|running low|out of|more)\b/.test(t)) {
    await act("bea", "order_product", { product: product.id, quantity: countIn(t.replace(/\b(a|an)\b/g, "")) });
    did = true;
  } else if (wantsOrder && (/\b(drink|beverage|tall cup|cup of)\b/.test(t) || matchDrink(t, s.season) && /\b(cocoa|chocolate|mocha|latte|coffee|cappuccino|tea|cider|lemonade|smoothie|water|peppermint|pumpkin)\b/.test(t))) {
    const d = matchDrink(t, s.season);
    await act("bea", "order_drink", {
      drink: d.id,
      temperature: /\b(iced|cold|ice)\b/.test(t) ? "iced" : /\b(hot|warm)\b/.test(t) ? "hot" : undefined,
      size: /\bgrande|large|big\b/.test(t) ? "grande" : /\b(short|small)\b/.test(t) ? "short" : "tall",
      milk: /\boat\b/.test(t) ? "oat" : /\balmond\b/.test(t) ? "almond" : /\b(whole )?milk\b/.test(t) ? "whole" : undefined,
      sweetness: /\b(no sugar|unsweet|not sweet)\b/.test(t) ? 0 : /\b(not too sweet|lightly sweet|a little sweet)\b/.test(t) ? 1 : /\b(extra sweet|very sweet)\b/.test(t) ? 3 : 2,
      decaf: /\bdecaf\b/.test(t),
    });
    if (target === "all" && s.active.includes("world")) say("juniper", "I'll make room on the patio table for it.");
    did = true;
  } else if (/\b(drank|finished|had|drink|drunk)\b.*\b(water|glass|cup|bottle)\b/.test(t) && !wantsOrder) {
    await act("sage", "log_cup", { count: countIn(t) });
    did = true;
  }
  const kind = matchKind(t);
  if (kind && /\b(add|plant|build|put|place|make|grow|give me|want|more|another)\b/.test(t) && !/\b(picture|photo)\b/.test(t)) {
    await act("juniper", "add_to_world", { kind, count: countIn(t) });
    did = true;
  }
  if (/\b(clear|reset|start over|empty)\b.*\b(world|garden)\b/.test(t)) {
    await act("juniper", "clear_world", {});
    did = true;
  }
  const mood = /\bi(?:'m| am| feel|'m feeling| am feeling)\s+(?:so |very |a bit |pretty |really |quite )?(great|wonderful|happy|good|fine|well|okay|ok|alright|tired|sleepy|bored|sad|lonely|down|anxious|worried|in pain)\b/.exec(t);
  if (mood && !did) {
    await act("sage", "check_in", { mood: mood[1] });
    did = true;
  }
  const noteText = /\b(?:make a note|note that|remember that|write down|remind me to|add a note)\b[:,]?\s*(.*)$/i.exec(text)?.[1];
  if (noteText) {
    await act("cal", "add_note", { text: noteText });
    did = true;
  }
  const openVerb = /\b(open|show|turn on|start|bring up)\b/.test(t) ? true : /\b(close|hide|turn off|put away)\b/.test(t) ? false : null;
  if (openVerb !== null && !did) {
    const m = MODULES.find((x) => t.includes(x.name.toLowerCase()) || t.includes(` ${x.id} `) || (x.id === "cafe" && /\bcaf[eé]\b/.test(t)));
    if (m) {
      await act("sage", "toggle_plugin", { plugin: m.id, on: openVerb });
      did = true;
    }
  }
  if (/\b(waiting|approval|approve|pending)\b/.test(t) && !did) {
    const waiting = store.get().orders.filter((o) => o.status === "awaiting");
    say("cal", waiting.length ? `${waiting.map((o) => o.title).join(", ")} ${waiting.length === 1 ? "is" : "are"} waiting for ${care}.` : `Nothing is waiting for ${care} right now.`);
    did = true;
  }
  if (/\bhow many (cups|glasses)\b/.test(t)) {
    await act("sage", "log_cup", { count: 0 });
    did = true;
  }
  if (did) return replies;

  const theme = THEMES[s.season];
  if (/\b(what can you do|help|how does this work|what is this)\b/.test(t)) {
    say("sage", "We're your crew. Just say what you'd like, or tap the lists on the left.");
    if (target === "all") {
      say("juniper", `I build your 3D garden. Try “plant three trees” or “make it ${theme.id === "winter" ? "spring" : "winter"}”.`);
      say("bea", "I make drinks in a tall cup and order everyday things. Try “a tall hot cocoa”.");
      say("cal", `I keep ${care} in the loop, write care notes and handle approvals.`);
    }
    return replies;
  }
  if (target === "all" && /\b(everyone|all of you|everybody|crew|team)\b/.test(t)) {
    const kindIdeas = WORLD_KINDS.filter((k) => !k.seasons || k.seasons.includes(s.season));
    const idea = kindIdeas[Math.floor(Math.random() * kindIdeas.length)];
    const drink = matchDrink("", s.season);
    say("juniper", `How about ${idea.icon} a ${idea.name.toLowerCase()} for the ${theme.name.toLowerCase()} garden?`);
    say("bea", `And a tall ${drink.name.toLowerCase()} ${drink.icon} to enjoy while we build.`);
    say("cal", `Then we can send ${care} a picture of it.`);
    say("sage", "Just say the word and we'll get started.");
    return replies;
  }
  if (/\b(hello|hi|hey|good morning|good afternoon|good evening)\b/.test(t)) {
    say("sage", `Hello! It's a lovely ${theme.name.toLowerCase()} day in your garden. ${theme.tagline}. What would you like to do?`);
    return replies;
  }
  if (/\b(thank|thanks)\b/.test(t)) {
    say("sage", "You're very welcome. I'm here whenever you need me.");
    return replies;
  }
  const ideas = GOALS.filter((g) => s.goals.includes(g.id)).flatMap((g) => g.prompts);
  const idea = ideas[Math.floor(Math.random() * ideas.length)];
  say("sage", `I heard “${text.trim()}”. ${idea ? `You could say “${idea}”.` : "Tell me what you'd like to build, order or share."}`);
  return replies;
}

const AGENTS: Record<string, true> = Object.fromEntries(CREW.map((a) => [a.id, true]));

export async function ask(net: Net | null, store: Store, tools: Tools, text: string, target: string): Promise<{ replies: Reply[]; via: "claude" | "local" }> {
  if (net && store.live().bridge === "online") {
    try {
      const replies = await askBridge(net, store, tools, text, target);
      if (replies.length) return { replies, via: "claude" };
    } catch {
      store.setLive(() => ({ bridge: "offline" }));
    }
  }
  return { replies: await localReply(store, tools, text, target), via: "local" };
}
