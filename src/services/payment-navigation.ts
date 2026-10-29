const gatewayHosts = ['smartgateway.hdfc.bank.in', 'smartgateway.hdfcuat.bank.in'];
const paymentHosts = [...gatewayHosts, 'api.juspay.in', 'assets.juspay.in', 'checkout.juspay.in', 'payments.juspay.in'];
const configuredHosts = String(process.env.EXPO_PUBLIC_PAYMENT_ALLOWED_HOSTS || '').split(',').map(value => value.trim().toLowerCase()).filter(value => /^[a-z0-9.-]+$/.test(value) && !value.startsWith('.'));

export function isGatewayUrl(value: string) {
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && !url.port && gatewayHosts.includes(url.hostname); } catch { return false; }
}
export function isPaymentReturnUrl(value: string, returnUrl?: string | null) {
  if (!returnUrl) return false;
  try {
    const actual = new URL(value), expected = new URL(returnUrl);
    return actual.protocol === 'https:' && !actual.username && !actual.password &&
      actual.origin === expected.origin && actual.pathname === expected.pathname;
  } catch { return false; }
}
export function isPaymentNavigationAllowed(value: string, returnUrl?: string | null) {
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.username || url.password || url.port) return false;
    if (returnUrl) {
      const expected = new URL(returnUrl);
      if (url.origin === expected.origin && url.pathname === expected.pathname) return true;
    }
    return paymentHosts.includes(url.hostname) || configuredHosts.includes(url.hostname);
  } catch { return false; }
}
