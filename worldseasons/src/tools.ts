import {
  DRINKS, GOALS, MODULES, PRODUCTS, WORLD_KINDS, agentById, drinkById, moduleById, productById, worldKind,
  type ModuleId, type WorldKind,
} from "./catalog";
import { SEASONS, THEMES, type Season } from "./seasons";
import { uid, type Order, type Store, type WorldObject } from "./store";
import { PATIO, TRAMPOLINE } from "./world-land";

/** What the 3D world lends the tools, once it is showing. */
/** The 3D garden, as the tools and the app reach it. room flies to one of the bungalow's rooms by its number key. */
export type SceneApi = { snapshot(): string | null; focus(x: number, z: number): void; room?(key: string): string | null; /** T: the fly-through, on or off (only with the shared keys) */ guide?(): boolean };

export type ToolDef = Readonly<{
  name: string;
  title: string;
  icon: string;
  module: ModuleId;
  description: string;
  inputSchema: Readonly<Record<string, unknown>>;
  run(args: Record<string, unknown>, by: string): string | Promise<string>;
}>;

/** The patio table by the bungalow, as world-land.ts places it (PATIO). */
export const TABLE = { x: PATIO.x, z: PATIO.z };
/** The caretaker bots' animals, as world-bots.ts builds them. */
const BOT_ANIMALS = ["tortoise", "heron", "beetle", "firefly", "crane", "hummingbird", "rabbit", "hedgehog", "owl"] as const;
const RESERVED = [
  { x: TABLE.x, z: TABLE.z, r: 3 }, // the patio
  { x: -3.2, z: -8, r: 6.4 }, // the bungalow, its porches front and back
  { x: 3.2, z: -8, r: 6.4 },
  { x: -3.2, z: -16, r: 6.4 },
  { x: 3.2, z: -16, r: 6.4 },
  { x: 0, z: -21.5, r: 3.8 },
  { x: TRAMPOLINE.x, z: TRAMPOLINE.z, r: TRAMPOLINE.r + 0.6 }, // the trampoline in the backyard
  { x: 15.5, z: -12.5, r: 5.4 }, // the garage
  { x: 15.8, z: -3, r: 2.4 }, // the drive
  { x: 18.4, z: 6, r: 2.4 },
  { x: 24, z: 12.8, r: 2.6 },
  { x: -3.2, z: 5.4, r: 3.4 }, // the kitchen garden's raised beds
  { x: 3.2, z: 5.4, r: 3.4 },
  { x: -3.2, z: 10.6, r: 3.4 },
  { x: 3.2, z: 10.6, r: 3.4 },
  { x: 0, z: 0.6, r: 1.6 }, // the front walk
  { x: 8, z: 2.2, r: 1.4 },
  { x: 10.2, z: 14.2, r: 1.4 }, // the air-to-water unit
  { x: -15, z: 12.8, r: 2.8 }, // the pond
];

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const num = (v: unknown, d: number) => (typeof v === "number" && Number.isFinite(v) ? v : typeof v === "string" && v.trim() && Number.isFinite(+v) ? +v : d);
const who = (by: string) => agentById(by)?.name ?? (by === "me" ? "You" : by === "caregiver" ? "Your caregiver" : by);
const money = (n: number) => (n === 0 ? "free" : `$${n.toFixed(2)}`);

export function matchDrink(text: string, season: Season) {
  const t = text.toLowerCase();
  const scored = DRINKS.map((d) => ({ d, score: Math.max(0, ...d.words.map((w) => (t.includes(w) ? w.length : 0)), t.includes(d.id) ? 99 : 0) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  return scored[0]?.d ?? DRINKS.find((d) => d.seasons?.[0] === season) ?? DRINKS[0];
}

export function matchProduct(text: string) {
  const t = text.toLowerCase();
  return productById(t) ?? PRODUCTS.find((p) => p.words.some((w) => t.includes(w)) || t.includes(p.name.toLowerCase()));
}

export function matchKind(text: string): WorldKind | undefined {
  const t = text.toLowerCase();
  if (worldKind(t)) return t as WorldKind;
  const hits = WORLD_KINDS.flatMap((k) => k.words.filter((w) => t.includes(w)).map((w) => ({ k, len: w.length })));
  hits.sort((a, b) => b.len - a.len);
  return hits[0]?.k.id;
}

export function createTools(store: Store, scene: { current: SceneApi | null }) {
  const activate = (id: ModuleId, by: string, why?: string) => {
    if (store.get().active.includes(id)) return;
    store.update((s) => ({ active: [...s.active, id] }));
    if (why) store.link(by === "me" ? "you" : by, id, why);
  };

  const note = (text: string, by: string, auto = true) =>
    store.update((s) => ({ notes: [...s.notes, { id: uid("n"), text, at: Date.now(), by, shared: true, auto }] }));

  const care = (text: string, from: "me" | "caregiver" | "cal", kind?: "ok" | "call" | "help" | "message" | "photo" | "approval", image?: string) =>
    store.update((s) => ({ care: { ...s.care, thread: [...s.care.thread, { id: uid("c"), from, text, at: Date.now(), kind, image }] } }));

  const caregiverReply = (kind: string | undefined) => {
    if (!store.get().care.demoReplies) return;
    const name = store.get().care.name;
    const replies: Record<string, string> = {
      ok: "So glad to hear it! Love you ❤️",
      call: "I'll call you this afternoon at 4 📞",
      help: "I'm calling you right now. Stay where you are, I'm on my way.",
      photo: "That garden is beautiful! Can't wait to sit there with you 🌷",
      approval: "Approved, enjoy!",
      message: "Got it, thanks for letting me know 😊",
    };
    setTimeout(() => {
      care(replies[kind ?? "message"] ?? replies.message, "caregiver");
      store.toast("💬", `${name}: ${replies[kind ?? "message"] ?? replies.message}`, "good");
    }, 2600 + Math.random() * 1800);
  };

  const freeSpot = (kind: WorldKind): { x: number; z: number } => {
    const objs = store.get().world;
    const spacing = kind === "waterair" ? 5.2 : kind === "pond" || kind === "cabin" || kind === "fountain" || kind === "trampoline" ? 3.4 : 2.2;
    for (let i = 0; i < 80; i++) {
      const a = Math.random() * Math.PI * 2;
      const d = 4 + Math.random() * 13;
      const x = Math.cos(a) * d;
      const z = Math.sin(a) * d;
      if (RESERVED.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + spacing * 0.4)) continue;
      if (objs.some((o) => Math.hypot(o.x - x, o.z - z) < spacing)) continue;
      return { x, z };
    }
    const a = Math.random() * Math.PI * 2;
    return { x: Math.cos(a) * 15, z: Math.sin(a) * 15 };
  };

  const addObject = (kind: WorldKind, by: string, at?: { x: number; z: number }, color?: string, variant?: string) => {
    const p = at ?? freeSpot(kind);
    const o: WorldObject = { id: uid("w"), kind, x: p.x, z: p.z, r: Math.random() * Math.PI * 2, by, at: Date.now(), color, ...(variant ? { variant } : {}) };
    store.update((s) => ({ world: [...s.world, o] }));
    return o;
  };

  const approvalsOn = () => store.get().goals.includes("approve");

  const setOrder = (id: string, patch: Partial<Order>) =>
    store.update((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));

  const brew = (order: Order) => {
    setOrder(order.id, { status: "preparing" });
    setTimeout(() => setOrder(order.id, { status: "ready" }), 3500);
    setTimeout(() => {
      setOrder(order.id, { status: "delivered" });
      const cups = store.get().world.filter((o) => o.kind === "cup");
      if (cups.length >= 3) store.update((s) => ({ world: s.world.filter((o) => o.id !== cups[0].id) }));
      const slot = store.get().world.filter((o) => o.kind === "cup").length;
      const offsets = [{ x: -0.35, z: 0.05 }, { x: 0.38, z: -0.2 }, { x: 0.05, z: 0.42 }];
      const o = addObject("cup", "bea", { x: TABLE.x + offsets[slot % 3].x, z: TABLE.z + offsets[slot % 3].z }, order.color);
      if (store.get().active.includes("world")) {
        store.link("cafe", "world", "Tall cup on the patio table");
        scene.current?.focus(o.x, o.z);
      }
      store.update((s) => ({ cups: { ...s.cups, log: [...s.cups.log, Date.now()] } }));
      store.link("cafe", "counter", "+1 cup");
      note(`Enjoyed a ${order.title}.`, "bea");
      store.toast("🥤", `Your ${order.title} is on the patio table. Enjoy!`, "good");
    }, 6500);
  };

  const fulfil = (order: Order) => {
    if (order.kind === "drink") return brew(order);
    const bot = productById(order.ref)?.bot;
    if (bot) {
      // A caretaker bot joins the garden right away, one for each bought, and goes to work where it's set down.
      setOrder(order.id, { status: "delivered" });
      let last: WorldObject | undefined;
      for (let i = 0; i < order.qty; i++) last = addObject("bot", "bea", undefined, undefined, bot);
      note(`${order.qty > 1 ? `${order.qty} × ` : ""}${order.title} joined the garden crew (${money(order.price * order.qty)}).`, "bea");
      store.link("shop", "world", `${order.icon} Bot joined the garden`);
      if (last && store.get().active.includes("world")) setTimeout(() => scene.current?.focus(last!.x, last!.z), 300);
      store.toast(order.icon, `${order.title} is in the garden and at work.`, "good");
      return;
    }
    setOrder(order.id, { status: "ordered" });
    note(`Ordered ${order.qty} × ${order.title} (${money(order.price * order.qty)}).`, "bea");
    store.toast(order.icon, `${order.title} ordered. It should arrive in 2 days.`, "good");
  };

  const place = (order: Order, by: string) => {
    store.update((s) => ({ orders: [...s.orders, order] }));
    const needs = approvalsOn() && order.price > 0;
    if (needs) {
      activate("caregiver", by);
      care(`Approval requested: ${order.qty > 1 ? `${order.qty} × ` : ""}${order.title} (${money(order.price * order.qty)})`, "cal", "approval");
      store.link(order.kind === "drink" ? "cafe" : "shop", "caregiver", "Asked for approval");
      if (store.get().care.demoReplies) setTimeout(() => decide(order.id, true, "caregiver"), 4200);
      return `${order.title} is waiting for ${store.get().care.name}'s approval.`;
    }
    fulfil(order);
    return order.kind === "drink" ? `${order.title} is being made now. It'll be on your patio table in a moment.` : `${order.title} is ordered.`;
  };

  const decide = (id: string, yes: boolean, by: string) => {
    const order = store.get().orders.find((o) => o.id === id);
    if (!order || order.status !== "awaiting") return "That order isn't waiting for approval.";
    if (!yes) {
      setOrder(id, { status: "declined" });
      care(`Declined: ${order.title}`, "caregiver", "message");
      store.toast("🙅", `${order.title} was declined.`, "warn");
      return `Declined ${order.title}.`;
    }
    care(`Approved: ${order.title} ✅`, "caregiver", "message");
    store.link("caregiver", order.kind === "drink" ? "cafe" : "shop", "Approved");
    fulfil(order);
    return `Approved ${order.title}.`;
  };

  const snapshot = async (caption: string, by: string, share: boolean) => {
    if (!store.get().active.includes("world")) {
      activate("world", by, "Opened for a picture");
      await new Promise((r) => setTimeout(r, 1400));
    }
    const src = scene.current?.snapshot();
    if (!src) return "The world isn't ready for a picture yet. Try again in a moment.";
    const m = { id: uid("m"), src, at: Date.now(), caption: caption || `My ${THEMES[store.get().season].name.toLowerCase()} garden`, shared: share };
    store.update((s) => ({ moments: [...s.moments.slice(-7), m] }));
    activate("moments", by);
    store.link("world", "moments", "New picture");
    if (share) {
      care(m.caption, "me", "photo", src);
      store.link("moments", "caregiver", "Shared a picture");
      caregiverReply("photo");
    }
    store.toast("📸", share ? `Picture sent to ${store.get().care.name}.` : "Picture saved to Moments.", "good");
    return share ? `Took a picture and sent it to ${store.get().care.name}.` : "Took a picture of your world.";
  };

  const defs: ToolDef[] = [
    {
      name: "worldseasons_set_season", title: "Change the season", icon: "🍂", module: "world",
      description: "Change the season of the kiosk and its 3D world: colors, trees, weather and suggested drinks.",
      inputSchema: { type: "object", properties: { season: { type: "string", enum: [...SEASONS] } }, required: ["season"] },
      run(args) {
        const raw = str(args.season).toLowerCase().replace("autumn", "fall");
        const season = SEASONS.find((s) => s === raw);
        if (!season) return `Seasons are ${SEASONS.join(", ")}.`;
        store.update(() => ({ season }));
        store.link("season", "world", `${THEMES[season].icon} ${THEMES[season].name}`);
        return `It's ${THEMES[season].name.toLowerCase()} now. ${THEMES[season].tagline}.`;
      },
    },
    {
      name: "worldseasons_toggle_plugin", title: "Show or hide a plugin", icon: "🧩", module: "tools",
      description: `Turn one of the kiosk's plugins on or off. Plugins: ${MODULES.map((m) => `${m.id} (${m.name})`).join(", ")}.`,
      inputSchema: { type: "object", properties: { plugin: { type: "string", enum: MODULES.map((m) => m.id) }, on: { type: "boolean" } }, required: ["plugin"] },
      run(args, by) {
        const m = moduleById(str(args.plugin)) ?? MODULES.find((x) => x.name.toLowerCase() === str(args.plugin).toLowerCase());
        if (!m) return "I don't know that plugin.";
        const on = args.on !== false;
        store.update((s) => ({ active: on ? (s.active.includes(m.id) ? s.active : [...s.active, m.id]) : s.active.filter((x) => x !== m.id) }));
        if (on) store.setLive(() => ({ focus: m.id }));
        return `${m.name} is ${on ? "open" : "closed"}${by !== "me" ? ` (by ${who(by)})` : ""}.`;
      },
    },
    {
      name: "worldseasons_select_goal", title: "Choose a goal", icon: "🎯", module: "projects",
      description: `Select or clear one of the person's goals; selecting opens the plugins it needs. Goals: ${GOALS.map((g) => `${g.id} (${g.name})`).join(", ")}.`,
      inputSchema: { type: "object", properties: { goal: { type: "string", enum: GOALS.map((g) => g.id) }, on: { type: "boolean" } }, required: ["goal"] },
      run(args, by) {
        const g = GOALS.find((x) => x.id === str(args.goal));
        if (!g) return "I don't know that goal.";
        const on = args.on !== false;
        store.update((s) => ({
          goals: on ? (s.goals.includes(g.id) ? s.goals : [...s.goals, g.id]) : s.goals.filter((x) => x !== g.id),
          settings: g.id === "large" ? { ...s.settings, textScale: on ? 1.22 : 1, rate: on ? 0.85 : 1 }
            : g.id === "voice" ? { ...s.settings, handsFree: on, speak: on || s.settings.speak } : s.settings,
        }));
        if (on) for (const m of g.modules) activate(m, by, `For “${g.name}”`);
        return on ? `Goal set: ${g.name}.` : `Cleared the goal ${g.name}.`;
      },
    },
    {
      name: "worldseasons_add_to_world", title: "Add to the 3D world", icon: "🌳", module: "world",
      description: `Add things to the person's 3D garden. Kinds: ${WORLD_KINDS.map((k) => k.id).join(", ")}. count is 1–6.`,
      inputSchema: { type: "object", properties: { kind: { type: "string", enum: WORLD_KINDS.map((k) => k.id) }, count: { type: "number", minimum: 1, maximum: 6 } }, required: ["kind"] },
      run(args, by) {
        const kind = matchKind(str(args.kind));
        if (!kind) return `I can add ${WORLD_KINDS.map((k) => k.name.toLowerCase()).join(", ")}.`;
        const n = Math.max(1, Math.min(6, Math.round(num(args.count, 1))));
        activate("world", by, "Building");
        let last: WorldObject | undefined;
        // A bot can be named by its animal ("add a heron bot"); a tortoise planter otherwise.
        const animal = kind === "bot" ? BOT_ANIMALS.find((a) => str(args.kind).toLowerCase().includes(a)) ?? "tortoise" : undefined;
        for (let i = 0; i < n; i++) last = addObject(kind, by, undefined, undefined, animal);
        if (last) setTimeout(() => scene.current?.focus(last!.x, last!.z), 120);
        const k = worldKind(kind)!;
        store.link("world", "projects", `${k.icon} +${n}`);
        return `Added ${n === 1 ? "a" : n} ${k.name.toLowerCase()}${n > 1 && !k.name.endsWith("s") ? "s" : ""} to your world.`;
      },
    },
    {
      name: "worldseasons_clear_world", title: "Clear the world", icon: "🧹", module: "world",
      description: "Remove everything that was added to the 3D world.",
      inputSchema: { type: "object", properties: {} },
      run() {
        store.update(() => ({ world: [] }));
        return "The garden is clear and ready for something new.";
      },
    },
    {
      name: "worldseasons_order_drink", title: "Order a drink", icon: "🥤", module: "cafe",
      description: `Order a drink, served in a tall cup on the patio table of the 3D world. Drinks: ${DRINKS.map((d) => `${d.id} (${d.name})`).join(", ")}.`,
      inputSchema: {
        type: "object",
        properties: {
          drink: { type: "string", description: "A drink id or name" },
          temperature: { type: "string", enum: ["hot", "iced"] },
          size: { type: "string", enum: ["short", "tall", "grande"], description: "Defaults to tall" },
          milk: { type: "string", enum: ["none", "whole", "oat", "almond"] },
          sweetness: { type: "number", minimum: 0, maximum: 3 },
          decaf: { type: "boolean" },
        },
        required: ["drink"],
      },
      run(args, by) {
        const season = store.get().season;
        const d = drinkById(str(args.drink)) ?? matchDrink(str(args.drink), season);
        const asked = str(args.temperature) as "hot" | "iced";
        const temp = d.temps.includes(asked) ? asked : d.temps[0];
        const size = ["short", "tall", "grande"].includes(str(args.size)) ? str(args.size) : "tall";
        const milk = str(args.milk);
        const sweet = Math.round(num(args.sweetness, 2));
        const extras = [milk && milk !== "none" ? `${milk} milk` : "", args.decaf === true ? "decaf" : "", ["no sugar", "lightly sweet", "", "extra sweet"][sweet] ?? ""].filter(Boolean);
        const title = `${size[0].toUpperCase()}${size.slice(1)} ${temp === "iced" && !d.name.startsWith("Iced") && d.temps.length > 1 ? "Iced " : ""}${d.name}`;
        activate("cafe", by, "Drink order");
        return place({
          id: uid("o"), kind: "drink", ref: d.id, title, detail: extras.join(", "), icon: d.icon,
          price: d.price + (size === "grande" ? 0.5 : size === "short" ? -0.4 : 0) * (d.price > 0 ? 1 : 0), qty: 1, color: d.color,
          status: "awaiting", by, at: Date.now(),
        }, by);
      },
    },
    {
      name: "worldseasons_order_product", title: "Order a product", icon: "🛍️", module: "shop",
      description: `Order an everyday product; the caregiver approves it when that goal is on. Products: ${PRODUCTS.map((p) => `${p.id} (${p.name})`).join(", ")}.`,
      inputSchema: { type: "object", properties: { product: { type: "string" }, quantity: { type: "number", minimum: 1, maximum: 6 } }, required: ["product"] },
      run(args, by) {
        const p = matchProduct(str(args.product));
        if (!p) return `I can order ${PRODUCTS.map((x) => x.name.toLowerCase()).join(", ")}.`;
        const qty = Math.max(1, Math.min(6, Math.round(num(args.quantity, 1))));
        activate("shop", by, "Product order");
        return place({ id: uid("o"), kind: "product", ref: p.id, title: p.name, detail: "", icon: p.icon, price: p.price, qty, status: "awaiting", by, at: Date.now() }, by);
      },
    },
    {
      name: "worldseasons_decide_order", title: "Approve or decline an order", icon: "✅", module: "caregiver",
      description: "The caregiver approves or declines an order that is waiting for approval.",
      inputSchema: { type: "object", properties: { order: { type: "string" }, approve: { type: "boolean" } }, required: ["order", "approve"] },
      run(args, by) {
        return decide(str(args.order), args.approve === true, by);
      },
    },
    {
      name: "worldseasons_message_caregiver", title: "Message the caregiver", icon: "💬", module: "caregiver",
      description: "Send the caregiver a message. kind is ok (doing well), call (please call me), help (needs help now) or message.",
      inputSchema: { type: "object", properties: { text: { type: "string" }, kind: { type: "string", enum: ["ok", "call", "help", "message"] } }, required: ["text"] },
      run(args, by) {
        const kind = (["ok", "call", "help", "message"].includes(str(args.kind)) ? str(args.kind) : "message") as "ok" | "call" | "help" | "message";
        const text = str(args.text) || { ok: "I'm doing well today 😊", call: "Could you give me a call? 📞", help: "I need help, please come or call 🆘", message: "Hello!" }[kind];
        activate("caregiver", by, "Message");
        care(text, by === "me" ? "me" : "cal", kind);
        if (kind === "help") {
          note(`Asked for help: “${text}”`, "cal");
          store.toast("🆘", `${store.get().care.name} has been alerted.`, "warn");
        }
        store.link(by === "me" ? "you" : by, "caregiver", kind === "help" ? "Help!" : kind === "call" ? "Call me" : "Message");
        caregiverReply(kind);
        return `Sent to ${store.get().care.name}: “${text}”`;
      },
    },
    {
      name: "worldseasons_add_note", title: "Write a care note", icon: "📝", module: "notes",
      description: "Write a care note the caregiver can read.",
      inputSchema: { type: "object", properties: { text: { type: "string" } }, required: ["text"] },
      run(args, by) {
        const text = str(args.text);
        if (!text) return "What should the note say?";
        activate("notes", by, "Note");
        note(text, by, false);
        store.link(by === "me" ? "you" : by, "notes", "New note");
        return `Noted: “${text}”`;
      },
    },
    {
      name: "worldseasons_log_cup", title: "Count a cup", icon: "💧", module: "counter",
      description: "Count cups of water or other drinks the person finished.",
      inputSchema: { type: "object", properties: { count: { type: "number", minimum: -3, maximum: 4 } } },
      run(args, by) {
        const n = Math.round(num(args.count, 1));
        activate("counter", by);
        store.update((s) => ({ cups: { ...s.cups, log: n >= 0 ? [...s.cups.log, ...Array.from({ length: n }, () => Date.now())] : s.cups.log.slice(0, Math.max(0, s.cups.log.length + n)) } }));
        store.link("counter", "vizz", n >= 0 ? `+${n}` : `${n}`);
        const today = todayCups(store.get().cups.log);
        const goal = store.get().cups.goal;
        return today >= goal ? `That's ${today} cups today. You reached your goal! 🎉` : `That's ${today} of ${goal} cups today.`;
      },
    },
    {
      name: "worldseasons_check_in", title: "Daily check-in", icon: "🙂", module: "caregiver",
      description: "Record how the person feels (great, good, okay, tired, sad, lonely, in pain) and let the caregiver know.",
      inputSchema: { type: "object", properties: { mood: { type: "string" } }, required: ["mood"] },
      run(args, by) {
        const mood = str(args.mood).toLowerCase() || "okay";
        const score = /great|wonderful|excellent|happy/.test(mood) ? 5 : /good|fine|well/.test(mood) ? 4 : /ok|alright|so-so/.test(mood) ? 3 : /tired|sleepy|bored/.test(mood) ? 2 : 1;
        store.update((s) => ({ moods: [...s.moods.slice(-40), { at: Date.now(), mood, score }] }));
        care(`Check-in: feeling ${mood}`, by === "me" ? "me" : "cal", score >= 3 ? "ok" : "message");
        store.link("caregiver", "vizz", `Mood ${["", "😔", "😴", "🙂", "😊", "😄"][score]}`);
        caregiverReply(score >= 3 ? "ok" : "message");
        return score >= 3 ? `Wonderful. I let ${store.get().care.name} know you're feeling ${mood}.` : `Thank you for telling me. I let ${store.get().care.name} know you're feeling ${mood}.`;
      },
    },
    {
      name: "worldseasons_take_picture", title: "Take a picture of the world", icon: "📸", module: "moments",
      description: "Take a picture of the 3D world for Moments; share sends it to the caregiver.",
      inputSchema: { type: "object", properties: { caption: { type: "string" }, share: { type: "boolean" } } },
      run(args, by) {
        return snapshot(str(args.caption), by, args.share === true);
      },
    },
    {
      name: "worldseasons_status", title: "Read the kiosk", icon: "🔎", module: "tools",
      description: "Read what the kiosk shows now: season, open plugins, goals, world, orders, cups and the latest caregiver messages.",
      inputSchema: { type: "object", properties: {} },
      run() {
        return JSON.stringify(summary(store));
      },
    },
  ];

  const byName = new Map(defs.map((d) => [d.name, d]));

  /** Runs a tool for the person, a crew agent, the caregiver or a Buzz agent, and keeps it in the Tool Bench log. */
  async function run(name: string, args: Record<string, unknown>, by: string): Promise<string> {
    const full = name.startsWith("worldseasons_") ? name : `worldseasons_${name}`;
    const def = byName.get(full);
    let ok = true;
    let result: string;
    if (!def) {
      ok = false;
      result = `There's no tool named ${name}.`;
    } else if (by !== "me" && by !== "caregiver" && store.get().allowed[full] === false) {
      ok = false;
      result = `${def.title} is turned off for agents in Enable Agents.`;
    } else {
      try {
        result = await def.run(args ?? {}, by);
      } catch (err) {
        ok = false;
        result = err instanceof Error ? err.message : String(err);
      }
    }
    if (by !== "me") store.update((s) => ({ toolLog: [...s.toolLog.slice(-59), { id: uid("x"), tool: full, args, by, at: Date.now(), ok, result }] }));
    return result;
  }

  return { defs, run, decide, snapshot, addObject };
}

export type Tools = ReturnType<typeof createTools>;

export function todayCups(log: readonly number[]) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return log.filter((t) => t >= start.getTime()).length;
}

export function summary(store: Store) {
  const s = store.get();
  return {
    season: s.season,
    plugins: s.active,
    goals: s.goals,
    world: Object.entries(s.world.reduce<Record<string, number>>((acc, o) => ((acc[o.kind] = (acc[o.kind] ?? 0) + 1), acc), {})).map(([k, n]) => `${n} ${k}`),
    orders: s.orders.slice(-5).map((o) => `${o.title}: ${o.status}`),
    cupsToday: todayCups(s.cups.log),
    cupGoal: s.cups.goal,
    caregiver: `${s.care.name} (${s.care.relation})`,
    lastCaregiverMessages: s.care.thread.slice(-3).map((m) => `${m.from}: ${m.text}`),
    latestMood: s.moods.at(-1)?.mood,
  };
}
