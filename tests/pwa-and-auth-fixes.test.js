import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("PWA manifest is served from public/ with proper Netlify MIME headers and cache-busted service worker", () => {
  assert.ok(existsSync(new URL("../public/manifest.webmanifest", import.meta.url)));
  assert.ok(!existsSync(new URL("../manifest.webmanifest", import.meta.url)));
  const manifest = JSON.parse(read("../public/manifest.webmanifest"));
  assert.equal(manifest.start_url, "/");
  assert.equal(manifest.display, "standalone");
  assert.ok(manifest.icons.length >= 2);

  const netlify = read("../netlify.toml");
  assert.match(netlify, /application\/manifest\+json/);
  assert.match(netlify, /for = "\/sw\.js"/);
  assert.match(netlify, /X-Frame-Options = "SAMEORIGIN"/);

  const html = read("../index.html");
  assert.match(html, /apple-touch-icon/);
  assert.match(html, /mobile-web-app-capable/);

  const vite = read("../vite.config.js");
  assert.match(vite, /herpetoria-static-\$\{Date\.now\(\)\}/);
  assert.match(vite, /Promise\.allSettled/);
});

test("Supabase auth handles email verification callbacks, password reset, friendly 429 errors, and cooldown", () => {
  const cloud = read("../src/cloudSync.js");
  assert.match(cloud, /consumeAuthCallbackFromUrl/);
  assert.match(cloud, /redirect_to=/);
  assert.match(cloud, /resetPassword/);
  assert.match(cloud, /updatePassword/);
  assert.match(cloud, /over_email_send_rate_limit/);
  assert.match(cloud, /deletedObservationIds/);
  assert.match(cloud, /deletedProjectIds/);

  const access = read("../src/CloudAccess.jsx");
  assert.match(access, /Forgot password\?/);
  assert.match(access, /Set a new password/);
  assert.match(access, /setCooldown\(60\)/);
  assert.match(access, /Create a private account to sync/);
});

test("Western Ghats route is included in URL hash validation and deletions are tombstoned", () => {
  const app = read("../src/App.jsx");
  const matches = app.match(/new Set\(\[[^\]]*"western-ghats"[^\]]*\]\)/g) || [];
  assert.ok(matches.length >= 2, "Both hash init and popstate route sets must include western-ghats");
  assert.match(app, /consumeAuthCallbackFromUrl/);
  assert.match(app, /deletedObsRef\.current/);
  assert.match(app, /deletedProjectsRef\.current/);
  assert.match(app, /1\.14\.0/);
});
