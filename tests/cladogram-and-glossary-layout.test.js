import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('glossary renders one section heading per group instead of repeating category on each term', async () => {
  const resource = await readFile(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  assert.match(resource, /className="glossary-section-heading">\{group\.name\}/);
  assert.match(resource, /className="glossary-entry"[\s\S]*?<h3>\{item\.term\}<\/h3>/);
  assert.doesNotMatch(resource, /<span className="glossary-category">\{item\.category\}<\/span>/);
});
test('Cladogram has a dedicated navigation route and cited evolutionary references', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  const tree = await readFile(path.join(root, 'src/Cladogram.jsx'), 'utf8');
  assert.match(app, /navigate\("cladogram"\)/);
  assert.match(app, /view === "cladogram"/);
  assert.match(tree, /south_indian_herpetofauna_species_tree\.html/);
  assert.match(tree, /south_indian_herpetofauna_tree_data\.json/);
  assert.match(tree, /<iframe/);
  assert.match(tree, /amphibiansoftheworld\.amnh\.org/);
  assert.match(tree, /reptile-database\.reptarium\.cz/);
  assert.match(tree, /not a fully resolved species phylogeny/i);
});
