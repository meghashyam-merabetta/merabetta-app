import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getInvoicePrecheck,
  hasPdfSignature,
  invoiceCacheKey,
  resolveInvoiceAvailabilityState,
  sanitizeInvoiceFilename,
} from '../src/services/order-invoice-rules.ts';
import type { Order } from '../src/services/store.tsx';

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'MB10000000001',
    date: '2026-12-23T10:00:00.000Z',
    status: 'Delivered',
    total: 999,
    items: [],
    address: 'Pune, Maharashtra',
    slot: '',
    kind: 'products',
    paymentMethod: 'online',
    paymentStatus: 'Paid',
    ...overrides,
  };
}

test('delivered paid and delivered COD orders check backend availability', () => {
  assert.deepEqual(getInvoicePrecheck(makeOrder()), {
    kind: 'check_backend',
    isTestInvoice: false,
  });
  assert.deepEqual(
    getInvoicePrecheck(makeOrder({ paymentMethod: 'cod', paymentStatus: 'COD' })),
    { kind: 'check_backend', isTestInvoice: false },
  );
});

test('undelivered and fulfillment-blocked real orders wait for delivery', () => {
  assert.equal(getInvoicePrecheck(makeOrder({ status: 'Shipped' })).kind, 'awaiting_delivery');
  assert.equal(getInvoicePrecheck(makeOrder({ fulfillmentBlocked: true })).kind, 'awaiting_delivery');
});

test('cancelled, returned, refunded, pending, failed, and lab orders follow eligibility rules', () => {
  assert.equal(getInvoicePrecheck(makeOrder({ status: 'Cancelled' })).kind, 'unavailable');
  assert.equal(getInvoicePrecheck(makeOrder({ refundStatus: 'initiated' })).kind, 'unavailable');
  assert.equal(getInvoicePrecheck(makeOrder({ paymentStatus: 'Pending' })).kind, 'hidden');
  assert.equal(getInvoicePrecheck(makeOrder({ paymentStatus: 'Failed' })).kind, 'hidden');
  assert.equal(getInvoicePrecheck(makeOrder({ kind: 'labs' })).kind, 'hidden');
});

test('paid sandbox test orders check backend as test invoices; unpaid/COD test orders stay hidden', () => {
  assert.deepEqual(
    getInvoicePrecheck(makeOrder({ isTestOrder: true, status: 'Confirmed', paymentStatus: 'CHARGED' })),
    { kind: 'check_backend', isTestInvoice: true },
  );
  assert.equal(
    getInvoicePrecheck(makeOrder({ isTestOrder: true, paymentMethod: 'cod', paymentStatus: 'COD' })).kind,
    'hidden',
  );
});

test('PDF signature, filename sanitization, availability resolution, and cache keys work', () => {
  assert.equal(hasPdfSignature(btoa('%PDF-1.4\n...')), true);
  assert.equal(hasPdfSignature(btoa('<html>not pdf</html>')), false);
  assert.equal(sanitizeInvoiceFilename('Invoice-MB10000000001.pdf', 'MB10000000001', false), 'Invoice-MB10000000001.pdf');
  assert.equal(sanitizeInvoiceFilename('../evil.pdf', 'MB10000000001', false), 'Merabetta-Invoice-MB10000000001.pdf');
  assert.equal(sanitizeInvoiceFilename(undefined, 'MB10000000001', true), 'Test-Invoice-MB10000000001.pdf');
  assert.deepEqual(resolveInvoiceAvailabilityState(makeOrder(), { available: true }), {
    status: 'available',
    isTestInvoice: false,
  });
  const k1 = invoiceCacheKey('cust-1', makeOrder());
  const k2 = invoiceCacheKey('cust-2', makeOrder());
  assert.notEqual(k1, k2);
});
