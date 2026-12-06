// A running log of what the kiosk tried and what came back, for the Diagnostics card. It is kept in memory only (the last
// 300 events), and each event is also written to the console as "[WorldSeasons area] text".

export type DiagLevel = "info" | "good" | "warn" | "error";
export type DiagEntry = Readonly<{ id: number; at: number; area: string; text: string; level: DiagLevel }>;

let entries: readonly DiagEntry[] = [];
let next = 0;
const listeners = new Set<() => void>();

export const diag = {
  log(area: string, text: string, level: DiagLevel = "info") {
    entries = [...entries.slice(-299), { id: ++next, at: Date.now(), area, text, level }];
    listeners.forEach((l) => l());
    (level === "error" ? console.warn : console.debug)(`[WorldSeasons ${area}] ${text}`);
  },
  entries: () => entries,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => void listeners.delete(listener);
  },
  clear() {
    entries = [];
    listeners.forEach((l) => l());
  },
};

/** An error's name and message, as far as it has them: DOMExceptions from the microphone carry the useful part in name. */
export function describeError(e: unknown): string {
  if (e && typeof e === "object") {
    const { name, message } = e as { name?: unknown; message?: unknown };
    if (name || message) return [name, message].filter(Boolean).join(": ");
  }
  return String(e);
}

export const clock = (at: number) => {
  const d = new Date(at);
  return `${d.toLocaleTimeString([], { hour12: false })}.${String(d.getMilliseconds()).padStart(3, "0")}`;
};
