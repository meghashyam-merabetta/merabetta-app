type PaymentHandler = (url: string, returnUrl?: string | null) => Promise<void>;
let handler: PaymentHandler | undefined;
export function registerPaymentHandler(value: PaymentHandler) {
  handler = value;
  return () => { if (handler === value) handler = undefined; };
}
export async function openPayment(url: string, returnUrl?: string | null) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || parsed.username || parsed.password) throw new Error('Invalid payment URL');
  if (!handler) throw new Error('Payment screen is not ready. Please reopen the app.');
  await handler(url, returnUrl);
}
