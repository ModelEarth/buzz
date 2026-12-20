import { React } from "./react";
import { DiagnosticsCard } from "./diagnostics";
import { CREW, DRINKS, GOALS, MODULES, PRODUCTS, WORLD_KINDS, agentById, drinkById, moduleById, type ModuleId } from "./catalog";
import type { CardProps } from "./deps";
import { THEMES } from "./seasons";
import { uid, type Live, type Order, type State } from "./store";
import { todayCups } from "./tools";
import { listen } from "./voice";
import { VizzCard } from "./vizz";
import { personaOf } from "./pos";

export const time = (at: number) => new Date(at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const money = (n: number) => (n === 0 ? "Free" : `$${n.toFixed(2)}`);
const whoName = (by: string, s: State) =>
  by === "me" ? "You" : by === "caregiver" ? s.care.name : by.startsWith("buzz:") ? by.slice(5) : agentById(by)?.name ?? by;

/** A microphone drawn in the text color, in place of the 🎙️ emoji. */
export function MicIcon({ size = 18 }: { size?: number }) {
  return (
    <svg className="ws-mic-icon" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
    </svg>
  );
}

export function Card(props: { id: ModuleId; focus: boolean; onClose(): void; extra?: React.ReactNode; children: React.ReactNode }) {
  const m = moduleById(props.id)!;
  const ref = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    if (props.focus) ref.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [props.focus]);
  return (
    <section ref={ref} className="ws-card ws-glass" data-focus={props.focus} aria-label={m.name}>
      <header className="ws-card-head">
        <span className="ws-check-icon" aria-hidden="true">{m.icon}</span>
        <div>
          <h3>{m.title ?? m.name}</h3>
          <small>{m.blurb}</small>
        </div>
        {props.extra}
        <button className="ws-x ws-card-x" type="button" aria-label={`Close ${m.name}`} onClick={props.onClose}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true"><path d="M5.5 5.5l13 13M18.5 5.5l-13 13" /></svg>
        </button>
      </header>
      {props.children}
    </section>
  );
}

export function TallCup(props: { color: string; fill?: number; iced?: boolean; straw?: boolean; width?: number }) {
  const f = Math.max(0, Math.min(1, props.fill ?? 1));
  const top = 30 + (1 - f) * 150;
  const id = React.useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 120 200" width={props.width} aria-hidden="true">
      <defs>
        <clipPath id={`cup${id}`}><path d="M22 28 L98 28 L88 192 L32 192 Z" /></clipPath>
        <linearGradient id={`liq${id}`} x1="0" x2="1">
          <stop offset="0" stopColor={props.color} stopOpacity=".85" />
          <stop offset=".5" stopColor={props.color} />
          <stop offset="1" stopColor={props.color} stopOpacity=".8" />
        </linearGradient>
      </defs>
      {props.straw !== false && <rect x="66" y="0" width="7" height="60" rx="3" fill="var(--ws-accent-2)" transform="rotate(10 70 30)" />}
      <path d="M22 28 L98 28 L88 192 L32 192 Z" fill="rgba(255,255,255,.75)" stroke="rgba(0,0,0,.12)" strokeWidth="2" />
      <g clipPath={`url(#cup${id})`}>
        <rect x="0" y={top} width="120" height="200" fill={`url(#liq${id})`} style={{ transition: "y .8s cubic-bezier(.3,1.4,.5,1)" }} />
        {props.iced && f > 0.2 && [0, 1, 2].map((i) => <rect key={i} x={40 + i * 14} y={top + 12 + i * 16} width="16" height="16" rx="3" fill="rgba(255,255,255,.55)" transform={`rotate(${i * 20 - 15} ${48 + i * 14} ${top + 20 + i * 16})`} />)}
        <path d={`M20 ${top} q 15 -6 30 0 t 30 0 t 30 0`} fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3" />
      </g>
      <rect x="30" y="92" width="60" height="44" rx="4" fill={props.color} opacity=".22" />
      <rect x="16" y="20" width="88" height="12" rx="6" fill="white" stroke="rgba(0,0,0,.12)" strokeWidth="2" />
    </svg>
  );
}

// ---------- World Builder ----------

export function WorldCard({ s, live, d }: CardProps) {
  const counts = s.world.reduce<Record<string, number>>((a, o) => ((a[o.kind] = (a[o.kind] ?? 0) + 1), a), {});
  const kinds = WORLD_KINDS.filter((k) => !k.seasons || k.seasons.includes(s.season));
  const surprise = async () => {
    const pool = kinds.filter((k) => k.id !== "cabin" && k.id !== "waterair");
    for (let i = 0; i < 3; i++) {
      const k = pool[Math.floor(Math.random() * pool.length)];
      await d.tools.run("add_to_world", { kind: k.id }, "juniper");
      await new Promise((r) => setTimeout(r, 450));
    }
    d.store.update((st) => ({ chat: [...st.chat, { id: uid("a"), from: "juniper", text: `I added a few ${THEMES[st.season].name.toLowerCase()} touches. Drag the world to look around!`, at: Date.now() }] }));
  };
  return (
    <>
      <p className="ws-muted" style={{ margin: "0 0 10px" }}>
        {live.placing ? `Tap the ground in your world to place the ${WORLD_KINDS.find((k) => k.id === live.placing)?.name.toLowerCase()}. Hold ⌘ while tapping to place more than one.` : "Choose something, then tap the ground to place it. Double-click anything in your garden to move or turn it."}
      </p>
      <div className="ws-grid">
        {kinds.map((k) => (
          <button key={k.id} type="button" className="ws-tile" aria-pressed={live.placing === k.id} onClick={() => d.store.setLive((l) => ({ placing: l.placing === k.id ? null : k.id }))}>
            <span>{k.icon}</span>
            {k.name}
            {counts[k.id] ? <em>{counts[k.id]} placed</em> : null}
          </button>
        ))}
      </div>
      <div className="ws-row" style={{ marginTop: 12 }}>
        {/* WorldSeasons Spring: from an episode back to the garden; in the garden it just closes the panel. */}
        {d.spring && <button type="button" className="ws-btn" data-variant="soft" onClick={() => d.garden.current?.()}>🏡 View Garden</button>}
        <button type="button" className="ws-btn" data-variant="alt" onClick={surprise}>✨ Surprise me</button>
        <button type="button" className="ws-btn" data-variant="soft" onClick={() => d.tools.run("take_picture", {}, "me")}>📸 Picture</button>
        <button type="button" className="ws-btn" data-variant="soft" aria-pressed={s.settings.tour} onClick={() => d.store.update((st) => ({ settings: { ...st.settings, tour: !st.settings.tour } }))}>
          {s.settings.tour ? "⏸ Stop turning" : "🔄 Slowly turn"}
        </button>
        {s.world.length > 0 && <button type="button" className="ws-btn" data-variant="soft" data-size="sm" onClick={() => d.tools.run("clear_world", {}, "me")}>Clear</button>}
      </div>
    </>
  );
}

// ---------- Café ----------

const STATUS: Record<Order["status"], { label: string; tone?: string; step: number }> = {
  awaiting: { label: "Waiting for approval", tone: "warn", step: 0 },
  preparing: { label: "Being made", step: 1 },
  ready: { label: "Ready", step: 2 },
  delivered: { label: "On your patio table", tone: "good", step: 4 },
  ordered: { label: "Ordered", tone: "good", step: 4 },
  declined: { label: "Declined", tone: "bad", step: 0 },
};

function OrderRow({ o, s }: { o: Order; s: State }) {
  const st = STATUS[o.status];
  return (
    <li className="ws-item" style={{ gridTemplateColumns: "auto 1fr" }}>
      <span style={{ fontSize: 28 }}>{o.icon}</span>
      <div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
          <b>{o.qty > 1 ? `${o.qty} × ` : ""}{o.title}</b>
          <span className="ws-badge" data-tone={st.tone}>{st.label}</span>
        </div>
        <small>{[o.detail, money(o.price * o.qty), `by ${whoName(o.by, s)}`, time(o.at)].filter(Boolean).join(" · ")}</small>
        {o.kind === "drink" && o.status !== "declined" && (
          <div className="ws-steps" aria-label={st.label}>
            {[0, 1, 2, 3].map((i) => <i key={i} data-on={i < st.step || st.step === 4} data-now={i === st.step && st.step < 4 && o.status !== "awaiting"} />)}
          </div>
        )}
      </div>
    </li>
  );
}

export function CafeCard({ s, d }: CardProps) {
  const specials = DRINKS.filter((x) => x.seasons?.includes(s.season));
  const [pick, setPick] = React.useState(specials[0]?.id ?? DRINKS[0].id);
  const drink = drinkById(pick) ?? DRINKS[0];
  const [temp, setTemp] = React.useState<"hot" | "iced">(drink.temps[0]);
  const [size, setSize] = React.useState("tall");
  const [milk, setMilk] = React.useState("none");
  const [sweet, setSweet] = React.useState(2);
  const [decaf, setDecaf] = React.useState(false);
  React.useEffect(() => { if (!drink.temps.includes(temp)) setTemp(drink.temps[0]); }, [pick]);
  const orders = s.orders.filter((o) => o.kind === "drink").slice(-3).reverse();
  return (
    <>
      <div className="ws-sub" style={{ marginTop: 0 }}>{THEMES[s.season].icon} {THEMES[s.season].name} specials</div>
      <div className="ws-grid">
        {[...specials, ...DRINKS.filter((x) => !x.seasons?.includes(s.season))].slice(0, 8).map((x) => (
          <button key={x.id} type="button" className="ws-tile" aria-pressed={pick === x.id} onClick={() => setPick(x.id)}>
            <span>{x.icon}</span>{x.name}<em>{money(x.price)}</em>
          </button>
        ))}
      </div>
      <div className="ws-drink">
        <TallCup color={drink.color} iced={temp === "iced"} fill={size === "short" ? 0.62 : size === "grande" ? 0.96 : 0.82} width={90} />
        <div className="ws-opts">
          <b style={{ fontSize: "1.1em" }}>{size[0].toUpperCase() + size.slice(1)} {temp === "iced" && drink.temps.length > 1 ? "Iced " : ""}{drink.name}</b>
          <div className="ws-row">
            {drink.temps.map((t) => <button key={t} type="button" className="ws-chip" aria-pressed={temp === t} onClick={() => setTemp(t)}>{t === "hot" ? "🔥 Hot" : "🧊 Iced"}</button>)}
            {["short", "tall", "grande"].map((z) => <button key={z} type="button" className="ws-chip" aria-pressed={size === z} onClick={() => setSize(z)}>{z === "tall" ? "🥤 Tall" : z[0].toUpperCase() + z.slice(1)}</button>)}
          </div>
          <div className="ws-row">
            {["none", "whole", "oat", "almond"].map((m) => <button key={m} type="button" className="ws-chip" aria-pressed={milk === m} onClick={() => setMilk(m)}>{m === "none" ? "No milk" : `${m[0].toUpperCase()}${m.slice(1)}`}</button>)}
          </div>
          <div className="ws-row">
            <span className="ws-muted">Sweet</span>
            <div className="ws-sweet" role="group" aria-label="Sweetness">
              {[0, 1, 2, 3].map((n) => <button key={n} type="button" aria-label={`${n} sugar`} aria-pressed={sweet === n} onClick={() => setSweet(n)}>{n === 0 ? "∅" : "🍯".repeat(1)}</button>)}
            </div>
            <button type="button" className="ws-chip" aria-pressed={decaf} onClick={() => setDecaf(!decaf)}>Decaf</button>
          </div>
        </div>
      </div>
      <button type="button" className="ws-btn" data-block="true" onClick={() => d.tools.run("order_drink", { drink: pick, temperature: temp, size, milk, sweetness: sweet, decaf }, "me")}>
        Order {money(drink.price)} {s.goals.includes("approve") && drink.price > 0 ? `· ${s.care.name} approves` : ""}
      </button>
      {orders.length > 0 && <ul className="ws-items" style={{ marginTop: 12 }}>{orders.map((o) => <OrderRow key={o.id} o={o} s={s} />)}</ul>}
    </>
  );
}

// ---------- Shop ----------

/** Shop items, this season's first. */
const shopList = (s: State) => {
  const bySeason = [...PRODUCTS.filter((p) => p.seasons?.includes(s.season)), ...PRODUCTS.filter((p) => !p.seasons?.includes(s.season))];
  // The Garden Store leads with plants, tools and caretaker bots; CareCraft with everyday things.
  return personaOf(s) === "store" ? [...bySeason.filter((p) => p.garden), ...bySeason.filter((p) => !p.garden)] : [...bySeason.filter((p) => !p.bot), ...bySeason.filter((p) => p.bot)];
};
const inSeason = (p: (typeof PRODUCTS)[number], s: State) => (p.seasons?.includes(s.season) ? " · in season" : "");
type ShopLive = Live["shop"];
const setShop = (d: CardProps["d"], patch: Partial<ShopLive>) => d.store.setLive((l) => ({ shop: { ...l.shop, ...patch } }));

const SHOP_VIEWS = [
  { id: "grid", label: "Grid", path: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" },
  { id: "rows", label: "Rows", path: "M4 4.5h5.5V10H4zM12.5 6h7.5M12.5 8.5h5M4 14h5.5v5.5H4zM12.5 15.5h7.5M12.5 18h5" },
  { id: "photo", label: "Full screen", path: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" },
] as const;

export function ShopCard({ s, live, d }: CardProps) {
  const { view, cart } = live.shop;
  const add = (id: string) => setShop(d, { cart: { ...cart, [id]: (cart[id] ?? 0) + 1 } });
  const list = shopList(s);
  const items = Object.entries(cart).filter(([, n]) => n > 0);
  const total = items.reduce((t, [id, n]) => t + (PRODUCTS.find((p) => p.id === id)?.price ?? 0) * n, 0);
  const checkout = async () => {
    for (const [id, n] of items) await d.tools.run("order_product", { product: id, quantity: n }, "me");
    setShop(d, { cart: {} });
  };
  const orders = s.orders.filter((o) => o.kind === "product").slice(-4).reverse();
  return (
    <>
      <div className="ws-views" role="group" aria-label="Layout">
        {SHOP_VIEWS.map((v) => (
          <button key={v.id} type="button" aria-pressed={view === v.id} aria-label={v.label} title={v.label} onClick={() => setShop(d, v.id === "photo" ? { view: v.id, back: view === "photo" ? live.shop.back : view } : { view: v.id })}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={v.path} /></svg>
          </button>
        ))}
      </div>
      {view === "rows" ? (
        <ul className="ws-prod-rows">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" className="ws-prod-row" aria-pressed={!!cart[p.id]} onClick={() => add(p.id)}>
                <span className="ws-prod-pic" aria-hidden="true">{p.icon}</span>
                <span className="ws-prod-text">
                  <b>{p.name}</b>
                  <small>{money(p.price)}{inSeason(p, s)}</small>
                  <em>{cart[p.id] ? `${cart[p.id]} in cart` : "Tap to add to cart"}</em>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="ws-grid">
          {list.slice(0, 9).map((p) => (
            <button key={p.id} type="button" className="ws-tile" aria-pressed={!!cart[p.id]} onClick={() => add(p.id)}>
              <span>{p.icon}</span>{p.name}<em>{cart[p.id] ? `${cart[p.id]} in cart` : money(p.price)}</em>
            </button>
          ))}
        </div>
      )}
      {items.length > 0 && (
        <div className="ws-row" style={{ marginTop: 12, justifyContent: "space-between" }}>
          <span><b>{items.reduce((n, [, q]) => n + q, 0)} items</b> · {money(total)}</span>
          <div className="ws-row">
            <button type="button" className="ws-btn" data-variant="soft" data-size="sm" onClick={() => setShop(d, { cart: {} })}>Empty</button>
            <button type="button" className="ws-btn" onClick={checkout}>{s.goals.includes("approve") ? `Ask ${s.care.name}` : "Order"}</button>
          </div>
        </div>
      )}
      {orders.length > 0 && <ul className="ws-items" style={{ marginTop: 12 }}>{orders.map((o) => <OrderRow key={o.id} o={o} s={s} />)}</ul>}
      <p className="ws-muted" style={{ marginBottom: 0 }}>Orders here are requests: nothing is charged from the kiosk.</p>
    </>
  );
}

/** The Shop card's third layout: one item at a time over the whole kiosk, with arrows and a count between them. */
export function ShopPhoto({ s, live, d }: CardProps) {
  const list = shopList(s);
  const n = list.length;
  const i = ((live.shop.index % n) + n) % n;
  const p = list[i];
  const inCart = live.shop.cart[p.id] ?? 0;
  const go = (step: number) => setShop(d, { index: (i + step + n) % n });
  const close = () => setShop(d, { view: live.shop.back });
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
      else if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });
  return (
    <div className="ws-photo" role="dialog" aria-label={`Shop Online: ${p.name}, ${i + 1} of ${n}`}>
      <button type="button" className="ws-photo-x" aria-label="Close full screen" title="Back to the list" onClick={close}>
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
      </button>
      <div key={p.id} className="ws-photo-pic" aria-hidden="true">{p.icon}</div>
      <div className="ws-photo-text">
        <b>{p.name}</b>
        <span>{money(p.price)}{inSeason(p, s)}</span>
        <button type="button" className="ws-btn" onClick={() => setShop(d, { cart: { ...live.shop.cart, [p.id]: inCart + 1 } })}>
          {inCart ? `Add another · ${inCart} in cart` : "Add to cart"}
        </button>
      </div>
      <div className="ws-photo-nav">
        <button type="button" className="ws-photo-arrow" aria-label="Previous item" onClick={() => go(-1)}>
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className="ws-photo-count" aria-live="polite">{i + 1} of {n}</span>
        <button type="button" className="ws-photo-arrow" aria-label="Next item" onClick={() => go(1)}>
          <svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
        </button>
      </div>
    </div>
  );
}

// ---------- Caregiver ----------

export function CaregiverCard({ s, d }: CardProps) {
  const [text, setText] = React.useState("");
  const [edit, setEdit] = React.useState(false);
  const thread = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { thread.current?.scrollTo({ top: 1e6, behavior: "smooth" }); }, [s.care.thread.length]);
  const waiting = s.orders.filter((o) => o.status === "awaiting");
  const send = (kind: string, body = "") => d.tools.run("message_caregiver", { text: body, kind }, "me");
  return (
    <>
      <div className="ws-row" style={{ marginBottom: 12 }}>
        <span className="ws-avatar">{s.care.name.slice(0, 1).toUpperCase()}</span>
        {edit ? (
          <form className="ws-row" style={{ flex: 1 }} onSubmit={(e) => { e.preventDefault(); setEdit(false); }}>
            <input className="ws-input" style={{ flex: 1, minHeight: 44 }} aria-label="Caregiver's name" value={s.care.name} onChange={(e) => d.store.update((st) => ({ care: { ...st.care, name: e.target.value || "Caregiver" } }))} />
            <input className="ws-input" style={{ width: 120, minHeight: 44 }} aria-label="Relation" value={s.care.relation} onChange={(e) => d.store.update((st) => ({ care: { ...st.care, relation: e.target.value } }))} />
            <button className="ws-btn" data-size="sm">Done</button>
          </form>
        ) : (
          <div style={{ flex: 1 }}>
            <b style={{ fontSize: "1.1em" }}>{s.care.name}</b> <span className="ws-muted">· your {s.care.relation}</span>
            <div><button type="button" className="ws-chip" style={{ minHeight: 30, marginTop: 4 }} onClick={() => setEdit(true)}>Edit</button></div>
          </div>
        )}
      </div>
      <div className="ws-care-actions">
        <button type="button" className="ws-btn" data-variant="alt" onClick={() => send("ok")}><span>😊</span>I'm doing well</button>
        <button type="button" className="ws-btn" onClick={() => send("call")}><span>📞</span>Please call me</button>
        <button type="button" className="ws-btn" data-variant="danger" onClick={() => send("help")}><span>🆘</span>I need help</button>
      </div>
      {waiting.length > 0 && (
        <>
          <div className="ws-sub">Waiting for {s.care.name}</div>
          <ul className="ws-items">
            {waiting.map((o) => (
              <li key={o.id} className="ws-item">
                <span style={{ fontSize: 26 }}>{o.icon}</span>
                <div><b>{o.title}</b><small>{money(o.price * o.qty)}</small></div>
                <div className="ws-row">
                  <button type="button" className="ws-btn" data-size="sm" data-variant="alt" onClick={() => d.tools.decide(o.id, true, "caregiver")}>Approve</button>
                  <button type="button" className="ws-btn" data-size="sm" data-variant="soft" onClick={() => d.tools.decide(o.id, false, "caregiver")}>Decline</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="ws-sub">Messages</div>
      <div className="ws-thread" ref={thread}>
        {s.care.thread.length === 0 && <div className="ws-empty">Say hello to {s.care.name}, or ask Cal to pass a message along.</div>}
        {s.care.thread.slice(-14).map((m) => (
          <div key={m.id} className="ws-msg" data-me={m.from !== "caregiver"} data-kind={m.kind}>
            {m.image && <img src={m.image} alt={m.text} />}
            {m.text}
            <small>{m.from === "caregiver" ? s.care.name : m.from === "cal" ? "Cal, for you" : "You"} · {time(m.at)}</small>
          </div>
        ))}
      </div>
      <form className="ws-compose" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { void send("message", text.trim()); setText(""); } }}>
        <input className="ws-input" placeholder={`Message ${s.care.name}…`} value={text} onChange={(e) => setText(e.target.value)} />
        <button className="ws-btn">Send</button>
      </form>
      <label className="ws-row ws-muted" style={{ marginTop: 10 }}>
        <button type="button" role="switch" className="ws-switch" aria-checked={s.care.demoReplies} onClick={() => d.store.update((st) => ({ care: { ...st.care, demoReplies: !st.care.demoReplies } }))} />
        Demo replies from {s.care.name} (until they join in Buzz)
      </label>
    </>
  );
}

// ---------- Notes ----------

export function NotesCard({ s, d }: CardProps) {
  const [text, setText] = React.useState("");
  const [rec, setRec] = React.useState<{ stop(): void } | null>(null);
  const dictate = () => {
    if (rec) return rec.stop();
    setRec(listen({
      onInterim: (t) => setText(t),
      onFinal: (t) => setText(t),
      onLevel: () => {},
      onEnd: (err) => { setRec(null); if (err) d.store.toast("🎙️", err, "warn"); },
    }));
  };
  return (
    <>
      <form className="ws-compose" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { void d.tools.run("add_note", { text: text.trim() }, "me"); setText(""); } }}>
        <input className="ws-input" placeholder="Write or speak a note…" value={text} onChange={(e) => setText(e.target.value)} />
        <button type="button" className="ws-btn" data-variant={rec ? "danger" : "soft"} aria-label="Speak a note" onClick={dictate}>{rec ? "■" : <MicIcon size={22} />}</button>
        <button className="ws-btn">Add</button>
      </form>
      <ul className="ws-items" style={{ marginTop: 12, maxHeight: 280, overflowY: "auto" }}>
        {s.notes.length === 0 && <li className="ws-empty">What's inspiring you today?</li>}
        {[...s.notes].reverse().slice(0, 12).map((n) => {
          const a = agentById(n.by);
          return (
            <li key={n.id} className="ws-item">
              <span className="ws-agent-face" style={{ ["--a" as string]: a?.color ?? "var(--ws-accent)", width: 34, height: 34, fontSize: 16 }}>{a?.icon ?? "🙂"}</span>
              <div>{n.text}<small>{whoName(n.by, s)} · {time(n.at)}{n.auto ? " · logged automatically" : ""}</small></div>
              <button type="button" className="ws-x" aria-label="Delete note" onClick={() => d.store.update((st) => ({ notes: st.notes.filter((x) => x.id !== n.id) }))}>×</button>
            </li>
          );
        })}
      </ul>
    </>
  );
}

// ---------- Beverage and Toast Count ----------

export function CounterCard({ s, d }: CardProps) {
  const today = todayCups(s.cups.log);
  const last = s.orders.filter((o) => o.kind === "drink" && o.status === "delivered").at(-1);
  return (
    <div className="ws-split">
      <div className="ws-cupviz"><TallCup color={last?.color ?? "#6cc3e0"} fill={today / s.cups.goal} iced width={110} /></div>
      <div>
        <div className="ws-big" aria-live="polite">{today}<span style={{ fontSize: ".4em", color: "var(--ws-ink-soft)", marginLeft: 6 }}>{`of ${s.cups.goal} cups`}</span></div>
        <p className="ws-muted">{today >= s.cups.goal ? "Goal reached today! 🎉" : `${s.cups.goal - today} more to reach today's goal.`}</p>
        <div className="ws-row">
          <button type="button" className="ws-btn" data-variant="soft" aria-label="One cup less" onClick={() => d.tools.run("log_cup", { count: -1 }, "me")}>−</button>
          <button type="button" className="ws-btn" onClick={() => d.tools.run("log_cup", { count: 1 }, "me")}>+ 1 cup</button>
        </div>
        <div className="ws-row" style={{ marginTop: 10 }}>
          <span className="ws-muted">Goal</span>
          {[6, 8, 10].map((g) => <button key={g} type="button" className="ws-chip" aria-pressed={s.cups.goal === g} onClick={() => d.store.update((st) => ({ cups: { ...st.cups, goal: g } }))}>{g}</button>)}
        </div>
      </div>
    </div>
  );
}

// ---------- Big Keys ----------

export const SHORTCUTS: readonly { key: string; label: string }[] = [
  ...MODULES.map((m) => ({ key: m.key, label: m.keyLabel ?? m.name })),
  { key: "M", label: "Talk" },
  { key: "S", label: "Next season" },
  { key: "L", label: "Lists" },
  { key: "F", label: "Full screen" },
  { key: "N", label: "Day or night" },
];

export function ShortcutsCard({ s }: CardProps) {
  const total = Object.values(s.keys).reduce((a, b) => a + b, 0);
  return (
    <>
      <p className="ws-muted" style={{ marginTop: 0 }}>Press a key anywhere (outside a text box). {total ? `${total} presses so far.` : ""}</p>
      <div className="ws-keys">
        {SHORTCUTS.map((k) => (
          <div key={k.key} className="ws-key">
            <kbd>{k.key}</kbd>
            <b>{k.label}</b>
            {s.keys[k.key] ? <small className="ws-muted">{s.keys[k.key]}×</small> : null}
          </div>
        ))}
      </div>
    </>
  );
}

// ---------- Projects ----------

type Project = { id: string; name: string; icon: string; goal: string; tasks: { text: string; done: boolean }[] };

function projectsOf(s: State): Project[] {
  const n = (k: string[]) => s.world.filter((o) => k.includes(o.kind)).length;
  const day = new Date().setHours(0, 0, 0, 0);
  const cups = todayCups(s.cups.log);
  const care = s.care.thread.filter((m) => m.at >= day);
  return [
    { id: "garden", goal: "build", name: `${THEMES[s.season].name} garden`, icon: THEMES[s.season].icon, tasks: [
      { text: "Plant three trees", done: n(["tree", "pine"]) >= 3 },
      { text: "Add flowers", done: n(["flowers", "sunflower"]) >= 1 },
      { text: "Add a place to sit", done: n(["bench"]) >= 1 },
      { text: "Add water: pond, fountain or bird bath", done: n(["pond", "fountain", "birdbath"]) >= 1 },
      { text: "Light it up with a lamp", done: n(["lamp"]) >= 1 },
      { text: "Take a picture of it", done: s.moments.length > 0 },
    ] },
    { id: "refresh", goal: "drink", name: "Stay refreshed", icon: "🥤", tasks: [
      { text: "Order a drink in a tall cup", done: s.orders.some((o) => o.kind === "drink" && o.status === "delivered") },
      { text: `Reach ${Math.ceil(s.cups.goal / 2)} cups`, done: cups >= Math.ceil(s.cups.goal / 2) },
      { text: `Reach ${s.cups.goal} cups`, done: cups >= s.cups.goal },
    ] },
    { id: "touch", goal: "checkin", name: "Keep in touch", icon: "💬", tasks: [
      { text: "Check in today", done: s.moods.some((m) => m.at >= day) },
      { text: `Message ${s.care.name}`, done: care.some((m) => m.from !== "caregiver") },
      { text: "Share a picture", done: s.moments.some((m) => m.shared) },
    ] },
    { id: "errands", goal: "shop", name: "Errands", icon: "🛍️", tasks: [
      { text: "Choose something you need", done: s.orders.some((o) => o.kind === "product") },
      { text: `${s.care.name} approves it`, done: s.orders.some((o) => o.kind === "product" && o.status === "ordered") },
    ] },
  ];
}

function Ring({ value }: { value: number }) {
  const c = 2 * Math.PI * 22;
  return (
    <svg className="ws-ring" viewBox="0 0 54 54" aria-hidden="true">
      <circle cx="27" cy="27" r="22" fill="none" stroke="var(--ws-line)" strokeWidth="6" />
      <circle cx="27" cy="27" r="22" fill="none" stroke="var(--ws-accent-2)" strokeWidth="6" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - value)} transform="rotate(-90 27 27)" style={{ transition: "stroke-dashoffset .8s cubic-bezier(.3,1.3,.5,1)" }} />
      <text x="27" y="31" textAnchor="middle" style={{ font: "800 12px var(--ws-font)", fill: "var(--ws-ink)" }}>{Math.round(value * 100)}%</text>
    </svg>
  );
}

export function ProjectsCard({ s, d }: CardProps) {
  const [text, setText] = React.useState("");
  const all = projectsOf(s);
  const shown = all.filter((p) => s.goals.includes(p.goal) || (p.goal === "checkin" && s.goals.includes("share")) || (p.goal === "drink" && s.goals.includes("wellness")));
  return (
    <>
      {(shown.length ? shown : all.slice(0, 2)).map((p) => {
        const done = p.tasks.filter((t) => t.done).length;
        return (
          <div key={p.id} className="ws-project">
            <div className="ws-project-head">
              <Ring value={done / p.tasks.length} />
              <div><b>{p.icon} {p.name}</b><div className="ws-muted">{done} of {p.tasks.length} done</div></div>
            </div>
            {p.tasks.map((t) => <div key={t.text} className="ws-task" data-done={t.done}><i>{t.done ? "✓" : ""}</i><span>{t.text}</span></div>)}
          </div>
        );
      })}
      <div className="ws-project">
        <b>📌 My own list</b>
        {s.tasks.map((t) => (
          <button key={t.id} type="button" className="ws-task" data-done={t.done} style={{ width: "100%", border: 0, background: "none", font: "inherit", color: "inherit", cursor: "pointer", textAlign: "left" }}
            onClick={() => d.store.update((st) => ({ tasks: st.tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) }))}>
            <i>{t.done ? "✓" : ""}</i><span>{t.text}</span>
          </button>
        ))}
        <form className="ws-compose" style={{ marginTop: 6 }} onSubmit={(e) => { e.preventDefault(); if (text.trim()) { d.store.update((st) => ({ tasks: [...st.tasks, { id: uid("k"), text: text.trim(), done: false }] })); setText(""); } }}>
          <input className="ws-input" style={{ minHeight: 46 }} placeholder="Add a step…" value={text} onChange={(e) => setText(e.target.value)} />
          <button className="ws-btn" data-size="sm">Add</button>
        </form>
      </div>
    </>
  );
}

// ---------- Moments ----------

export function MomentsCard({ s, d }: CardProps) {
  return (
    <>
      <div className="ws-row" style={{ marginBottom: 10 }}>
        <button type="button" className="ws-btn" onClick={() => d.tools.run("take_picture", {}, "me")}>📸 Take a picture</button>
        <button type="button" className="ws-btn" data-variant="alt" onClick={() => d.tools.run("take_picture", { share: true }, "me")}>Send one to {s.care.name}</button>
      </div>
      {s.moments.length === 0 ? <div className="ws-empty">Pictures of your world show here.</div> : (
        <div className="ws-gallery">
          {[...s.moments].reverse().map((m) => (
            <figure key={m.id}>
              <img src={m.src} alt={m.caption} />
              <figcaption>
                <span>{m.caption}<br /><span className="ws-muted">{time(m.at)}</span></span>
                {m.shared ? <span className="ws-badge" data-tone="good">Sent</span> : (
                  <button type="button" className="ws-chip" style={{ minHeight: 32 }} onClick={() => {
                    d.store.update((st) => ({
                      moments: st.moments.map((x) => (x.id === m.id ? { ...x, shared: true } : x)),
                      care: { ...st.care, thread: [...st.care.thread, { id: uid("c"), from: "me", text: m.caption, at: Date.now(), kind: "photo", image: m.src }] },
                    }));
                    d.store.link("moments", "caregiver", "Shared a picture");
                  }}>Send</button>
                )}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}

// ---------- Enable Agents ----------

export function ToolsCard({ s, live, d }: CardProps) {
  const uses = s.toolLog.reduce<Record<string, number>>((a, x) => ((a[x.tool] = (a[x.tool] ?? 0) + 1), a), {});
  return (
    <>
      <div className="ws-row" style={{ marginBottom: 10 }}>
        <span className="ws-badge" data-tone={live.bridge === "online" ? "good" : undefined}>{live.bridge === "online" ? "Claude bridge on" : "On-device crew"}</span>
        <span className="ws-badge" data-tone={live.buzzTools ? "good" : undefined}>{live.buzzTools ? "Buzz agents have these tools" : "Buzz agents: not on this device"}</span>
      </div>
      <p className="ws-muted" style={{ marginTop: 0 }}>Agents act on the kiosk only through these tools.<br />Switch off if only humans should do these actions.</p>
      <div style={{ display: "grid", gap: 6 }}>
        {d.tools.defs.map((t) => {
          const on = s.allowed[t.name] !== false;
          return (
            <div key={t.name} className="ws-tool">
              <span style={{ fontSize: 22 }}>{t.icon}</span>
              <div><b>{t.title}</b> {uses[t.name] ? <span className="ws-badge">{uses[t.name]}×</span> : null}<br /><code>{t.name}</code></div>
              <button type="button" role="switch" className="ws-switch" aria-label={`Agents may ${t.title.toLowerCase()}`} aria-checked={on}
                onClick={() => d.store.update((st) => ({ allowed: { ...st.allowed, [t.name]: !on } }))} />
            </div>
          );
        })}
      </div>
      <div className="ws-sub">What agents did</div>
      <div className="ws-log">
        {s.toolLog.length === 0 && <div className="ws-empty">Nothing yet.</div>}
        {[...s.toolLog].reverse().slice(0, 12).map((x) => (
          <div key={x.id} data-ok={x.ok}>
            <b>{whoName(x.by, s)}</b> · {d.tools.defs.find((t) => t.name === x.tool)?.title ?? x.tool} · <span className="ws-muted">{time(x.at)}</span>
            <br />{x.result.length > 140 ? `${x.result.slice(0, 140)}…` : x.result}
          </div>
        ))}
      </div>
    </>
  );
}

// ---------- Marketplace ----------

type Listing = { key: string; name: string; tagline: string; author: { github?: string; member?: string }; source: { repository: string; ref: string; commit: string; path?: string }; verified?: boolean; stars?: number };

const INDEX = "https://raw.githubusercontent.com/block/buzz-plugins/index/index.json";
const INCLUDED: Record<string, ModuleId> = {
  "github.com/block/buzz-app/examples/plugins/counter": "counter",
  "github.com/block/buzz-app/examples/plugins/notes": "notes",
  "github.com/block/buzz-app/examples/plugins/shortcut-counter": "shortcuts",
  "github.com/nickhenggeler/buzz-projects-plugin": "projects",
  "github.com/block/buzz-vizz": "vizz",
  "github.com/panosdigital/buzz-plugin-codex-with-mcp": "tools",
};

export function MarketCard({ s, d }: CardProps) {
  const [list, setList] = React.useState<Listing[] | null>(null);
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState("");
  React.useEffect(() => {
    let live = true;
    (async () => {
      try {
        if (!d.net) throw new Error("No network here");
        const r = await d.net({ url: INDEX, timeoutMs: 15000 });
        if (r.status !== 200) throw new Error(`The directory answered ${r.status}`);
        const j = JSON.parse(r.body) as { plugins?: Listing[] };
        if (live) setList(j.plugins ?? []);
      } catch (err) {
        if (live) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => { live = false; };
  }, []);
  const add = async (l: Listing) => {
    if (!d.installer) return;
    setBusy(l.key);
    try {
      const r = await d.installer.requestInstall({ repository: l.source.repository, reference: l.source.ref, commit: l.source.commit, ...(l.source.path ? { path: l.source.path } : {}) });
      d.store.toast("🧩", `${l.name}: ${r}`, r === "installed" ? "good" : "info");
    } finally {
      setBusy("");
    }
  };
  const colors = ["#e0679b", "#f29d1f", "#1aa6b7", "#5b6fd6", "#8a4fb0", "#3f9d6b"];
  return (
    <>
      <p className="ws-muted" style={{ marginTop: 0 }}>The Buzz plugin directory. Plugins marked “In WorldSeasons” already work here.</p>
      {!list && !error && <div className="ws-empty">Loading the directory…</div>}
      {error && <div className="ws-empty">Couldn't load the directory ({error}).</div>}
      <div className="ws-market">
        {list?.map((l, i) => {
          const inside = INCLUDED[l.key];
          return (
            <div key={l.key} className="ws-listing">
              <span className="ws-listing-art" style={{ background: colors[i % colors.length] }}>{l.name.slice(0, 1)}</span>
              <div>
                <b>{l.name} {l.verified ? "✔︎" : ""}</b>
                <small>{l.tagline}</small>
                <small>{l.author.github ?? l.author.member ?? ""}{l.stars ? ` · ★ ${l.stars}` : ""}</small>
              </div>
              {inside ? (
                <button type="button" className="ws-chip" onClick={() => d.store.update((st) => ({ active: st.active.includes(inside) ? st.active : [...st.active, inside] }))}>
                  {moduleById(inside)!.icon} In WorldSeasons
                </button>
              ) : d.installer ? (
                <button type="button" className="ws-btn" data-size="sm" disabled={busy === l.key} onClick={() => add(l)}>Add to Buzz</button>
              ) : null}
            </div>
          );
        })}
      </div>
    </>
  );
}

export const CARDS: Record<ModuleId, (p: CardProps) => React.ReactNode> = {
  world: WorldCard, cafe: CafeCard, shop: ShopCard, caregiver: CaregiverCard, notes: NotesCard, counter: CounterCard,
  shortcuts: ShortcutsCard, projects: ProjectsCard, vizz: VizzCard, tools: ToolsCard, market: MarketCard, moments: MomentsCard,
  diag: DiagnosticsCard,
};

export { CREW, GOALS };
