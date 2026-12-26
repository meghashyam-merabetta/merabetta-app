import type { Order } from './store';

export type InvoicePrecheck =
  | { kind: 'check_backend'; isTestInvoice: boolean }
  | { kind: 'awaiting_delivery'; message: string }
  | { kind: 'unavailable'; message: string }
  | { kind: 'hidden' };

export type InvoiceAvailabilityState =
  | { status: 'idle' }
  | { status: 'checking' }
  | { status: 'available'; isTestInvoice: boolean }
  | { status: 'unavailable'; message: string; isTestInvoice?: boolean }
  | { status: 'error'; message: string };

const TERMINAL_UNAVAILABLE_STATUS = /^(cancelled|canceled|returned|refunded)$/i;
const ACTIVE_REFUND_STATUS = /^(initiated|processing|pending|refunded|completed)$/i;
const PENDING_OR_FAILED_PAYMENT = /^(pending|failed|awaiting confirmation|payment pending)$/i;

export function isSandboxTestOrder(order: Order): boolean {
  return (
    order.isTestOrder === true ||
    String(order.paymentEnvironment ?? '').trim().toLowerCase() === 'sandbox'
  );
}

/**
 * Client-side precheck optimization before querying `/orders/:id/invoice-availability`.
 * Backend eligibility remains authoritative.
 */
export function getInvoicePrecheck(order: Order): InvoicePrecheck {
  if (order.kind === 'labs' || order.providerBookingId) {
    return { kind: 'hidden' };
  }

  const cod = order.paymentMethod === 'cod';
  const normalizedStatus = String(order.status ?? '').trim();
  const paymentStatus = String(order.paymentStatus ?? '').trim();
  const refundStatus = String(order.refundStatus ?? '').trim();
  const trackingStatus = String(order.deliveryTracking?.status ?? '').trim().toLowerCase();

  if (
    order.cancelled === true ||
    TERMINAL_UNAVAILABLE_STATUS.test(normalizedStatus) ||
    ACTIVE_REFUND_STATUS.test(refundStatus)
  ) {
    return {
      kind: 'unavailable',
      message: 'Invoice is unavailable for cancelled, returned, or refunded orders.',
    };
  }

  if (/^failed$/i.test(paymentStatus) || (!cod && PENDING_OR_FAILED_PAYMENT.test(paymentStatus))) {
    return { kind: 'hidden' };
  }

  const paidOnline = !cod && (/^paid$/i.test(paymentStatus) || /^charged$/i.test(paymentStatus));

  if (isSandboxTestOrder(order)) {
    if (paidOnline) {
      return { kind: 'check_backend', isTestInvoice: true };
    }
    return { kind: 'hidden' };
  }

  const paidOrCod = paidOnline || cod || /^cod$/i.test(paymentStatus);
  if (!paidOrCod) {
    return { kind: 'hidden' };
  }

  if (order.fulfillmentBlocked) {
    return {
      kind: 'awaiting_delivery',
      message: 'Invoice will be available after delivery.',
    };
  }

  const isDelivered = trackingStatus === 'delivered' || /^delivered$/i.test(normalizedStatus);
  if (!isDelivered) {
    return {
      kind: 'awaiting_delivery',
      message: 'Invoice will be available after delivery.',
    };
  }

  return { kind: 'check_backend', isTestInvoice: false };
}

export function resolveInvoiceAvailabilityState(
  order: Order,
  result: { available: boolean; testInvoice?: boolean; isTestInvoice?: boolean } | null | undefined,
): InvoiceAvailabilityState {
  const isTest = Boolean(
    result?.testInvoice || result?.isTestInvoice || isSandboxTestOrder(order),
  );
  if (result?.available === true) {
    return { status: 'available', isTestInvoice: isTest };
  }
  return {
    status: 'unavailable',
    isTestInvoice: isTest,
    message: isTest
      ? 'Test invoice is unavailable for this sandbox checkout.'
      : 'Invoice is currently unavailable for this order.',
  };
}

export function invoiceCacheKey(accountId: string, order: Order): string {
  return [
    accountId || 'anon',
    order.id,
    order.status,
    order.paymentStatus ?? '',
    order.paymentMethod ?? '',
    order.paymentEnvironment ?? '',
    order.isTestOrder ? '1' : '0',
    order.fulfillmentBlocked ? '1' : '0',
    order.deliveryTracking?.status ?? '',
    order.deliveryTracking?.deliveredAt ?? '',
    order.refundStatus ?? '',
    order.cancelled ? '1' : '0',
  ].join('|');
}

export function sanitizeInvoiceFilename(
  rawName: string | undefined,
  orderId: string,
  isTestInvoice: boolean,
): string {
  const safeId = orderId.replace(/[^a-zA-Z0-9_-]/g, '_') || 'order';
  const fallback = `${isTestInvoice ? 'Test-Invoice' : 'Merabetta-Invoice'}-${safeId}.pdf`;
  if (rawName && /^[a-zA-Z0-9_. -]+\.pdf$/i.test(rawName.trim())) {
    return rawName.trim();
  }
  return fallback;
}

export function hasPdfSignature(base64: string): boolean {
  const trimmed = base64.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('JVBERi0')) return true;
  try {
    const sample = atob(trimmed.slice(0, 64));
    return sample.startsWith('%PDF-');
  } catch {
    return false;
  }
}
