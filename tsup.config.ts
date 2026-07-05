import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/cli.ts"],
  format: ["cjs"],
  outDir: "dist",
  clean: true,
  dts: false,
  sourcemap: true,
  target: "es2022",
  platform: "node",
  splitting: false,
  shims: false,
});