/** The first two numbers of package.json's version (1.3 for 1.3.0), put in at build time by vite.config.ts. */
declare const __WS_VERSION__: string;

/** Pictures imported from src/assets; the build inlines each one into plugin.js as a data URL. */
declare module "*.jpg" {
  const url: string;
  export default url;
}
