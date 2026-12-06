import { readFileSync } from "node:fs";
import { defineConfig } from "vite";

// `pnpm build` adds one to the version's middle number first (scripts/bump-version.mjs). The page title shows the first
// two numbers: 1.3.0 is "WorldSeasons 1.3".
const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  publicDir: false,
  define: { __WS_VERSION__: JSON.stringify(version.split(".").slice(0, 2).join(".")) },
  oxc: { jsx: { runtime: "classic" } },
  build: {
    // Buzz loads a folder holding manifest.json and plugin.js, so the build writes into buzz/ beside them.
    outDir: "buzz",
    emptyOutDir: false,
    copyPublicDir: false,
    lib: { entry: "src/index.tsx", formats: ["es"], fileName: () => "plugin.js" },
    rolldownOptions: { output: { codeSplitting: false } },
    // three.js is bundled in, so the module is minified to stay well under Buzz's 8 MiB limit.
    minify: true,
  },
  plugins: [
    {
      name: "plugin-contract",
      enforce: "pre",
      apply: "build",
      resolveId(id) {
        if (/^react(?:-dom)?(?:\/|$)/.test(id) || id === "@buzz/author")
          throw new Error("Buzz supplies React and the plugin API at runtime; import them as types only");
      },
      generateBundle(_options, bundle) {
        const outputs = Object.values(bundle);
        const module = outputs[0];
        if (outputs.length !== 1 || module?.type !== "chunk" || module.imports.length)
          throw new Error("A Buzz plugin is one self-contained plugin.js module");
        if (!module.exports.includes("apply")) throw new Error("plugin.js must export apply(ctx)");
      },
    },
  ],
});
