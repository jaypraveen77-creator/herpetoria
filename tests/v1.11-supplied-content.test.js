import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('supplied South Indian species tree HTML and data are included in public resources', () => {
  const htmlPath = path.join(root, 'public/resources/south_indian_herpetofauna_species_tree.html');
  const dataPath = path.join(root, 'public/resources/south_indian_herpetofauna_tree_data.json');
  assert.ok(fs.statSync(htmlPath).size > 300_000);
  const data = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
  assert.equal(data.counts.species, 618);
  assert.equal(data.counts.amphibians, 255);
  assert.equal(data.counts.reptiles, 363);
  assert.equal(data.counts.families, 30);
  assert.equal(data.counts.genera, 109);
});

test('Cladogram page embeds the supplied tree and offers source data downloads', () => {
  const source = fs.readFileSync(path.join(root, 'src/Cladogram.jsx'), 'utf8');
  assert.match(source, /south_indian_herpetofauna_species_tree\.html/);
  assert.match(source, /south_indian_herpetofauna_tree_data\.json/);
  assert.match(source, /<iframe/);
});

test('Photography for Identification includes user-supplied diagnostic guidance and checklist', () => {
  const source = fs.readFileSync(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  assert.match(source, /export function PhotographyResource\(\)/);
  assert.match(source, /Whole-animal and habitat views/);
  assert.match(source, /Diagnostic views/);
  assert.match(source, /Metadata and field notes/);
  assert.match(source, /Before requesting an identification/);
  assert.match(source, /Remove precise GPS metadata before publicly sharing sensitive records/);
});
