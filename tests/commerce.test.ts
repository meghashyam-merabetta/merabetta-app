import test from "node:test";
import assert from "node:assert/strict";
import { totals, isEmail, verifyDemoOtp } from "../src/services/commerce.ts";
test("empty cart never incurs delivery charges", () =>
  assert.deepEqual(totals([], {code:"TEST",scope:"both",percent:20,max_discount_paise:20000}), {
    subtotal: 0,
    mrp: 0,
    discount: 0,
    delivery: 0,
    handling: 0,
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
      {code:"TEST",scope:"both",percent:20,max_discount_paise:20000},
    ),
    {
      subtotal: 353,
      mrp: 521,
      discount: 71,
      delivery: 40,
      handling: 0,
      total: 322,
      savings: 239,
    },
  ));
test("coupon is capped and shipping is free above threshold", () => {
  const bill = totals([{ price: 1499, mrp: 2199, quantity: 2 }], {code:"TEST",scope:"both",percent:20,max_discount_paise:20000});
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
test("lab coupon uses offer prices and charges collection below discounted 599", () => {
  const coupon = { code: "LAB10", scope: "labs" as const, percent: 10, max_discount_paise: 10000 };
  const items = [{ price: 100, mrp: 199, quantity: 3 }];
  const bill = totals(items, coupon, "labs");
  assert.equal(bill.discount, 30);
  assert.equal(bill.delivery, 150);
  assert.equal(bill.total, 420);
  assert.equal(totals(items, null, "labs").total, 450);
  assert.equal(totals([{price:599,mrp:599,quantity:1}], null, "labs").delivery, 0);
  assert.equal(totals([{price:599,mrp:599,quantity:1}], coupon, "labs").delivery, 150);
});
test("demo code must match and expires after five minutes", () => {
  assert.ok(verifyDemoOtp("123456", 1000, 2000));
  assert.equal(verifyDemoOtp("000000", 1000, 2000), false);
  assert.equal(verifyDemoOtp("123456", 1000, 301000), false);
  assert.equal(verifyDemoOtp("123456", 1000, 999), false);
});
