import test from 'node:test';
import assert from 'node:assert/strict';
import { orderLabel, orderDate, newestOrdersFirst } from '../src/services/order-presentation.ts';

test('lab labels never fall back to the internal UUID', () => {
  assert.equal(orderLabel({id:'internal-uuid',kind:'labs',providerBookingId:'12345'}), 'Booking #12345');
  assert.equal(orderLabel({id:'internal-uuid',kind:'labs'}), 'Booking pending');
  assert.equal(orderLabel({id:'internal-uuid'}, true), 'Booking pending');
  assert.equal(orderLabel({id:'MB123',kind:'products'}), 'Order #MB123');
  assert.equal(orderLabel({id:'MBlegacy',orderNumber:'MB26102200005',kind:'products'}), 'Order #MB26102200005');
});
test('orders use creation time descending, with invalid dates last', () => {
  const orders = [{ date: '2026-01-01T10:00:00Z' }, { date: 'invalid' }, { date: '2026-01-01T12:00:00Z' }];
  assert.deepEqual(newestOrdersFirst(orders).map(order => order.date), ['2026-01-01T12:00:00Z', '2026-01-01T10:00:00Z', 'invalid']);
  assert.equal(orders[0].date, '2026-01-01T10:00:00Z');
});
test('dates display in India time and invalid dates have a readable fallback', () => {
  const label = orderDate('2026-10-17T20:00:00Z');
  assert.match(label, /18 Oct 2026/);
  assert.match(label, /01:30 am/i);
  assert.doesNotMatch(label, /IST/);
  assert.equal(orderDate('invalid'), 'Date unavailable');
});
