import { defineConfig } from "vite";

// `pnpm preview` serves the demo at http://localhost:8766/. `pnpm build` also builds it, with relative paths, into
// preview/, the static copy that GitHub Pages serves and the repo's index.html shows (model.earth/buzz/).
export default defineConfig({
  root: "demo",
  base: "./",
  publicDir: false,
  server: { port: 8766, strictPort: true, fs: { allow: [".."] } },
  build: { outDir: "../preview", emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
