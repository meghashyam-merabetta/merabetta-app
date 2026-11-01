import { isGatewayUrl } from './payment-navigation';
import { openNativePayment } from './native-payment';
type PaymentHandler = (url: string, returnUrl?: string | null) => Promise<void>;
let handler: PaymentHandler | undefined;
export function registerPaymentHandler(value: PaymentHandler) {
  handler = value;
  return () => { if (handler === value) handler = undefined; };
}
export async function openPayment(url: string, returnUrl?: string | null, orderId?: string) {
  if (!isGatewayUrl(url)) throw new Error('Invalid payment URL');
  if (orderId && await openNativePayment(orderId)) return;
  if (!handler) throw new Error('Payment screen is not ready. Please reopen the app.');
  await handler(url, returnUrl);
}
