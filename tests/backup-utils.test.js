import test from 'node:test';
import assert from 'node:assert/strict';
import { recordsForCsvExport, createBackupPayload, parseBackupPayload } from '../src/backupUtils.js';

const record = (id, geoPrivacy, latitude = '11.024932', longitude = '76.530220') => ({ id, species: 'Micrixalus fuscus', geoPrivacy, latitude, longitude, notes: 'field note' });

test('CSV privacy export preserves exact open coordinates, rounds obscured coordinates, and omits private coordinates', () => {
  const [open, obscured, privateRecord] = recordsForCsvExport([
    record('open', 'Open'), record('obscured', 'Obscured'), record('private', 'Private')
  ]);
  assert.equal(open.latitude, '11.024932');
  assert.equal(open.longitude, '76.530220');
  assert.equal(obscured.latitude, '11.02');
  assert.equal(obscured.longitude, '76.53');
  assert.equal(privateRecord.latitude, '');
  assert.equal(privateRecord.longitude, '');
  assert.equal(privateRecord.species, 'Micrixalus fuscus');
});

test('CSV export defaults unknown privacy values and invalid coordinate pairs to private', () => {
  const [unknown, incomplete] = recordsForCsvExport([
    record('unknown', 'unexpected'), record('incomplete', 'Open', '11.2', '')
  ]);
  assert.equal(unknown.latitude, '');
  assert.equal(unknown.longitude, '');
  assert.equal(incomplete.latitude, '');
  assert.equal(incomplete.longitude, '');
});

test('JSON backup round-trips records, photographs and settings without obscuring exact coordinates', () => {
  const records = [{ ...record('one', 'Private'), photos: [{ name: 'frog photo.jpg', data: 'data:image/jpeg;base64,AAAA' }] }];
  const parsed = parseBackupPayload(JSON.stringify(createBackupPayload(records, { appName: 'Herpetoria' })));
  assert.deepEqual(parsed.records, records);
  assert.equal(parsed.records[0].latitude, '11.024932');
  assert.equal(parsed.settings.appName, 'Herpetoria');
  assert.equal(parsed.settings.role, 'Field naturalist');
});

test('restore rejects malformed JSON, unsupported format, duplicate IDs and invalid photos', () => {
  assert.throws(() => parseBackupPayload('{bad'), /valid JSON/);
  assert.throws(() => parseBackupPayload({ records: [] }), /supported Herpetoria backup/);
  const base = { format: 'herpetoria-backup', formatVersion: 1, records: [] };
  assert.throws(() => parseBackupPayload({ ...base, records: [record('dup', 'Open'), record('dup', 'Open')] }), /Duplicate record ID/);
  assert.throws(() => parseBackupPayload({ ...base, records: [{ ...record('one', 'Open'), photos: [{ name: 'x', data: 'file://bad' }] }] }), /invalid photograph/);
});

test('restore sanitizes malformed settings and rejects render-unsafe record fields', () => {
  const parsed = parseBackupPayload({
    format: 'herpetoria-backup', formatVersion: 1, records: [record('one', 'Private')],
    settings: { appName: { nested: true }, accent: 'url(javascript:alert(1))', compactMode: 'yes' }
  });
  assert.equal(parsed.settings.appName, 'Herpetoria');
  assert.equal(parsed.settings.accent, '#174b3e');
  assert.equal(parsed.settings.compactMode, false);
  assert.throws(() => parseBackupPayload({
    format: 'herpetoria-backup', formatVersion: 1, records: [{ ...record('bad', 'Private'), species: { element: 'object' } }]
  }), /invalid species field/);
});

test('restore rejects incomplete/out-of-range coordinates, invalid counts and non-image legacy photo URLs', () => {
  const base = { format: 'herpetoria-backup', formatVersion: 1, records: [] };
  assert.throws(() => parseBackupPayload({ ...base, records: [record('pair', 'Open', '11', '')] }), /incomplete coordinate pair/);
  assert.throws(() => parseBackupPayload({ ...base, records: [record('range', 'Open', '91', '76')] }), /out-of-range coordinates/);
  assert.throws(() => parseBackupPayload({ ...base, records: [{ ...record('count', 'Open'), count: '1.2' }] }), /invalid individual count/);
  assert.throws(() => parseBackupPayload({ ...base, records: [{ ...record('legacy-photo', 'Open'), photoData: 'https://example.com/track' }] }), /invalid legacy photograph data/);
});

test('JSON backup preserves research projects and safely handles legacy backups without projects', () => {
  const projects = [{ id: 'p1', name: 'Campus gecko study', status: 'Active', site: 'BU campus', objectives: 'Microhabitat selection' }];
  const payload = createBackupPayload([{ ...record('project-record', 'Private'), projectId: 'p1', projectName: 'Campus gecko study' }], { appName: 'Herpetoria' }, projects);
  const parsed = parseBackupPayload(JSON.stringify(payload));
  assert.equal(parsed.projects[0].name, 'Campus gecko study');
  assert.equal(parsed.records[0].projectId, 'p1');
  assert.equal(parsed.records[0].projectName, 'Campus gecko study');
  const legacy = parseBackupPayload({ format: 'herpetoria-backup', formatVersion: 1, records: [] });
  assert.equal(legacy.projects, undefined);
});
