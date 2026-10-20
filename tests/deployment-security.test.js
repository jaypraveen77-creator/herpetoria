import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = path => readFileSync(new URL(path, import.meta.url), "utf8");

test("deployment bundle includes private Supabase schema and per-user row policies", () => {
  const sql = read("../supabase/schema.sql");
  assert.match(sql, /enable row level security/i);
  assert.match(sql, /auth\.uid\(\)\)\s*=\s*user_id/i);
  assert.match(sql, /herpetoria-private/);
  assert.match(sql, /storage\.foldername\(name\).*auth\.uid/i);
  assert.doesNotMatch(sql, /public\s*=\s*true/i);
});

test("hosted deployment has env example and Netlify SPA routing", () => {
  assert.ok(existsSync(new URL("../.env.example", import.meta.url)));
  assert.ok(existsSync(new URL("../netlify.toml", import.meta.url)));
  const netlify = read("../netlify.toml");
  assert.match(netlify, /command\s*=\s*"npm run build"/);
  assert.match(netlify, /to\s*=\s*"\/index.html"/);
  const env = read("../.env.example");
  assert.match(env, /VITE_SUPABASE_URL/);
  assert.match(env, /VITE_SUPABASE_ANON_KEY/);
  assert.doesNotMatch(env, /SERVICE_ROLE/i);
});

test("private account gate is present and cloud session does not bypass row-level security", () => {
  const app = read("../src/App.jsx");
  const access = read("../src/CloudAccess.jsx");
  const cloud = read("../src/cloudSync.js");
  assert.match(app, /cloudConfigured && !cloudSession/);
  assert.match(access, /signIn/);
  assert.match(cloud, /herpetoria_workspaces/);
  assert.match(cloud, /herpetoria-private/);
  assert.match(cloud, /Authorization: `Bearer \$\{current\.access_token\}`/);
});

test("robots and referrer metadata reduce incidental discovery and referrer leakage", () => {
  const html = read("../index.html");
  const robots = read("../public/robots.txt");
  assert.match(html, /name="robots" content="noindex, nofollow, noarchive"/);
  assert.match(html, /strict-origin-when-cross-origin/);
  assert.match(robots, /Disallow: \/\s*$/m);
});
