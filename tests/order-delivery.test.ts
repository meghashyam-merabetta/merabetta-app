import test from 'node:test';
import assert from 'node:assert/strict';
import { orderDelivery } from '../src/services/order-delivery.ts';

test('delivered orders remain visible when AWB or live tracking is unavailable', () => {
  const deliveryTracking = { status: 'delivered', deliveredAt: '2026-12-10T10:00:00Z', returnEligibleUntil: '2026-12-17T10:00:00Z' };
  const result = orderDelivery({ status: 'Delivered', deliveryTracking });
  assert.equal(result.delivered, true);
  assert.equal(result.deliveredAt, deliveryTracking.deliveredAt);
  assert.equal(result.returnEligibleUntil, deliveryTracking.returnEligibleUntil);
});

test('unknown delivery date is never inferred from order date or current time', () => {
  const result = orderDelivery({ status: 'Delivered' });
  assert.equal(result.delivered, true);
  assert.equal(result.deliveredAt, null);
  assert.equal(result.returnEligibleUntil, null);
  assert.equal(orderDelivery({ status: 'Out for delivery' }).delivered, false);
});

test('provider delivered status aliases and saved delivery data are reconciled', () => {
  assert.equal(orderDelivery({ status: 'Shipped' }, { status: 'DL' }).delivered, true);
  assert.equal(orderDelivery({ status: 'Delivered', deliveryTracking: { deliveredAt: '2026-12-10T10:00:00Z' } }, { status: 'unknown' }).deliveredAt, '2026-12-10T10:00:00Z');
});
