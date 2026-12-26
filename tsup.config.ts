import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["src/index.ts", "src/ollama-chat.ts"],
  dts: true,
  splitting: false,
  sourcemap: true,
  clean: true,
  format: ["esm", "cjs"],
  target: "es2022",
});
