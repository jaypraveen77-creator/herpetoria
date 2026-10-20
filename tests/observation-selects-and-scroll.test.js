import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('observation ecological metadata uses themed dropdowns and includes a group-restricted tadpole stage', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  assert.match(app, /const lifeStages = \["Uncertain", "Egg", "Tadpole", "Juvenile", "Adult"\]/);
  for (const label of ['Life stage', 'Identification confidence', 'Habitat', 'Microhabitat', 'Behaviour \/ activity', 'Weather at the observation site']) {
    assert.ok(app.includes(`label="${label}"`), `Expected list selection for ${label}`);
  }
  assert.match(app, /function ChoiceSelect\([\s\S]*?themed-select-trigger/);
  assert.match(app, /disabledOptions=\{form.group === "Reptile" \? \["Tadpole"\] : \[\]\}/);
  assert.match(app, /const microhabitatShortCodes = \{/);
  assert.match(app, /const behaviourShortCodes = \{/);
  assert.ok(!app.includes('ChoiceChips label="Life stage"'));
  assert.ok(!app.includes('ChoiceChips label="Habitat"'));
});
test('changing navigation view resets the page scroll position', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  assert.match(app, /useEffect\(\(\) => \{\s*window\.scrollTo\(\{ top: 0, left: 0, behavior: "auto" \}\);[\s\S]*?\}, \[view\]\);/);
});
