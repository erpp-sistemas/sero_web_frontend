import test from 'node:test';
import assert from 'node:assert/strict';
import { availableActions, incidentError, incidentLocation } from '../src/scenes/public-services/model.js';
test('only responsible coordinator or superadmin can resolve an attended incident', () => {
  assert.deepEqual(availableActions({ state: 'attention', assignedTo: 42 }, 43, false), ['comment']);
  assert.ok(availableActions({ state: 'attention', assignedTo: 42 }, 42, false).includes('resolve'));
  assert.ok(availableActions({ state: 'attention', assignedTo: 42 }, 43, true).includes('resolve'));
  assert.deepEqual(availableActions({ state: 'resolved' }, 42, false), ['reopen', 'comment']);
});
test('location links are constructed exclusively from finite coordinates', () => {
  assert.equal(incidentLocation({ latitude: 19.5, longitude: -99.2 }), 'https://www.google.com/maps/search/?api=1&query=19.5,-99.2');
  for (const latitude of [null, undefined, NaN, 100, 'https://bad.invalid']) assert.equal(incidentLocation({ latitude, longitude: -99 }), null);
});
test('errors distinguish conflicts, unavailable feature and permission loss', () => {
  assert.match(incidentError({ response: { status: 409 } }), /registro cambió/);
  assert.match(incidentError({ response: { status: 403 } }), /permiso/);
  assert.match(incidentError({ response: { status: 503, data: { code: 'PUBLIC_SERVICES_DISABLED' } } }), /habilitado/);
});
