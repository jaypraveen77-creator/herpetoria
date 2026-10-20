import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('expanded glossary retains source categories and core field terms', async () => {
  const data = JSON.parse(await readFile(path.join(root, 'src/glossaryData.json'), 'utf8'));
  assert.ok(data.length >= 150, `Expected the full glossary, found ${data.length} entries`);
  for (const term of ['Tadpole', 'Microhabitat', 'Detection probability', 'Adaptive radiation', 'Ethical herping', 'GPS accuracy', 'Photographic voucher']) {
    assert.ok(data.some(item => item.term === term), `Missing glossary term: ${term}`);
  }
  assert.ok(new Set(data.map(item => item.category)).size >= 10, 'Expected the ten source sections');
});
test('ethical herping and identification photography use local illustrative images', async () => {
  const resource = await readFile(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  assert.match(resource, /ethical-herping-frog\.jpg/);
  assert.match(resource, /id-photography-lizard\.jpg/);
  assert.match(resource, /id-photography-head-detail\.jpg/);
  assert.match(resource, /id-photography-habitat\.jpg/);
  assert.match(resource, /not a verified species record/i);
  for (const file of ['ethical-herping-frog.jpg','id-photography-lizard.jpg','id-photography-head-detail.jpg','id-photography-habitat.jpg']) {
    await access(path.join(root, 'public/images/resources', file));
  }
});
