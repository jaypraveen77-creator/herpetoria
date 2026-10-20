import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
test('remaining dropdowns use themed menus and sidebar is scrollable', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8');
  assert.doesNotMatch(app, /<select\b/);
  assert.match(app, /function FilterSelect/);
  assert.match(css, /\.sidebar\{height:100vh;height:100dvh;overflow-y:auto/);
  assert.match(css, /\.filter-choice-menu/);
  assert.match(app, /disabledOptions=\{form\.group === "Reptile" \? \["Tadpole"\] : \[\]\}/);
});
test('observation ecology fields use the responsive two-column field grid', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  const form = app.slice(app.indexOf('<h2>Habitat and behaviour</h2>'), app.indexOf('<h2>Photographic evidence</h2>'));
  assert.match(form, /<ChoiceSelect label="Habitat"/);
  assert.match(form, /<ChoiceSelect label="Microhabitat"/);
  assert.match(form, /<ChoiceSelect label="Behaviour \/ activity"/);
  assert.match(form, /<ChoiceSelect label="Weather at the observation site"/);
  assert.match(form, /Air temperature \(°C\)/);
  assert.match(form, /Relative humidity \(%\)/);
});
test('standalone interactive cladogram is packaged and includes reference links and caveats', async () => {
  const html = await readFile(path.join(root, 'public/resources/south_indian_herpetofauna_tree.html'), 'utf8');
  const page = await readFile(path.join(root, 'src/Cladogram.jsx'), 'utf8');
  assert.match(page, /south_indian_herpetofauna_species_tree\.html/);
  assert.match(page, /import\.meta\.env\.BASE_URL/);
  assert.match(html, /id="search"/);
  assert.match(html, /id="expand"/);
  assert.match(html, /id="collapse"/);
  assert.match(html, /amphibiansoftheworld\.amnh\.org/);
  assert.match(html, /reptile-database\.reptarium\.cz/);
  assert.match(html, /not a fully resolved, species-level phylogeny/i);
});

test('standalone tree covers every family and genus label in the current checklist', async () => {
  const checklist = JSON.parse(await readFile(path.join(root, 'src/species.json'), 'utf8'));
  const html = await readFile(path.join(root, 'public/resources/south_indian_herpetofauna_tree.html'), 'utf8');
  const names = new Set([...html.matchAll(/\{name:"([^"]+)"/g)].map(match => match[1]));
  for (const field of ['family', 'genus']) {
    const values = new Set(checklist.map(row => String(row[field] || '').replace(/\s*\([^)]*\)$/, '').trim()).filter(Boolean));
    const missing = [...values].filter(value => !names.has(value));
    assert.deepEqual(missing, [], `Missing checklist ${field} labels: ${missing.join(', ')}`);
  }
});

test('research project workspace is wired into navigation and observation records', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  const projects = await readFile(path.join(root, 'src/Projects.jsx'), 'utf8');
  assert.match(app, /view === "projects"/);
  assert.match(app, /Research projects/);
  assert.match(app, /projectId/);
  assert.match(app, /downloadJsonBackup\(records, settings, projects\)/);
  assert.match(projects, /Research questions \/ objectives/);
  assert.match(projects, /Sampling design and methods/);
  assert.match(projects, /Permits, approvals and permissions/);
});
test('field resource dropdowns use the app theme and observation codes appear inline at the end', async () => {
  const app = await readFile(path.join(root, 'src/App.jsx'), 'utf8');
  const resources = await readFile(path.join(root, 'src/ResourcePages.jsx'), 'utf8');
  assert.doesNotMatch(resources, /<select\b/);
  assert.match(resources, /function ResourceSelect/);
  assert.match(app, /themed-select-value.*codes\[selected\].*` \(/);
  assert.match(resources, /Observe first/);
  assert.match(resources, /Quick field check/);
});
