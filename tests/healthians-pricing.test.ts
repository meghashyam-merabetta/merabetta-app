import test from 'node:test';
import assert from 'node:assert/strict';
import { totals } from '../src/services/commerce.ts';

test('Healthians retains master decimals and rounds only final payable rupees', () => {
  const bill = totals([{ price: 449.1, mrp: 1497, quantity: 1, labId: 'healthians' }], null, 'labs');
  assert.equal(bill.subtotal, 449.1);
  assert.equal(bill.delivery, 150);
  assert.equal(bill.total, 599);
  assert.equal(bill.roundOff, -0.1);
});

test('Healthians rounds combined items, not individual master prices', () => {
  const bill = totals([{ price: 449.1, mrp: 1497, quantity: 1, labId: 'healthians' }, { price: 498.9, mrp: 1663, quantity: 1, labId: 'healthians' }], null, 'labs');
  assert.equal(bill.total, 948);
  assert.equal(bill.delivery, 0);
});

test('other labs retain decimal totals', () => {
  assert.equal(totals([{ price: 449.1, mrp: 1497, quantity: 1, labId: 'redcliffe' }], null, 'labs').total, 599.1);
});
