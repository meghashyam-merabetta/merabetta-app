import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canDownloadSeniorLivingInvoice,
  formatSeniorLivingAmount,
  formatSeniorLivingDate,
  formatSeniorLivingPaymentStatus,
  formatSeniorLivingSubscriptionStatus,
  unavailableSeniorLivingInvoiceMessage,
} from '../src/services/senior-living-orders.ts';
import type { SeniorLivingSubscriptionPurchase } from '../src/services/senior-living-api.ts';

function makePurchase(
  overrides: Partial<SeniorLivingSubscriptionPurchase> = {},
): SeniorLivingSubscriptionPurchase {
  return {
    subscriptionId: 'sub_1',
    checkoutId: 'SL10000000001',
    planCode: 'SENIOR_LIVING_6M',
    planName: 'Senior Living Plus',
    subscriptionStatus: 'active',
    paymentStatus: 'CHARGED',
    purchaseDate: '2026-12-25T10:00:00.000Z',
    startsAt: '2026-12-25T10:00:00.000Z',
    expiresAt: '2027-06-25T10:00:00.000Z',
    amountPaidPaise: 99900,
    currency: 'INR',
    isTestOrder: false,
    invoiceAvailable: true,
    ...overrides,
  };
}

test('subscription and payment statuses format accurately', () => {
  assert.deepEqual(formatSeniorLivingSubscriptionStatus('active'), {
    label: 'Active',
    tone: 'active',
  });
  assert.deepEqual(formatSeniorLivingPaymentStatus('CHARGED'), {
    label: 'Paid',
    tone: 'paid',
  });
  assert.deepEqual(formatSeniorLivingPaymentStatus('PENDING_VBV'), {
    label: 'Pending',
    tone: 'pending',
  });
  assert.deepEqual(formatSeniorLivingPaymentStatus('JUSPAY_DECLINED'), {
    label: 'Failed',
    tone: 'failed',
  });
});

test('amount and date formatting match INR and Asia/Kolkata', () => {
  assert.match(formatSeniorLivingAmount(99900, 'INR'), /999\.00/);
  assert.match(formatSeniorLivingDate('2026-12-25T10:00:00.000Z'), /25 Dec 2026/);
});

test('invoice download eligibility and unavailable messages behave properly', () => {
  assert.equal(canDownloadSeniorLivingInvoice(makePurchase()), true);
  assert.equal(canDownloadSeniorLivingInvoice(makePurchase({ invoiceAvailable: false })), false);
  assert.equal(canDownloadSeniorLivingInvoice(makePurchase({ checkoutId: '  ' })), false);
  assert.equal(
    unavailableSeniorLivingInvoiceMessage(makePurchase({ paymentStatus: 'PENDING' })),
    'Invoice will be available once payment is confirmed.',
  );
  assert.equal(
    unavailableSeniorLivingInvoiceMessage(makePurchase({ paymentStatus: 'FAILED', subscriptionStatus: 'failed' })),
    'Invoice is unavailable for unpaid, failed, or cancelled subscriptions.',
  );
});
