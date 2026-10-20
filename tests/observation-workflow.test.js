import test from 'node:test';
import assert from 'node:assert/strict';
import { validateObservation } from '../src/observationValidation.js';
import { normalizeObservationRecords } from '../src/observationData.js';

const valid = {
  species: 'Micrixalus fuscus', observedAt: '2026-10-19T17:30', count: '1',
  temperature: '', humidity: '', latitude: '11.024932', longitude: '76.530220'
};

test('accepts a valid observation and allows both coordinates to be blank', () => {
  assert.equal(validateObservation(valid), null);
  assert.equal(validateObservation({ ...valid, latitude: '', longitude: '' }), null);
});

test('requires a species or temporary identification label', () => {
  assert.match(validateObservation({ ...valid, species: '  ' }), /scientific name/);
});

test('rejects incomplete coordinate pairs and out-of-range coordinates', () => {
  assert.match(validateObservation({ ...valid, longitude: '' }), /both latitude and longitude/);
  assert.match(validateObservation({ ...valid, latitude: '90.01' }), /latitude between -90 and 90/);
  assert.match(validateObservation({ ...valid, longitude: '-180.01' }), /longitude between -180 and 180/);
  assert.equal(validateObservation({ ...valid, latitude: '-90', longitude: '180' }), null);
});

test('rejects impossible calendar dates, fractional counts and invalid weather measurements', () => {
  assert.match(validateObservation({ ...valid, observedAt: '2026-02-31T17:30' }), /valid observation date/);
  assert.match(validateObservation({ ...valid, count: '1.5' }), /whole number/);
  assert.match(validateObservation({ ...valid, temperature: '61' }), /temperature between -10 and 60/);
  assert.match(validateObservation({ ...valid, humidity: '101' }), /humidity must be between 0 and 100/);
});

test('normalizes legacy records additively without inventing timestamps or duplicating photo data', () => {
  const legacy = { id: 'legacy-1', species: 'Hemidactylus frenatus', observedAt: '2026-10-01T20:30', photoName: 'old.jpg', photoData: 'data:image/jpeg;base64,AAAA', notes: 'preserve me', lifeStage: 'Tadpole' };
  const migrated = normalizeObservationRecords([legacy])[0];
  assert.equal(migrated.id, legacy.id);
  assert.equal(migrated.notes, legacy.notes);
  assert.equal(migrated.photoData, legacy.photoData);
  assert.deepEqual(migrated.photos, []);
  assert.equal(migrated.createdAt, null);
  assert.equal(migrated.updatedAt, null);
  assert.equal(migrated.lifeStage, 'Tadpole');
  assert.equal(normalizeObservationRecords([{ group: 'Reptile', lifeStage: 'Tadpole' }])[0].lifeStage, 'Uncertain');
  assert.equal(migrated.schemaVersion, 2);
  assert.equal(migrated.habitatCode, '');
  const coded = normalizeObservationRecords([{ habitat: 'Scrub forest', microhabitat: 'Leaf litter' }])[0];
  assert.equal(coded.habitatCode, 'SF');
  assert.equal(coded.microhabitatCode, 'LL');
});

test('does not downgrade a record carrying a newer schema marker', () => {
  assert.equal(normalizeObservationRecords([{ id: 'future', schemaVersion: 3 }])[0].schemaVersion, 3);
});


test('normalizes legacy observations missing group and location without throwing', () => {
  const record = normalizeObservationRecords([{ id: 'legacy-no-fields', species: 'Unknown species' }])[0];
  assert.equal(record.group, 'Unclassified');
  assert.equal(record.location, '');
});
