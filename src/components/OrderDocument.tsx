import React, { useEffect, useState } from 'react';
import { Modal, Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import * as FileSystem from 'expo-file-system/legacy';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { request } from '../services/customer-api';
import type { Order } from '../services/store';
import { PaymentReceipt } from './PaymentReceipt';
import { ResponsiveText as Text } from './ResponsiveText';
import { Button, IconButton } from './ui';
import { s } from '../theme';

export function OrderDocument({ order, revision = 0 }: { order: Order; revision?: number }) {
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState('');
  useEffect(() => {
    let active = true;
    setAvailable(false);
    if (!order.isTestOrder && !order.fulfillmentBlocked && (order.paymentMethod === 'cod' || order.paymentStatus === 'Paid')) {
      request<{ available: boolean }>(`/orders/${encodeURIComponent(order.id)}/invoice-availability`)
        .then(value => { if (active) setAvailable(value.available === true); }).catch(() => {});
    }
    return () => { active = false; };
  }, [order.id, order.paymentMethod, order.paymentStatus, order.isTestOrder, order.fulfillmentBlocked, revision]);
  useEffect(() => () => {
    if (preview) {
      if (Platform.OS === 'web') URL.revokeObjectURL(preview);
      else void FileSystem.deleteAsync(preview, { idempotent: true }).catch(() => {});
    }
  }, [preview]);
  if (!available) return <PaymentReceipt order={order} />;
  const open = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const data = await request<{ base64: string }>(`/orders/${encodeURIComponent(order.id)}/invoice`);
      if (Platform.OS === 'web') {
        const bytes = Uint8Array.from(atob(data.base64), c => c.charCodeAt(0));
        setPreview(URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' })));
      } else {
        if (!FileSystem.cacheDirectory) throw Error('Invoice storage is unavailable.');
        const uri = `${FileSystem.cacheDirectory}invoice-${order.id}-${Date.now()}.pdf`;
        await FileSystem.writeAsStringAsync(uri, data.base64, { encoding: FileSystem.EncodingType.Base64 });
        if (Platform.OS === 'android') {
          const { startActivityAsync } = await import('expo-intent-launcher');
          const contentUri = await FileSystem.getContentUriAsync(uri);
          try { await startActivityAsync('android.intent.action.VIEW', { data: contentUri, type: 'application/pdf', flags: 1 }); }
          catch { await FileSystem.deleteAsync(uri, { idempotent: true }); throw Error('Install a PDF viewer to open the invoice.'); }
          setPreview(uri);
        } else setPreview(uri);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not open invoice.'); }
    finally { setBusy(false); }
  };
  return <View style={{ padding: 12, gap: 8 }}>
    <Button secondary label="View invoice" loading={busy} disabled={busy} onPress={() => void open()} />
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Modal visible={!!preview && Platform.OS !== 'android'} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setPreview('')}>
      <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
        <View style={{ padding: 12, flexDirection: 'row', justifyContent: 'space-between' }}><Text style={s.heading}>Invoice</Text><IconButton name="close" label="Close invoice" onPress={() => setPreview('')} /></View>
        {!!preview && (Platform.OS === 'web' ? <iframe title="Invoice PDF" src={preview} style={{ flex: 1, width: '100%', border: 0 }} /> : <WebView source={{ uri: preview }} originWhitelist={['file://*']} allowingReadAccessToURL={preview} javaScriptEnabled={false} onShouldStartLoadWithRequest={event => event.url === preview || event.url === 'about:blank'} style={{ flex: 1 }} />)}
      </SafeAreaView></SafeAreaProvider>
    </Modal>
  </View>;
}
