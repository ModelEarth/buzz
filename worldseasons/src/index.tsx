import { HOME_NAV_CSS } from "./home-nav";
import { TALK_THEME_CSS } from "./talk-circle";
import type { Context } from "@buzz/author";
import { createApp } from "./app";
import { describeError, diag } from "./diag";
import type { Net } from "./brain";
import { linkBuzz } from "./buzz";
import type { Deps, Installer } from "./deps";
import { bindReact } from "./react";
import { createStore } from "./store";
import { styles } from "./styles";
import { createTools, type SceneApi } from "./tools";
import type { Spring } from "./episodes";

export const inject = ["react", "pages", "host"];

const ICON =
  "data:image/svg+xml;base64," +
  btoa(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" stroke="currentColor"><style>svg{color:#525252}@media (prefers-color-scheme:dark){svg{color:#c7c7c7}}</style><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18"/><path d="M12 7.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3"/></svg>',
  );

export function apply(ctx: Context) {
  start(ctx, null);
}

/** WorldSeasons, or with `spring` (src/spring.tsx, built by build-world.mjs), WorldSeasons Spring: the same intro, with the
 *  seven Project Goals episodes it can open in place of the garden. Each saves its state under its own name. */
export function start(ctx: Context, spring: Spring | null) {
  bindReact(ctx.react);

  const style = document.createElement("style");
  style.dataset.plugin = spring ? "earth.model.worldseasons.spring" : "earth.model.worldseasons";
  style.textContent = spring ? [styles, spring.goalsCss, spring.shared?.css ?? "", spring.shared ? HOME_NAV_CSS : "", spring.shared?.talkCss ? spring.shared.talkCss + "\n" + TALK_THEME_CSS : ""].join("\n") : styles; // the Goals tab in the garden's Episodes menu draws as each episode's does
  document.head.append(style);
  (ctx as unknown as { effect?: (fn: () => () => void) => void }).effect?.(() => () => style.remove());

  // Page errors go to the Diagnostics card's log too, whichever code raised them.
  const onError = (e: ErrorEvent) => diag.log("page", `error: ${e.message}${e.filename ? ` (${e.filename.split("/").pop()}:${e.lineno})` : ""}`, "error");
  const onRejection = (e: PromiseRejectionEvent) => diag.log("page", `unhandled rejection: ${describeError(e.reason)}`, "error");
  window.addEventListener("error", onError);
  window.addEventListener("unhandledrejection", onRejection);
  (ctx as unknown as { effect?: (fn: () => () => void) => void }).effect?.(() => () => {
    window.removeEventListener("error", onError);
    window.removeEventListener("unhandledrejection", onRejection);
  });
  diag.log("start", `WorldSeasons ${__WS_VERSION__} started at ${location.protocol}//${location.host}`);

  const store = createStore(spring ? "worldseasons-spring.v1" : undefined);
  const scene: { current: SceneApi | null } = { current: null };
  const tools = createTools(store, scene);

  // Buzz's host makes the plugin's requests, to the origins its manifest declares.
  const net: Net = async (input) => {
    const r = await ctx.host.request({ url: input.url, method: input.method ?? "GET", headers: input.headers, body: input.body, timeoutMs: input.timeoutMs });
    return { status: r.status, body: r.body };
  };

  const reflect = (ctx as unknown as { reflect?: { get?(name: string): unknown } }).reflect;
  const capability = reflect?.get?.("pluginInstaller") as Installer | undefined;
  const deps: Deps = {
    store,
    tools,
    net,
    buzz: linkBuzz(ctx, store, tools),
    installer: typeof capability?.requestInstall === "function" ? capability : null,
    scene,
    spring,
    garden: { current: null },
  };

  ctx.pages.register({
    id: "main",
    title: `WorldSeasons ${__WS_VERSION__}`,
    layout: "workspace",
    primary: true,
    icon: ICON,
    component: createApp(deps),
  });
}
