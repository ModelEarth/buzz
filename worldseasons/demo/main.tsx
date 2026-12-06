// Runs WorldSeasons (../buzz/plugin.js) with the stand-in host in host.tsx: open http://localhost:8766/
// @ts-expect-error the built module has no types
import * as plugin from "../buzz/plugin.js";
import { runPlugin } from "./host";

runPlugin(plugin);
