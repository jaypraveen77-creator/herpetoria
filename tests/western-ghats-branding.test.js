import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('Herpetoria logo asset is packaged and used in desktop and mobile branding', () => {
  assert.ok(fs.existsSync(path.join(root, 'public/images/herpetoria-logo.png')));
  const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8');
  assert.match(app, /className="brand-logo"/);
  assert.match(app, /className="mobile-logo"/);
});
test('Western Ghats Explorer is wired into navigation and has all ten sections', () => {
  const app = fs.readFileSync(path.join(root, 'src/App.jsx'), 'utf8');
  const page = fs.readFileSync(path.join(root, 'src/WesternGhats.jsx'), 'utf8');
  assert.match(app, /view === "western-ghats"/);
  assert.match(app, /WesternGhats activeSection=/);
  for (const section of ['overview','regions','peaks','gaps','habitats','forest-types','geology','watersheds','biogeography','protected-areas']) assert.ok(page.includes(`"${section}"`), `Missing Western Ghats section: ${section}`);
  for (const url of ['https://whc.unesco.org/en/list/1342/','https://indiaflora-ces.iisc.ac.in/vegetation.php']) assert.ok(page.includes(url));
});
test('standalone cladogram uses the Herpetoria green-and-white theme and includes logo', () => {
  const html = fs.readFileSync(path.join(root, 'public/resources/south_indian_herpetofauna_species_tree.html'), 'utf8');
  assert.match(html, /--accent:#174b3e/);
  assert.match(html, /herpetoria-logo\.png/);
  assert.doesNotMatch(html, /prefers-color-scheme:dark/);
});
