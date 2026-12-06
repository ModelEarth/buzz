import { defineConfig } from "vite";

export default defineConfig({
  root: "demo",
  publicDir: false,
  server: { port: 8766, strictPort: true, fs: { allow: [".."] } },
});
