import { BackHandler, NativeEventEmitter, NativeModules, Platform } from 'react-native';
import Constants from 'expo-constants';
import { request } from './customer-api';

let active = false;
// Expo Go/web do not contain this native module. Never import its proxy there.
export async function openNativePayment(orderId: string): Promise<boolean> {
  const bridge = Platform.OS !== 'web' ? NativeModules.HyperSdkReact : null;
  if (!bridge?.openPaymentPage) return false;
  if (active) throw new Error('A payment is already open.');
  active = true;
  try {
    const session = await request<{ orderId: string; sdkPayload: Record<string, unknown> | null; clientId: string | null }>(`/orders/${encodeURIComponent(orderId)}/payment-session`);
    if (session.orderId !== orderId) throw new Error('Payment order does not match.');
    // Older/expired sessions retain the existing server-generated hosted checkout.
    if (!session.sdkPayload) return false;
    if (session.clientId !== Constants.expoConfig?.extra?.hdfcClientId) {
      throw new Error('Payment configuration changed. Please update the app.');
    }
    if (!session.sdkPayload.payload) throw new Error('Invalid payment session.');
    const sdk = require('hyper-sdk-react').default as {
      openPaymentPage(data: string): void;
      isNull(): boolean;
      onBackPressed(): boolean;
      terminate(): void;
    };
    await new Promise<void>((resolve, reject) => {
      const emitter = new NativeEventEmitter(bridge);
      let finished = false;
      const back = Platform.OS === 'android' ? BackHandler.addEventListener('hardwareBackPress', () => {
        try { return !sdk.isNull() && sdk.onBackPressed(); } catch { return true; }
      }) : undefined;
      const timer = setTimeout(() => finish(new Error('Payment timed out. Check your order status before retrying.')), 20 * 60 * 1000);
      const subscription = emitter.addListener('HyperEvent', (raw: unknown) => {
        try {
          const event = typeof raw === 'string' ? JSON.parse(raw) : raw;
          const eventOrder = event?.orderId || event?.payload?.orderId;
          if (eventOrder && eventOrder !== orderId) return;
          // Cancel, pending and success all return to server-side verification.
          if (event?.event === 'process_result') finish();
          else if (event?.event === 'initiate_result' && (event.error === true || event.error === 'true')) {
            finish(new Error('Unable to initialise secure payment. Please try again.'));
          }
        } catch { /* Ignore malformed/unrelated SDK events; never infer success. */ }
      });
      function finish(error?: Error) {
        if (finished) return;
        finished = true;
        clearTimeout(timer);
        subscription.remove();
        back?.remove();
        try { sdk.terminate(); } catch { /* Server verification still determines payment state. */ }
        if (error) reject(error); else resolve();
      }
      try { sdk.openPaymentPage(JSON.stringify(session.sdkPayload)); }
      catch { finish(new Error('Unable to open secure payment.')); }
    });
    return true;
  } finally { active = false; }
}
