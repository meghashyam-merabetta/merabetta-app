import test from 'node:test';
import assert from 'node:assert/strict';
import { isRazorpayLaunch, isRazorpayResult } from '../src/services/razorpay-validation.ts';

test('launch requires a valid server-provided key, order, currency and integer amount', () => {
  const launch = { key: 'rzp_test_abc123', order_id: 'order_abc123', amount: 12345, currency: 'INR' };
  assert.equal(isRazorpayLaunch(launch), true);
  assert.equal(isRazorpayLaunch({ ...launch, amount: 1.5 }), false);
  assert.equal(isRazorpayLaunch({ ...launch, currency: 'USD' }), false);
});

test('SDK callback must match the original provider order', () => {
  const result = { razorpay_order_id: 'order_abc123', razorpay_payment_id: 'pay_abc123', razorpay_signature: 'a'.repeat(64) };
  assert.equal(isRazorpayResult(result, 'order_abc123'), true);
  assert.equal(isRazorpayResult(result, 'order_other'), false);
  assert.equal(isRazorpayResult({ ...result, razorpay_signature: 'invalid' }, 'order_abc123'), false);
});
