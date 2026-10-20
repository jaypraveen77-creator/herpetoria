import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function offlineServiceWorker() {
  return {
    name: "herpetoria-offline-service-worker",
    generateBundle(_, bundle) {
      const assets = Object.keys(bundle).filter(name => name === "index.html" || name.endsWith(".js") || name.endsWith(".css") || name.endsWith(".webmanifest")).map(name => `/${name}`);
      const source = `const CACHE_NAME = "herpetoria-static-v1";\nconst ASSETS = ${JSON.stringify(["/", "/manifest.webmanifest", "/images/herpetoria-logo.png", "/icons/herpetoria-192.png", "/icons/herpetoria-512.png", "/images/resources/ethical-herping-frog.jpg", "/images/resources/id-photography-lizard.jpg", "/images/resources/id-photography-head-detail.jpg", "/images/resources/id-photography-habitat.jpg", "/resources/south_indian_herpetofauna_species_tree.html", "/resources/south_indian_herpetofauna_tree.html", "/resources/south_indian_herpetofauna_tree_data.json", ...assets])};\nself.addEventListener("install", event => event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())));\nself.addEventListener("activate", event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("herpetoria-") && key !== CACHE_NAME).map(key => caches.delete(key)))).then(() => self.clients.claim())));\nself.addEventListener("fetch", event => { if (event.request.method !== "GET") return; const url = new URL(event.request.url); if (url.origin !== self.location.origin) return; event.respondWith(caches.match(event.request).then(hit => hit || fetch(event.request).then(response => { if (response.ok && (url.pathname.endsWith(".js") || url.pathname.endsWith(".css") || url.pathname.endsWith(".webmanifest"))) caches.open(CACHE_NAME).then(cache => cache.put(event.request, response.clone())); return response; }).catch(() => event.request.mode === "navigate" ? caches.match("/index.html") : Response.error()))); });`;
      this.emitFile({ type: "asset", fileName: "sw.js", source });
    }
  };
}

export default defineConfig({ plugins: [react(), offlineServiceWorker()] });
