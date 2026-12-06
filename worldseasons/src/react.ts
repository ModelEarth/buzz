import type * as ReactNS from "react";

// Buzz supplies React at runtime (ctx.react), so it can't be imported. Every .tsx file imports this live binding,
// which apply(ctx) sets before any component renders, and the classic JSX runtime calls React.createElement on it.
export let React: typeof ReactNS = undefined as unknown as typeof ReactNS;

export function bindReact(react: typeof ReactNS) {
  React = react;
}
