import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('Ophiophagus kalinga IUCN value is normalised to VU', async () => {
  const taxa = JSON.parse(await readFile(path.join(root, 'src/species.json'), 'utf8'));
  const taxon = taxa.find(item => item.scientificName === 'Ophiophagus kalinga');
  assert.equal(taxon?.iucn, 'VU');
});
test('place search requests English labels and fills coordinates from selected place', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  assert.match(app, /accept-language=en/);
  assert.match(app, /"Accept-Language": "en"/);
  assert.match(app, /latitude: Number\.isFinite\(latitude\) \? latitude\.toFixed\(6\)/);
  assert.match(app, /longitude: Number\.isFinite\(longitude\) \? longitude\.toFixed\(6\)/);
});
test('observation log list omits habitat, microhabitat, weather and temperature metadata', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  const recordDetails = app.match(/<div className="record-details">([\s\S]*?)<\/div>/)?.[1] || '';
  assert.ok(recordDetails, 'observation record details should still show concise list metadata');
  assert.doesNotMatch(recordDetails, /r\.habitat|r\.microhabitat|r\.temperature|r\.weather/);
});
test('field reference has group, family, genus and IUCN filters and dash placeholders', async () => {
  const resource = await readFile(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  assert.match(resource, /label="Family"/);
  assert.match(resource, /label="Genus"/);
  assert.match(resource, /label="IUCN status"/);
  assert.match(resource, /\['Diagnostic features','-'\]/);
  assert.match(resource, /sp\.scientificName === 'Ophiophagus kalinga' \? 'VU'/);
});
test('photo and cladogram assets exist and use Vite base-aware paths', async () => {
  const resource = await readFile(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  const tree = await readFile(path.join(root, 'src/Cladogram.jsx'), 'utf8');
  for (const file of ['ethical-herping-frog.jpg','id-photography-lizard.jpg','id-photography-head-detail.jpg','id-photography-habitat.jpg']) {
    await readFile(path.join(root, 'public/images/resources', file));
  }
  await readFile(path.join(root, 'public/resources/south_indian_herpetofauna_species_tree.html'));
  assert.match(resource, /import\.meta\.env\.BASE_URL/);
  assert.match(tree, /import\.meta\.env\.BASE_URL/);
});
