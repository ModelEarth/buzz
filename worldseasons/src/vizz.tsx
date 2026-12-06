import { React } from "./react";
import { WORLD_KINDS } from "./catalog";
import type { CardProps } from "./deps";
import { todayCups } from "./tools";

// Buzz Vizz in the kiosk: the day as a few single-series charts in the season's accent, each mark with its own hover
// title, and a hero number above them. One series each, so no legend box: the heading names it.

function CupsByHour({ log }: { log: readonly number[] }) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const hours = Array.from({ length: 17 }, (_, i) => i + 6);
  const counts = hours.map((h) => log.filter((t) => t >= start.getTime() && new Date(t).getHours() === h).length);
  const max = Math.max(2, ...counts);
  const W = 340, H = 120, pad = 22, bw = (W - pad) / hours.length;
  return (
    <svg className="ws-chart" viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={`Cups by hour today: ${counts.reduce((a, b) => a + b, 0)} in all`}>
      {[0, 0.5, 1].map((f) => (
        <g key={f}>
          <line className="ws-grid-line" x1={pad} x2={W} y1={H - f * (H - 10)} y2={H - f * (H - 10)} />
          <text x={pad - 6} y={H - f * (H - 10) + 4} textAnchor="end">{Math.round(f * max)}</text>
        </g>
      ))}
      {counts.map((c, i) => {
        const h = (c / max) * (H - 10);
        const x = pad + i * bw + 1;
        const w = bw - 2;
        return (
          <g key={i}>
            {c > 0 && <path className="ws-mark" d={`M${x},${H} V${H - h + 4} q0,-4 4,-4 h${w - 8} q4,0 4,4 V${H} Z`}><title>{`${hours[i] % 12 || 12}${hours[i] < 12 ? "am" : "pm"}: ${c} cup${c === 1 ? "" : "s"}`}</title></path>}
            <rect x={x} y={0} width={w} height={H} fill="transparent"><title>{`${hours[i] % 12 || 12}${hours[i] < 12 ? "am" : "pm"}: ${c} cup${c === 1 ? "" : "s"}`}</title></rect>
            {i % 4 === 0 && <text x={x + w / 2} y={H + 14} textAnchor="middle">{hours[i] % 12 || 12}{hours[i] < 12 ? "a" : "p"}</text>}
          </g>
        );
      })}
    </svg>
  );
}

function MoodLine({ moods }: { moods: readonly { at: number; mood: string; score: number }[] }) {
  const pts = moods.slice(-10);
  if (pts.length === 0) return <div className="ws-empty">Check in with Sage or {`your caregiver`} to see your mood here.</div>;
  const W = 340, H = 110, pad = 24;
  const x = (i: number) => pad + (pts.length === 1 ? (W - pad) / 2 : (i / (pts.length - 1)) * (W - pad - 10));
  const y = (v: number) => H - ((v - 1) / 4) * (H - 16) - 4;
  const faces = ["", "😔", "😴", "🙂", "😊", "😄"];
  return (
    <svg className="ws-chart" viewBox={`0 0 ${W} ${H + 18}`} role="img" aria-label={`Mood over the last ${pts.length} check-ins, latest ${pts.at(-1)!.mood}`}>
      {[1, 3, 5].map((v) => (
        <g key={v}>
          <line className="ws-grid-line" x1={pad} x2={W} y1={y(v)} y2={y(v)} />
          <text x={pad - 6} y={y(v) + 4} textAnchor="end" style={{ fontSize: 12 }}>{faces[v]}</text>
        </g>
      ))}
      <path className="ws-line" d={pts.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.score)}`).join(" ")} />
      {pts.map((p, i) => (
        <circle key={i} className="ws-pt" cx={x(i)} cy={y(p.score)} r="5.5">
          <title>{`${new Date(p.at).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}: ${p.mood}`}</title>
        </circle>
      ))}
      <text x={x(pts.length - 1)} y={y(pts.at(-1)!.score) - 12} textAnchor="middle" style={{ fill: "var(--ws-ink)", fontWeight: 800 }}>{pts.at(-1)!.mood}</text>
    </svg>
  );
}

function WorldBars({ world }: { world: readonly { kind: string }[] }) {
  const rows = WORLD_KINDS.map((k) => ({ k, n: world.filter((o) => o.kind === k.id).length })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n).slice(0, 6);
  if (!rows.length) return <div className="ws-empty">Add things to your world to see them counted here.</div>;
  const max = Math.max(...rows.map((r) => r.n));
  const W = 340, row = 26, label = 120;
  return (
    <svg className="ws-chart" viewBox={`0 0 ${W} ${rows.length * row}`} role="img" aria-label={`In your world: ${rows.map((r) => `${r.n} ${r.k.name}`).join(", ")}`}>
      {rows.map((r, i) => {
        const w = Math.max(8, (r.n / max) * (W - label - 36));
        const y = i * row + 4;
        return (
          <g key={r.k.id}>
            <text x={0} y={y + 13} style={{ fill: "var(--ws-ink)", fontSize: 12 }}>{r.k.icon} {r.k.name}</text>
            <path className="ws-mark" d={`M${label},${y} h${w - 4} q4,0 4,4 v10 q0,4 -4,4 h${-(w - 4)} Z`}><title>{`${r.n} ${r.k.name}`}</title></path>
            <text x={label + w + 6} y={y + 13} style={{ fill: "var(--ws-ink)" }}>{r.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

export function VizzCard({ s }: CardProps) {
  const today = todayCups(s.cups.log);
  const spent = s.orders.filter((o) => o.status === "delivered" || o.status === "ordered").reduce((t, o) => t + o.price * o.qty, 0);
  const [view, setView] = React.useState<"charts" | "table">("charts");
  return (
    <>
      <div className="ws-stats">
        <div className="ws-stat"><b>{today}/{s.cups.goal}</b><small>cups today</small></div>
        <div className="ws-stat"><b>{s.world.filter((o) => o.kind !== "cup").length}</b><small>things built</small></div>
        <div className="ws-stat"><b>${spent.toFixed(0)}</b><small>ordered</small></div>
      </div>
      <div className="ws-row" style={{ margin: "10px 0 0" }} role="group" aria-label="View">
        <button type="button" className="ws-chip" aria-pressed={view === "charts"} onClick={() => setView("charts")}>Charts</button>
        <button type="button" className="ws-chip" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
      </div>
      {view === "charts" ? (
        <>
          <div className="ws-sub">Cups by hour, today</div>
          <CupsByHour log={s.cups.log} />
          <div className="ws-sub">Mood check-ins</div>
          <MoodLine moods={s.moods} />
          <div className="ws-sub">Your world</div>
          <WorldBars world={s.world.filter((o) => o.kind !== "cup")} />
        </>
      ) : (
        <table style={{ width: "100%", marginTop: 10, borderCollapse: "collapse", fontSize: ".88em" }}>
          <tbody>
            {[
              ["Cups today", `${today} of ${s.cups.goal}`],
              ["Latest mood", s.moods.at(-1)?.mood ?? "—"],
              ["Check-ins", String(s.moods.length)],
              ...WORLD_KINDS.map((k) => [k.name, String(s.world.filter((o) => o.kind === k.id).length)]).filter(([, n]) => n !== "0"),
              ["Orders", String(s.orders.length)],
              ["Notes", String(s.notes.length)],
            ].map(([k, v]) => (
              <tr key={k} style={{ borderBottom: "1px solid var(--ws-line)" }}><td style={{ padding: "6px 0" }}>{k}</td><td style={{ textAlign: "right", fontWeight: 700 }}>{v}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
