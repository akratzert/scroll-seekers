import { existsSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const optionalVersePack = existsSync("public/packs/verses.json");
const optionalContentPack = existsSync("public/packs/content.json");

export default defineConfig(({ command }) => ({
  // GitHub Pages serves this repo at /scroll-seekers/. Dev stays at /.
  base: command === "build" ? "/scroll-seekers/" : "/",
  define: {
    __OPTIONAL_VERSE_PACK__: JSON.stringify(optionalVersePack),
    __OPTIONAL_CONTENT_PACK__: JSON.stringify(optionalContentPack),
  },
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port: 4317,
    strictPort: true,
  },
  preview: {
    host: "127.0.0.1",
    port: 4317,
    strictPort: true,
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
  },
}));
