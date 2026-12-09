import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Emits /sw.js at build time with the exact list of built assets, so the whole app
 * (including lazily loaded chunks such as the PDF exporter) is cached for offline use.
 */
function serviceWorker(): Plugin {
  return {
    name: "tracker-service-worker",
    apply: "build",
    generateBundle(_, bundle) {
      const publicDir = join(__dirname, "public");
      const publicFiles = readdirSync(publicDir).filter((f) => !f.startsWith("."));
      const assets = Object.keys(bundle).filter((f) => !f.endsWith(".map"));
      const files = ["/", ...[...publicFiles, ...assets].map((f) => `/${f}`)].sort();
      const hash = createHash("sha256");
      hash.update(files.join("\n"));
      for (const f of publicFiles) hash.update(readFileSync(join(publicDir, f)));
      const version = hash.digest("hex").slice(0, 12);
      this.emitFile({ type: "asset", fileName: "sw.js", source: swSource(version, files) });
    },
  };
}

const swSource = (version: string, files: string[]) => `/* Generated at build time. */
const CACHE = "ndt-${version}";
const PRECACHE = ${JSON.stringify(files)};

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("ndt-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Pages: network first so updates arrive, cached shell when offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put("/", copy));
          }
          return res;
        })
        .catch(() => caches.match("/", { ignoreSearch: true })),
    );
    return;
  }

  // Hashed assets: cache first.
  event.respondWith(
    caches.match(req).then(
      (hit) =>
        hit ||
        fetch(req).then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        }),
    ),
  );
});
`;

export default defineConfig({
  plugins: [react(), serviceWorker()],
  build: { chunkSizeWarningLimit: 800 },
  server: { host: "0.0.0.0", port: 5173, allowedHosts: true },
  preview: { host: "0.0.0.0", port: 4173, allowedHosts: true },
});
