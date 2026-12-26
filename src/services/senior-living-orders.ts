import type { SeniorLivingSubscriptionPurchase } from './senior-living-api';

export type SubscriptionStatusTone =
  | 'active'
  | 'expired'
  | 'pending'
  | 'cancelled'
  | 'failed'
  | 'neutral';

export type PaymentStatusTone =
  | 'paid'
  | 'pending'
  | 'failed'
  | 'cancelled'
  | 'neutral';

function humanizeStatus(raw: string): string {
  const cleaned = raw.trim().replace(/[_-]+/g, ' ');
  if (!cleaned) return 'Unknown';
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1).toLowerCase();
}

export function formatSeniorLivingSubscriptionStatus(
  raw: string | null | undefined,
): { label: string; tone: SubscriptionStatusTone } {
  const normalized = String(raw ?? '').trim().toLowerCase();
  if (normalized === 'active') return { label: 'Active', tone: 'active' };
  if (normalized === 'expired') return { label: 'Expired', tone: 'expired' };
  if (normalized === 'pending' || normalized === 'processing') {
    return { label: 'Pending', tone: 'pending' };
  }
  if (normalized === 'cancelled' || normalized === 'canceled') {
    return { label: 'Cancelled', tone: 'cancelled' };
  }
  if (normalized === 'failed') return { label: 'Failed', tone: 'failed' };
  return { label: humanizeStatus(String(raw ?? '')), tone: 'neutral' };
}

export function formatSeniorLivingPaymentStatus(
  raw: string | null | undefined,
): { label: string; tone: PaymentStatusTone } {
  const normalized = String(raw ?? '').trim().toUpperCase();
  if (normalized === 'CHARGED' || normalized === 'PAID' || normalized === 'CAPTURED') {
    return { label: 'Paid', tone: 'paid' };
  }
  if (
    normalized === 'PENDING' ||
    normalized === 'PENDING_VBV' ||
    normalized === 'NEW' ||
    normalized === 'STARTED' ||
    normalized === 'AUTHORIZING' ||
    normalized === 'CREATED'
  ) {
    return { label: 'Pending', tone: 'pending' };
  }
  if (
    normalized === 'FAILED' ||
    normalized === 'AUTHORIZATION_FAILED' ||
    normalized === 'AUTHENTICATION_FAILED' ||
    normalized === 'JUSPAY_DECLINED' ||
    normalized === 'DECLINED'
  ) {
    return { label: 'Failed', tone: 'failed' };
  }
  if (normalized === 'CANCELLED' || normalized === 'CANCELED') {
    return { label: 'Cancelled', tone: 'cancelled' };
  }
  if (normalized === 'REFUNDED') {
    return { label: 'Refunded', tone: 'cancelled' };
  }
  return { label: humanizeStatus(String(raw ?? '')), tone: 'neutral' };
}

export function formatSeniorLivingDate(
  value: string | null | undefined,
  options: { includeTime?: boolean } = {},
): string {
  const raw = String(value ?? '').trim();
  if (!raw) return '';
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(options.includeTime && raw.includes('T')
      ? ({ hour: 'numeric', minute: '2-digit' } as const)
      : {}),
  }).format(date);
}

export function formatSeniorLivingAmount(
  amountPaidPaise: number,
  currency = 'INR',
): string {
  const safePaise =
    Number.isFinite(amountPaidPaise) && amountPaidPaise >= 0 ? amountPaidPaise : 0;
  const code = String(currency || 'INR').trim().toUpperCase() || 'INR';
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: code,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safePaise / 100);
  } catch {
    return `${code} ${(safePaise / 100).toFixed(2)}`;
  }
}

export function canDownloadSeniorLivingInvoice(
  purchase: SeniorLivingSubscriptionPurchase,
): boolean {
  return purchase.invoiceAvailable === true && Boolean(purchase.checkoutId?.trim());
}

export function unavailableSeniorLivingInvoiceMessage(
  purchase: SeniorLivingSubscriptionPurchase,
): string {
  const payment = formatSeniorLivingPaymentStatus(purchase.paymentStatus);
  const sub = formatSeniorLivingSubscriptionStatus(purchase.subscriptionStatus);
  if (payment.tone === 'pending' || sub.tone === 'pending') {
    return 'Invoice will be available once payment is confirmed.';
  }
  if (
    payment.tone === 'failed' ||
    payment.tone === 'cancelled' ||
    sub.tone === 'failed' ||
    sub.tone === 'cancelled'
  ) {
    return 'Invoice is unavailable for unpaid, failed, or cancelled subscriptions.';
  }
  if (purchase.isTestOrder) {
    return 'Test invoice is not available in this environment.';
  }
  return 'Invoice is currently unavailable for this subscription.';
}

export function formatSeniorLivingInvoiceDownloadError(error: unknown): {
  message: string;
  markUnavailable: boolean;
} {
  const status =
    typeof (error as { status?: unknown })?.status === 'number'
      ? (error as { status: number }).status
      : undefined;
  const errMsg = error instanceof Error ? error.message : '';
  if (status !== undefined) {
    if (status === 401) {
      return {
        message: 'Your session expired. Please sign in again to download your invoice.',
        markUnavailable: false,
      };
    }
    if (status === 404) {
      return {
        message: errMsg || 'Paid Senior Living subscription not found.',
        markUnavailable: true,
      };
    }
    if (status === 409) {
      return {
        message: errMsg || 'Senior Living invoice is currently unavailable.',
        markUnavailable: true,
      };
    }
    if (status === 422) {
      return {
        message:
          errMsg ||
          'This subscription checkout reference is not valid for invoice download.',
        markUnavailable: true,
      };
    }
    if (status === 502) {
      return {
        message:
          errMsg ||
          'The invoice PDF could not be verified right now. Please try again later.',
        markUnavailable: false,
      };
    }
    return {
      message: errMsg || `Unable to download invoice (${status}). Please retry.`,
      markUnavailable: false,
    };
  }
  return {
    message: errMsg || 'Could not download invoice. Please retry.',
    markUnavailable: false,
  };
}
