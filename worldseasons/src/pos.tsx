import { React } from "./react";
import { GOALS, MODULES, PRODUCTS, type ModuleDef, type ModuleId } from "./catalog";
import type { CardProps } from "./deps";
import type { Live, State } from "./store";

/**
 * My Desktop as a point-of-sale screen, in the clean style of a Square register: plugin tiles on the left,
 * the open order on the right. One plugin set serves two people: the Garden Store POS for shoppers,
 * merchant sellers and gardening crews (human and bot), and CareCraft for Seniors for seniors and their caregivers.
 */
export type Persona = "store" | "care";

/** What each plugin is called behind the garden store's counter. CareCraft keeps the plugin's own titles. */
const STORE: Partial<Record<ModuleId, { name: string; title: string; blurb: string }>> = {
  world: { name: "Garden", title: "Garden Design", blurb: "The 3D estate garden, by season" },
  cafe: { name: "Café", title: "Café Counter", blurb: "Drinks for shoppers and crews" },
  caregiver: { name: "Customers", title: "Customers", blurb: "Check-ins, calls and approvals" },
  counter: { name: "Served", title: "Cups Served", blurb: "Drinks and snacks served today" },
  notes: { name: "Notes", title: "Job Notes", blurb: "Notes for the crew and the customer" },
  shop: { name: "Shop", title: "Shop & Bots", blurb: "Plants, tools and caretaker bots" },
  projects: { name: "Jobs", title: "Crew Jobs", blurb: "Garden jobs in friendly steps" },
  vizz: { name: "Reports", title: "Sales Reports", blurb: "The day's sales and work as charts" },
  moments: { name: "Photos", title: "Photo Gallery", blurb: "Before and after pictures" },
  tools: { name: "Agents", title: "Agents & Bots", blurb: "What crews and bots may do" },
  market: { name: "Plugins", title: "Plugin Marketplace", blurb: "Every plugin in the Buzz directory" },
  diag: { name: "Diagnostics", title: "Diagnostics", blurb: "Checks, tests and a log" },
};

export const personaOf = (s: State): Persona => s.settings.persona ?? "store";
export const moduleName = (m: ModuleDef, p: Persona) => (p === "store" ? STORE[m.id]?.name : undefined) ?? m.name;
const moduleTitle = (m: ModuleDef, p: Persona) => (p === "store" ? STORE[m.id]?.title : undefined) ?? m.title ?? m.name;

/** Each tile's art: a deep, photographic gradient behind the plugin's icon, as Square's photo tiles. */
const ART: Record<ModuleId, string> = {
  world: "radial-gradient(120% 90% at 30% 20%, #9fc78a 0%, #4f7d43 45%, #23401f 100%)",
  cafe: "radial-gradient(120% 90% at 70% 20%, #e8c9a2 0%, #a66d3f 50%, #4a2a17 100%)",
  caregiver: "radial-gradient(120% 90% at 30% 20%, #bcd3e8 0%, #5d86ad 50%, #243a55 100%)",
  counter: "radial-gradient(120% 90% at 70% 25%, #c7ecf2 0%, #4fa7bb 50%, #1b4a58 100%)",
  notes: "radial-gradient(120% 90% at 30% 20%, #f1e2c2 0%, #b99357 50%, #574022 100%)",
  shop: "radial-gradient(120% 90% at 70% 20%, #f2c3c8 0%, #b85c6b 50%, #4d1f2a 100%)",
  projects: "radial-gradient(120% 90% at 30% 20%, #d6d0ec 0%, #7d70b3 50%, #2f2852 100%)",
  vizz: "radial-gradient(120% 90% at 70% 20%, #cfe6d4 0%, #5e9a72 50%, #1f3f2b 100%)",
  moments: "radial-gradient(120% 90% at 30% 20%, #f6d9b8 0%, #c9855a 50%, #5a2f1d 100%)",
  tools: "radial-gradient(120% 90% at 70% 20%, #e4e7ea 0%, #8c96a0 50%, #353c44 100%)",
  shortcuts: "radial-gradient(120% 90% at 30% 20%, #e8e8e8 0%, #999 50%, #333 100%)",
  market: "radial-gradient(120% 90% at 30% 20%, #f3dda0 0%, #c29a32 50%, #574315 100%)",
  diag: "radial-gradient(120% 90% at 70% 20%, #d4e9ef 0%, #6b9fae 50%, #24424c 100%)",
};

const TAX = 0.0825;
const money = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" });
type Props = CardProps & {
  goalsOpen: boolean;
  onGoals(): void;
  onGarden(): void;
  onTile(id: ModuleId): void;
  onToggle(id: ModuleId): void;
  onClose(): void;
  goals: React.ReactNode;
};

const setCart = (d: CardProps["d"], cart: Live["shop"]["cart"]) => d.store.setLive((l) => ({ shop: { ...l.shop, cart } }));

export function PosDesk({ s, live, d, goalsOpen, onGoals, onGarden, onTile, onToggle, onClose, goals }: Props) {
  const persona = personaOf(s);
  const [more, setMore] = React.useState(false);
  const cart = live.shop.cart;
  const items = Object.entries(cart).filter(([, n]) => n > 0).map(([id, n]) => ({ p: PRODUCTS.find((p) => p.id === id)!, n })).filter((i) => i.p);
  const count = items.reduce((t, i) => t + i.n, 0);
  const sub = items.reduce((t, i) => t + i.p.price * i.n, 0);
  const tax = Math.round(sub * TAX * 100) / 100;
  const add = (id: string) => setCart(d, { ...cart, [id]: (cart[id] ?? 0) + 1 });
  const pay = async () => {
    for (const i of items) await d.tools.run("order_product", { product: i.p.id, quantity: i.n }, "me");
    setCart(d, {});
  };
  const approve = s.goals.includes("approve");
  const payLabel = persona === "care" ? (approve ? `Ask ${s.care.name} to approve` : "Place order") : "Pay";
  const suggest = persona === "store"
    ? ["bot-tortoise", "bot-hummingbird", "roses", "wildseed"].map((id) => PRODUCTS.find((p) => p.id === id)!).filter(Boolean)
    : PRODUCTS.filter((p) => !p.bot && !p.garden && (!p.seasons || p.seasons.includes(s.season))).slice(0, 4);
  const setPersona = (p: Persona) => d.store.update((st) => ({ settings: { ...st.settings, persona: p } }));

  return (
    <div className="ws-pos" data-persona={persona}>
      <div className="ws-pos-head">
        <div className="ws-pos-seg" role="radiogroup" aria-label="Who this register is for">
          <button type="button" role="radio" aria-checked={persona === "store"} onClick={() => setPersona("store")}>🌿 Garden Store POS</button>
          <button type="button" role="radio" aria-checked={persona === "care"} onClick={() => setPersona("care")}>🫶 CareCraft for Seniors</button>
        </div>
        <button className="ws-pos-close" type="button" aria-label="Close My Desktop" onClick={onClose}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
      </div>
      <div className="ws-pos-body">
        <section className="ws-pos-tiles" aria-label={persona === "store" ? "Garden Store plugins" : "CareCraft plugins"}>
          <div className="ws-pos-grid">
            {MODULES.filter((m) => m.id !== "shortcuts").map((m) => {
              const on = s.active.includes(m.id);
              return (
                <div key={m.id} className="ws-pos-tile" data-on={on} style={{ background: ART[m.id] }}>
                  <button type="button" className="ws-pos-open" onClick={() => onTile(m.id)} title={persona === "store" ? STORE[m.id]?.blurb ?? m.blurb : m.blurb} aria-label={`Open ${moduleTitle(m, persona)}`}>
                    <span className="ws-pos-art" aria-hidden="true">{m.icon}</span>
                    <span className="ws-pos-label">{moduleTitle(m, persona)}</span>
                  </button>
                  <button type="button" role="checkbox" aria-checked={on} className="ws-pos-check" aria-label={`${moduleTitle(m, persona)} on`} onClick={() => onToggle(m.id)}>
                    <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 10.5 8.6 14 15 6.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </button>
                  {m.key && <span className="ws-pos-key" aria-hidden="true">{m.key}</span>}
                </div>
              );
            })}
            <button type="button" className="ws-pos-pastel" data-tone="cream" aria-expanded={goalsOpen} aria-controls="ws-goals" onClick={onGoals}>
              <span aria-hidden="true">🎯</span>My Goals <em>{GOALS.filter((g) => s.goals.includes(g.id)).length}</em>
            </button>
            {d.spring && (
              <button type="button" className="ws-pos-pastel" data-tone="green" onClick={onGarden}><span aria-hidden="true">🏡</span>Garden Layout</button>
            )}
            <button type="button" className="ws-pos-pastel" data-tone="blue" onClick={() => onTile("shop")}>
              <span aria-hidden="true">{persona === "store" ? "🐢" : "🛍️"}</span>{persona === "store" ? "Caretaker Bots" : "Everyday Shop"}
            </button>
            <button type="button" className="ws-pos-pastel" data-tone="mint" onClick={() => { if (confirm("Start over? This clears the world, notes, orders and messages on this device.")) d.store.reset(); }}>
              <span aria-hidden="true">↺</span>Start over
            </button>
          </div>
          {goalsOpen && goals}
        </section>

        <section className="ws-pos-order" aria-label="Current order">
          <div className="ws-pos-order-head">
            <b>{count === 1 ? "1 item" : `${count} items`}</b>
            <div className="ws-pos-more">
              <button type="button" aria-label="More" aria-expanded={more} onClick={() => setMore(!more)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="18" cy="12" r="1.6" /></svg>
              </button>
              {more && (
                <div className="ws-pos-menu" role="menu">
                  <button type="button" role="menuitem" onClick={() => { setMore(false); onTile("shop"); }}>Open {persona === "store" ? "Shop & Bots" : "Shop Online"}</button>
                  <button type="button" role="menuitem" disabled={!count} onClick={() => { setMore(false); setCart(d, {}); }}>Clear the order</button>
                </div>
              )}
            </div>
          </div>
          <div className="ws-pos-card ws-pos-lines">
            {items.length ? items.map(({ p, n }) => (
              <div key={p.id} className="ws-pos-line">
                <div>
                  <b>{p.name}{n > 1 && <span> × {n}</span>}</b>
                  <small>{p.blurb ?? (p.bot ? "Caretaker bot · ceramic finish" : p.garden ? "Garden goods" : "Everyday goods")}</small>
                </div>
                <span className="ws-pos-price">{money(p.price * n)}</span>
                <button type="button" className="ws-pos-minus" aria-label={`Remove one ${p.name}`} onClick={() => setCart(d, { ...cart, [p.id]: n - 1 })}>−</button>
              </div>
            )) : (
              <>
                <div className="ws-pos-empty">{persona === "store" ? "Tap to ring up" : "Tap to add"}</div>
                {suggest.map((p) => (
                  <button key={p.id} type="button" className="ws-pos-line ws-pos-suggest" onClick={() => add(p.id)}>
                    <div><b><span aria-hidden="true">{p.icon} </span>{p.name}</b><small>{p.blurb ?? (p.garden ? "Garden goods" : "Everyday goods")}</small></div>
                    <span className="ws-pos-price">{money(p.price)}</span>
                    <span className="ws-pos-plus" aria-hidden="true">+</span>
                  </button>
                ))}
              </>
            )}
          </div>
          <div className="ws-pos-card ws-pos-totals">
            <div><span>Subtotal</span><span>{money(sub)}</span></div>
            <div><span>Tax</span><span>{money(tax)}</span></div>
            <div className="ws-pos-total"><span>Total</span><span>{money(sub + tax)}</span></div>
          </div>
          <button type="button" className="ws-pos-pay" disabled={!count} onClick={pay}>{count ? `${payLabel} · ${money(sub + tax)}` : payLabel}</button>
        </section>
      </div>
    </div>
  );
}
