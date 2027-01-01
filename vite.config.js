import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function offlineServiceWorker() {
  return {
    name: "herpetoria-offline-service-worker",
    generateBundle(_, bundle) {
      const cacheVersion = `herpetoria-static-${Date.now()}`;
      const bundledAssets = Object.keys(bundle)
        .filter(name => name === "index.html" || name.endsWith(".js") || name.endsWith(".css"))
        .map(name => `/${name}`);
      const staticAssets = [
        "/",
        "/index.html",
        "/manifest.webmanifest",
        "/icons/herpetoria-192.png",
        "/icons/herpetoria-512.png",
        "/images/herpetoria-logo.png",
        "/images/resources/ethical-herping-frog.jpg",
        "/images/resources/id-photography-lizard.jpg",
        "/images/resources/id-photography-head-detail.jpg",
        "/images/resources/id-photography-habitat.jpg",
        "/resources/south_indian_herpetofauna_species_tree.html",
        "/resources/south_indian_herpetofauna_tree.html",
        "/resources/south_indian_herpetofauna_tree_data.json",
      ];
      const assets = [...new Set([...staticAssets, ...bundledAssets])];
      const source = `const CACHE_NAME = ${JSON.stringify(cacheVersion)};
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => Promise.allSettled(ASSETS.map(asset => cache.add(asset))))
      .then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => key.startsWith("herpetoria-") && key !== CACHE_NAME).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then(response => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then(cache => cache.put("/index.html", copy));
          }
          return response;
        })
        .catch(() => caches.match("/index.html"))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
      if (response.ok && (url.pathname.endsWith(".js") || url.pathname.endsWith(".css") || url.pathname.endsWith(".webmanifest") || url.pathname.endsWith(".png") || url.pathname.endsWith(".jpg"))) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }))
  );
});`;
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    }
  };
}

export default defineConfig({ plugins: [react(), offlineServiceWorker()] });
