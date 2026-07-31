import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["electron/main.ts", "electron/preload.ts"],
  format: ["cjs"],
  outDir: "dist-electron",
  clean: true,
  splitting: false,
  sourcemap: false,
  external: ["electron"],
  outExtension: () => ({ js: ".cjs" }),
});
