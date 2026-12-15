import test from 'node:test';
import assert from 'node:assert/strict';
import { newAnnouncements, notificationKey, rememberSnapshot, sortNotifications, validInbox } from '../src/components/notifications/model.js';
const sos = { id: '00000000-0000-4000-8000-000000000001', type: 'sos', placeId: 8, createdAt: '2026-12-09T16:00:00Z', state: 'new' };
const ticket = { ...sos, id: '00000000-0000-4000-8000-000000000002', type: 'support', folio: 1, state: 'open' };
test('startup alerts open SOS, seeds existing tickets and deduplicates reloaded and repeated snapshots', () => {
  const items = [sos, ticket];
  assert.deepEqual(newAnnouncements(items, {}), [sos]);
  const memory = rememberSnapshot({}, items, ['sos', 'support']);
  assert.deepEqual(newAnnouncements(items, memory), []);
  const newer = { ...ticket, id: '00000000-0000-4000-8000-000000000003' };
  assert.deepEqual(newAnnouncements([...items, newer], memory), [newer]);
  assert.equal(notificationKey(sos), 'sos:' + sos.id);
});
test('failed sources do not seed their first successful snapshot; closed or resolved cases do not popup', () => {
  const memory = rememberSnapshot({}, [sos], ['sos']);
  assert.deepEqual(newAnnouncements([ticket], memory), []);
  assert.deepEqual(newAnnouncements([{ ...sos, state: 'closed' }, { ...ticket, state: 'resolved' }], { initializedTypes: ['sos', 'support'] }), []);
});
test('unread identity separates sources; reading does not change server state and memory stays bounded', () => {
  const memory = rememberSnapshot({ read: [notificationKey(ticket)], announced: Array.from({ length: 2500 }, (_, i) => String(i)) }, [sos, ticket], ['sos','support']);
  assert.equal(memory.announced.length, 2000);
  assert.deepEqual(memory.read, [notificationKey(ticket)]);
  assert.equal(ticket.state, 'open');
});
test('foreign session, malformed inbox and invalid coordinates/plaza are rejected before display', () => {
  const data = { userId: 42, capabilities: { sos: true, support: true }, unavailable: [], truncated: [], items: [sos, ticket] };
  assert.equal(validInbox(data, 42), true);
  assert.equal(validInbox(data, 43), false);
  assert.equal(validInbox({ ...data, items: [{ ...sos, placeId: -1 }] }, 42), false);
  assert.equal(validInbox({ ...data, items: [{ ...sos, id: '../path' }] }, 42), false);
  assert.equal(validInbox({ ...data, unavailable: ['private'] }, 42), false);
});
test('urgent SOS take precedence and each source is ordered by real reception time', () => {
  assert.deepEqual(sortNotifications([{ ...ticket, createdAt: '2026-12-10T12:00:00Z' }, sos]).map((n) => n.type), ['sos','support']);
});
