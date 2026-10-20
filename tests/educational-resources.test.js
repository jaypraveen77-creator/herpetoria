import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('educational resources include traceable sources and explicit verification limits', async () => {
  const resource = await readFile(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  for (const phrase of ['welfare', 'Diagnostic views', 'Metadata and field notes', 'Diagnostic features', 'Amphibian Species of the World', 'The Reptile Database', 'IUCN Red List']) {
    assert.ok(resource.toLowerCase().includes(phrase.toLowerCase()), `Missing educational resource content: ${phrase}`);
  }
  assert.ok(app.includes('view === "glossary"'), 'Glossary must be reachable from the app view switch');
  assert.ok(app.includes('view === "fieldguide"'), 'Field reference must be reachable from the app view switch');
});
