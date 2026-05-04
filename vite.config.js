// Two modes:
// - dev/preview (default): serves index.html for local testing
// - build: emits dist/tubeguy.iife.js as a single self-contained library exposing window.TubeGuy
import { defineConfig } from "vite";
import { resolve } from "node:path";

export default defineConfig(({ command }) => {
  if (command === "build") {
    return {
      build: {
        lib: {
          entry: resolve("src/tubeguy/index.js"),
          name: "TubeGuy",
          formats: ["iife"],
          fileName: () => "tubeguy.iife.js",
        },
        emptyOutDir: true,
      },
    };
  }
  return {};
});
