import test from "node:test";
import assert from "node:assert/strict";
import { totals, isEmail, verifyDemoOtp } from "../src/services/commerce.ts";
test("empty cart never incurs delivery charges", () =>
  assert.deepEqual(totals([], true), {
    subtotal: 0,
    mrp: 0,
    discount: 0,
    delivery: 0,
    total: 0,
    savings: 0,
  }));
test("quantities, discounts and delivery reconcile", () =>
  assert.deepEqual(
    totals(
      [
        { price: 52, mrp: 86, quantity: 2 },
        { price: 249, mrp: 349, quantity: 1 },
      ],
      true,
    ),
    {
      subtotal: 353,
      mrp: 521,
      discount: 71,
      delivery: 40,
      total: 322,
      savings: 239,
    },
  ));
test("coupon is capped and shipping is free above threshold", () => {
  const bill = totals([{ price: 1499, mrp: 2199, quantity: 2 }], true);
  assert.equal(bill.discount, 200);
  assert.equal(bill.delivery, 0);
  assert.equal(bill.total, 2798);
});
test("free delivery begins at exactly 499", () =>
  assert.equal(
    totals([{ price: 499, mrp: 499, quantity: 1 }], false).delivery,
    0,
  ));
test("email validation rejects missing domain and spaces", () => {
  assert.ok(isEmail("person@example.com"));
  for (const x of ["bad", "p@", "p@a", "p x@example.com"])
    assert.equal(isEmail(x), false);
});
test("demo code must match and expires after five minutes", () => {
  assert.ok(verifyDemoOtp("123456", 1000, 2000));
  assert.equal(verifyDemoOtp("000000", 1000, 2000), false);
  assert.equal(verifyDemoOtp("123456", 1000, 301000), false);
  assert.equal(verifyDemoOtp("123456", 1000, 999), false);
});
