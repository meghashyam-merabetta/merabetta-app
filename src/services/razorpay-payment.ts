import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import { request } from './customer-api';
import type { Order } from './store';
import { isRazorpayLaunch, isRazorpayResult, type RazorpayLaunch, type RazorpayResult } from './razorpay-validation';

export type { RazorpayLaunch } from './razorpay-validation';
let active = false;

export function requireRazorpayNativeModule(): void {
  if (Platform.OS === 'web') throw new Error('Razorpay native checkout requires the mobile app.');
  if (!NativeModules.RNRazorpayCheckout && !TurboModuleRegistry.get('RNRazorpayCheckout'))
    throw new Error('Razorpay is not available in Expo Go. Use a development build or APK with the Razorpay SDK.');
}

export async function openRazorpayPayment(orderId: string, launch: RazorpayLaunch, onVerifying?: () => void): Promise<Order> {
  requireRazorpayNativeModule();
  if (!isRazorpayLaunch(launch))
    throw new Error('Invalid payment session. Check the order status.');
  if (active) throw new Error('A payment is already open.');
  active = true;
  try {
    const sdk = require('react-native-razorpay').default as { open(options: object): Promise<RazorpayResult> };
    const result = await sdk.open({ key: launch.key, order_id: launch.order_id,
      amount: launch.amount, currency: launch.currency, name: 'Merabetta', description: 'Product order' });
    if (!isRazorpayResult(result, launch.order_id))
      throw new Error('Payment response could not be verified. Check order status.');
    onVerifying?.();
    return await request<Order>(`/orders/${encodeURIComponent(orderId)}/payment-confirmation`, 'POST', {
      razorpay_order_id: result.razorpay_order_id, razorpay_payment_id: result.razorpay_payment_id,
      razorpay_signature: result.razorpay_signature,
    });
  } finally { active = false; }
}
