import { defineConfig } from "tsdown";

// Construit le serveur Node (dist/server/index.js) ; les dépendances restent externes.
export default defineConfig({
  entry: ["server/index.ts"],
  outDir: "dist/server",
  platform: "node",
  format: "esm",
  fixedExtension: false,
  hash: false,
  clean: true,
});
