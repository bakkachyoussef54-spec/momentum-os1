import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: __dirname,
  base: "./",
  plugins: [react()],
  // Keep the parent project's Tailwind PostCSS config out of this app.
  css: { postcss: {} },
  server: { host: "0.0.0.0", port: 4321, allowedHosts: true },
  preview: { host: "0.0.0.0", port: 4321, allowedHosts: true },
});
