import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Modal, NativeModules, Platform, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { registerPaymentHandler } from '../services/payment-browser';
import { isPaymentNavigationAllowed, isPaymentReturnUrl } from '../services/payment-navigation';
import { colors, s } from '../theme';
import { Button, IconButton } from './ui';
import type { WebViewProps } from 'react-native-webview';

const hasPaymentBridge = Platform.OS !== 'web' && !!NativeModules.HyperWebViewModule;
// Expo Go does not contain the payment SDK. Do not load its native wrapper there.
const GatewayWebView: React.ComponentType<WebViewProps> = hasPaymentBridge
  ? require('hyper-sdk-react-webview').default : WebView;

export function PaymentScreen() {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const complete = useRef<(() => void) | undefined>(undefined);
  const paymentReturn = useRef<string | null | undefined>(undefined);
  const close = () => { setUrl(''); complete.current?.(); complete.current = undefined; };
  useEffect(() => {
    const unregister = registerPaymentHandler((next, returnUrl) => new Promise<void>(resolve => {
      paymentReturn.current = returnUrl;
      complete.current?.(); complete.current = resolve; setError(''); setUrl(next);
    }));
    return () => { unregister(); complete.current?.(); };
  }, []);
  const navigate = (target: string, topFrame = true) => {
    if (topFrame && isPaymentReturnUrl(target, paymentReturn.current)) {
      // The caller queries our authenticated order API; redirect parameters
      // never establish payment success.
      close();
      return false;
    }
    if (target === 'merabetta://payment-return') { close(); return false; }
    if (isPaymentNavigationAllowed(target, paymentReturn.current) || /^about:(blank|srcdoc)([#?].*)?$/i.test(target)) return true;
    if (/^https?:/i.test(target)) { setError('This payment redirect is not approved. Close this screen and check payment status.'); return false; }
    // Checkout embeds frames and probes native SDK availability. These are not payment links.
    if (!topFrame && /^(data:|blob:)/i.test(target)) return true;
    if (/^(juspay|hyper|hyperpay):/i.test(target)) {
      if (!hasPaymentBridge) setError('This payment flow needs the updated Merabetta app build. Expo Go does not include the payment SDK.');
      return false;
    }
    let external = target;
    if (target.startsWith('intent://')) {
      const scheme = target.match(/;scheme=([^;]+);/)?.[1];
      if (scheme) external = `${scheme}://${target.slice(9).split('#Intent;')[0]}`;
    }
    if (/^(upi|paytmmp|paytm|phonepe|phonepe-intent|tez|gpay|bhim|credpay|amazonpay):\/\//i.test(external)) {
      void Linking.openURL(external).catch(() => setError('Could not open the selected UPI app. Choose another payment method.'));
    } else if (topFrame) setError(`Could not open payment link (${target.split(':')[0].replace(/[^a-z0-9-]/gi, '').slice(0, 24)}). Close this screen and check the order status before retrying.`);
    return false;
  };
  return <Modal visible={!!url} animationType="slide" presentationStyle="fullScreen" statusBarTranslucent={false} navigationBarTranslucent={false} onRequestClose={close}>
    <SafeAreaProvider style={{ flex: 1 }}>
    <SafeAreaView style={{ flex: 1, minHeight: 0, backgroundColor: colors.surface }}>
    <KeyboardAvoidingView style={{ flex: 1, minHeight: 0 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.between, { flexShrink: 0, paddingHorizontal: 16, paddingVertical: 8, borderBottomWidth: 1, borderColor: colors.line }]}>
        <View><Text style={s.heading}>Secure payment</Text><Text style={s.tiny}>HDFC · Merabetta</Text></View>
        <IconButton name="close" label="Close payment and check status" onPress={close}/>
      </View>
      {!!error && <View style={{ padding: 16, gap: 12 }}><Text style={s.error}>{error}</Text><Button secondary label="Reload payment" onPress={() => { setError(''); setRetry(value => value + 1); }}/></View>}
      <View style={{ flex: 1, minHeight: 0, width: '100%', overflow: 'hidden' }}>
      {!!url && (Platform.OS === 'web' ? <View style={{ padding: 20 }}><Button label="Open secure payment" onPress={() => { void Linking.openURL(url); }}/></View> : <GatewayWebView key={retry} source={{ uri: url }} style={{ flex: 1, width: '100%' }} containerStyle={{ flex: 1, minHeight: 0, width: '100%' }}
        contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
        originWhitelist={['*']} onShouldStartLoadWithRequest={request => navigate(request.url, request.isTopFrame !== false)}
        onNavigationStateChange={state => {
          if (isPaymentReturnUrl(state.url, paymentReturn.current)) close();
        }}
        onOpenWindow={event => { const target = event.nativeEvent.targetUrl; if (target && target !== 'about:blank' && navigate(target)) setUrl(target); }}
        startInLoadingState renderLoading={() => <ActivityIndicator style={{ padding: 24 }} color={colors.purple}/>}
        javaScriptEnabled domStorageEnabled sharedCookiesEnabled thirdPartyCookiesEnabled mixedContentMode="never"
        javaScriptCanOpenWindowsAutomatically setSupportMultipleWindows={false}
        onLoadStart={() => setError('')}
        onHttpError={event => { if (event.nativeEvent.url === url) setError(`Payment page returned ${event.nativeEvent.statusCode}. Close this screen and check the order status.`); }}
        onError={() => setError('Payment page could not load. Check your connection and reload.')}
      />)}
      </View>
    </KeyboardAvoidingView>
    </SafeAreaView>
    </SafeAreaProvider>
  </Modal>;
}
