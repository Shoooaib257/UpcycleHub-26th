import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

const root = import.meta.dirname;

export default defineConfig({
  plugins: [react()],
  root: path.join(root, "client"),
  envDir: root,
  resolve: {
    alias: {
      "@": path.join(root, "client/src"),
      "@shared": path.join(root, "shared"),
    },
  },
  build: { outDir: path.join(root, "dist/public"), emptyOutDir: true },
  test: { root, include: ["tests/**/*.test.ts"] },
});
