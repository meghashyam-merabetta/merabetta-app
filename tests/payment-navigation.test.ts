import test from 'node:test';
import assert from 'node:assert/strict';
import { isGatewayUrl, isPaymentNavigationAllowed, isPaymentReturnUrl } from '../src/services/payment-navigation.ts';
test('payment navigation rejects host spoofing, credentials and unsafe protocols', () => {
  assert.equal(isGatewayUrl('https://smartgateway.hdfcuat.bank.in/pay/test'), true);
  for (const value of ['http://smartgateway.hdfcuat.bank.in/pay', 'https://smartgateway.hdfcuat.bank.in.evil.test/pay', 'https://user@smartgateway.hdfcuat.bank.in/pay', 'javascript:alert(1)', 'https://evil.test']) {
    assert.equal(isGatewayUrl(value), false);
    assert.equal(isPaymentNavigationAllowed(value), false);
  }
  const receipt = 'https://uat.example.test/api/payments/hdfc/return/signed';
  assert.equal(isPaymentNavigationAllowed(receipt + '?status=CHARGED', receipt), true);
  assert.equal(isPaymentNavigationAllowed('https://uat.example.test/other', receipt), false);
  assert.equal(isPaymentNavigationAllowed(receipt + '/evil', receipt), false);
});
test('only the exact HTTPS order return path closes checkout', () => {
  const target = 'https://api.example.test/api/payments/hdfc/return/signed';
  assert.equal(isPaymentReturnUrl(target + '?status=PENDING_VBV', target), true);
  assert.equal(isPaymentReturnUrl(target + '?status=CHARGED', target), true);
  for (const value of [target + '/other', target.replace('/signed', '/another'), target.replace('https:', 'http:'), target.replace('api.example.test', 'api.example.test.evil.test'), target.replace('https://', 'https://user@')]) {
    assert.equal(isPaymentReturnUrl(value, target), false);
  }
  assert.equal(isPaymentReturnUrl(target), false);
});
