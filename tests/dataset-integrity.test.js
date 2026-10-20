import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('species checklist has the expected shape and no exact duplicate scientific-name strings', async () => {
  const species = JSON.parse(await readFile(path.join(root, 'src/species.json'), 'utf8'));
  assert.ok(Array.isArray(species));
  assert.equal(species.length, 618);
  assert.ok(species.every(row => row && typeof row.scientificName === 'string' && row.scientificName.trim()));
  const names = species.map(row => row.scientificName.trim());
  assert.equal(new Set(names).size, names.length);
  assert.ok(species.every(row => ['Amphibian', 'Reptile'].includes(row.group)));
});

test('each primary navigation view has a matching render branch', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  for (const view of ['observations', 'new', 'inventory', 'ethical', 'photography', 'fieldguide', 'glossary', 'classification', 'settings']) {
    assert.ok(app.includes(`view === "${view}"`) || (view === 'observations' && app.includes('My observations')), `Missing render branch for ${view}`);
  }
  assert.ok(app.includes('aria-label="Main navigation"'));
});


test('known checklist data cleanups are present and names preserve intended casing', async () => {
  const fs = await import('node:fs');
  const taxa = JSON.parse(fs.readFileSync(new URL('../src/species.json', import.meta.url), 'utf8'));
  const byName = name => taxa.find(t => t.scientificName === name);
  assert.equal(byName('Duttaphrynus silentvalleyensis').commonName, 'Silent Valley toad');
  assert.equal(byName('Sitana marudhamneydhal').commonName, 'Serrated Fan-throated Lizard');
  assert.equal(byName('Lycodon fasciolatus').iucn, '');
  assert.equal(byName('Gerrhopilus beddomei').genus, 'Gerrhopilus');
  assert.equal(byName('Microhyla kodial').commonName, 'Mangaluru Narrow-mouthed Frog');
  assert.equal(byName('Plectrurus guentheri').commonName, "Günther's Burrowing Snake");
  assert.equal(byName('Sibynophis subpunctatus').family, 'Colubridae');
  assert.equal(byName('Rhabdops olivaceus').family, 'Natricidae');
  const commonNames = taxa.map(t => t.commonName).filter(Boolean);
  assert.equal(commonNames.length, new Set(commonNames).size, 'common names should be disambiguated');
});
