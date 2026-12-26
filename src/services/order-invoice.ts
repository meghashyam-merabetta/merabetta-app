import { ApiError, request } from './customer-api';
import {
  getInvoicePrecheck,
  hasPdfSignature,
  invoiceCacheKey,
  isSandboxTestOrder,
  resolveInvoiceAvailabilityState,
  sanitizeInvoiceFilename,
  type InvoiceAvailabilityState,
  type InvoicePrecheck,
} from './order-invoice-rules';
import type { Order } from './store';

export {
  getInvoicePrecheck,
  hasPdfSignature,
  invoiceCacheKey,
  isSandboxTestOrder,
  resolveInvoiceAvailabilityState,
  sanitizeInvoiceFilename,
  type InvoiceAvailabilityState,
  type InvoicePrecheck,
};

const availabilityCache = new Map<string, InvoiceAvailabilityState>();
const availabilityInFlight = new Map<string, Promise<InvoiceAvailabilityState>>();

export function clearInvoiceCache() {
  availabilityCache.clear();
  availabilityInFlight.clear();
}

export function formatInvoiceAvailabilityError(
  error: unknown,
  isTestOrder = false,
): Extract<InvoiceAvailabilityState, { status: 'unavailable' | 'error' }> {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return {
        status: 'error',
        message: 'Your session expired. Please sign in again.',
      };
    }
    if (error.status === 404) {
      return {
        status: 'unavailable',
        isTestInvoice: isTestOrder,
        message: isTestOrder
          ? 'Tax invoices are not issued for test orders.'
          : 'Invoice is unavailable for this order.',
      };
    }
    if (error.status === 422) {
      return {
        status: 'unavailable',
        isTestInvoice: isTestOrder,
        message: 'Invoice is unavailable for this order reference.',
      };
    }
    if (error.status === 409) {
      return {
        status: 'unavailable',
        isTestInvoice: isTestOrder,
        message: error.message || 'Invoice is currently unavailable for this order.',
      };
    }
    if (error.status === 502) {
      return {
        status: 'error',
        message: 'Could not verify invoice availability right now. Please retry.',
      };
    }
  }
  return {
    status: 'error',
    message: 'Could not verify invoice availability right now. Please retry.',
  };
}

export function formatInvoiceDownloadError(error: unknown): {
  message: string;
  markUnavailable: boolean;
} {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return {
        message: 'Your session expired. Please sign in again to download your invoice.',
        markUnavailable: false,
      };
    }
    if (error.status === 404) {
      return {
        message: error.message || "We couldn't find this order in your account.",
        markUnavailable: true,
      };
    }
    if (error.status === 409) {
      return {
        message:
          error.message ||
          'Invoice is available only for delivered, paid or COD orders with no cancellation, return, or refund.',
        markUnavailable: true,
      };
    }
    if (error.status === 422) {
      return {
        message: error.message || 'This order ID is not valid for invoice download.',
        markUnavailable: true,
      };
    }
    if (error.status === 502) {
      return {
        message:
          error.message ||
          'The invoice PDF could not be retrieved right now. Please try again later.',
        markUnavailable: false,
      };
    }
    return {
      message: error.message || `Unable to download invoice (${error.status}). Please retry.`,
      markUnavailable: false,
    };
  }
  return {
    message: error instanceof Error ? error.message : 'Could not download invoice. Please retry.',
    markUnavailable: false,
  };
}

export async function checkOrderInvoiceAvailability(
  accountId: string,
  order: Order,
  force = false,
): Promise<InvoiceAvailabilityState> {
  const key = invoiceCacheKey(accountId, order);
  if (!force) {
    const cached = availabilityCache.get(key);
    if (cached && cached.status !== 'error') return cached;
  }
  const existing = availabilityInFlight.get(key);
  if (existing) return existing;

  const trimmedId = order.id.trim();
  if (!trimmedId) {
    return { status: 'unavailable', message: 'Invoice is unavailable for this order reference.' };
  }

  const isTestOrder = isSandboxTestOrder(order);
  const promise = request<{ available: boolean; testInvoice?: boolean; isTestInvoice?: boolean }>(
    `/orders/${encodeURIComponent(trimmedId)}/invoice-availability`,
  )
    .then((res) => {
      const resolved = resolveInvoiceAvailabilityState(order, res);
      availabilityCache.set(key, resolved);
      return resolved;
    })
    .catch((err) => {
      const formatted = formatInvoiceAvailabilityError(err, isTestOrder);
      if (formatted.status === 'unavailable') {
        availabilityCache.set(key, formatted);
      }
      return formatted;
    })
    .finally(() => {
      availabilityInFlight.delete(key);
    });

  availabilityInFlight.set(key, promise);
  return promise;
}

export async function fetchOrderInvoicePdf(
  orderId: string,
  isTestInvoice = false,
): Promise<{ base64: string; filename: string; isTestInvoice: boolean }> {
  const trimmedId = orderId.trim();
  if (!trimmedId) {
    throw new ApiError('This order ID is not valid for invoice download.', 422);
  }
  const data = await request<{ base64: string; filename?: string }>(
    `/orders/${encodeURIComponent(trimmedId)}/invoice`,
  );
  if (!data?.base64 || !hasPdfSignature(data.base64)) {
    throw new ApiError('The invoice PDF could not be verified. Please try again later.', 502);
  }
  const filename = sanitizeInvoiceFilename(data.filename, trimmedId, isTestInvoice);
  const detectedTest = isTestInvoice || /^test-/i.test(filename);
  return { base64: data.base64, filename, isTestInvoice: detectedTest };
}
