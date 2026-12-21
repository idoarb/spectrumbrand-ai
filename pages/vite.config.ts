// Static build for GitHub Pages: the same screens and design system as the Lovable app,
// with offline writers instead of server functions (Pages has no server for the AI gateway).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "..");

export default defineConfig({
  root: here,
  base: "./",
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      // The Lovable build serves the hero image from its CDN; Pages bundles it.
      { find: /^@\/assets\/spectrum-workspace\.asset\.json$/, replacement: path.join(here, "src/hero-asset.ts") },
      { find: /^@\//, replacement: `${path.join(projectRoot, "src")}/` },
    ],
    dedupe: ["react", "react-dom"],
  },
  build: { outDir: path.join(here, "dist"), emptyOutDir: true },
});
