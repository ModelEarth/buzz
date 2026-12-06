// Runs WorldSeasons Spring (../buzz-spring/plugin.js, from pnpm build:world) with the stand-in host in host.tsx: open
// http://localhost:8766/spring.html
// @ts-expect-error the built module has no types
import * as plugin from "../buzz-spring/plugin.js";
import { runPlugin } from "./host";

runPlugin(plugin);
