import { ResponsiveText as Text } from './ResponsiveText';
import React, { useState } from 'react';
import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import type { Order } from '../services/store';
import { request } from '../services/customer-api';
import { formatAddress } from '../services/recipients';
import { Button, IconButton } from './ui';
import { HomeBrand } from './HomeDesign';
import { s } from '../theme';
const money = (value: number) => '\u20B9' + value.toFixed(2);
export function PaymentReceipt({ order }: { order: Order }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<Order | null>(null);
  if (order.paymentStatus !== 'Paid') return null;
  const open = async () => {
    if (busy) return;
    setBusy(true); setError('');
    try {
      const fresh = await request<Order>('/orders/' + encodeURIComponent(order.id));
      if (fresh.paymentStatus !== 'Paid') throw new Error('Receipt is available only after payment confirmation.');
      setReceipt(fresh);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not load receipt. Please try again.'); }
    finally { setBusy(false); }
  };
  const line = (label: string, value: string, total = false) => <View key={label} style={styles.row}><Text style={total ? styles.total : styles.label}>{label}</Text><Text style={total ? styles.total : styles.value}>{value}</Text></View>;
  const address = receipt?.addressSnapshot || receipt?.deliveryAddress;
  return <View style={{ padding: 12, gap: 8 }}>
    {order.isTestOrder && <Text style={s.muted}>Test payment only. This order will not be dispatched.</Text>}
    <Button secondary label="View payment receipt" loading={busy} disabled={busy} onPress={() => void open()} />
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Modal visible={!!receipt} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setReceipt(null)}>
      <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: '#F6F2FA' }}>
        <View style={[styles.row, { padding: 16 }]}><Text style={styles.total}>Payment receipt</Text><IconButton name="close" label="Close receipt" onPress={() => setReceipt(null)} /></View>
        {receipt && <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 0 }}>
          <View style={styles.paper}>
            <HomeBrand /><Text style={styles.label}>Vision55 Megacare Pvt Ltd</Text>
            <Text style={styles.paid}>{receipt.isTestOrder ? 'TEST PAYMENT' : 'PAID'}</Text>
            {receipt.isTestOrder && <Text style={s.muted}>Sandbox receipt. No goods or services will be fulfilled.</Text>}
            {line('Order number', receipt.orderNumber || receipt.id)}
            {line('Order date', new Date(receipt.date).toLocaleDateString('en-IN'))}
            {line('Payment mode', receipt.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online payment')}
            {!!(address || receipt.address) && <View style={styles.section}><Text style={styles.heading}>Delivery address</Text><Text style={styles.label}>{address ? formatAddress(address) : receipt.address}</Text></View>}
            <View style={styles.section}><Text style={styles.heading}>Items</Text>
              {receipt.items.map((item, index) => <View key={item.id + ':' + index} style={styles.item}>
                <View style={{ flex: 1, gap: 4 }}><Text style={styles.value}>{item.snapshot?.name || 'Product'}</Text><Text style={styles.label}>Qty: {item.quantity}{item.snapshot ? ' x ' + money(item.snapshot.price) : ''}</Text></View>
                {item.snapshot && <Text style={styles.value}>{money(item.snapshot.price * item.quantity)}</Text>}
              </View>)}
            </View>
            <View style={styles.section}>
              {receipt.subtotal !== undefined && line('Subtotal', money(receipt.subtotal))}
              {!!receipt.discount && line('Discount', '-' + money(receipt.discount))}
              {receipt.delivery !== undefined && line('Delivery', money(receipt.delivery))}
              {receipt.handling !== undefined && line('Handling', money(receipt.handling))}
              {line('Amount paid', money(receipt.total), true)}
            </View>
            <Text style={styles.note}>Payment receipt · Not a tax invoice</Text>
          </View>
        </ScrollView>}
      </SafeAreaView></SafeAreaProvider>
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  paper: { backgroundColor: '#fff', borderRadius: 18, padding: 20, gap: 14, borderWidth: 1, borderColor: '#E8DFEF' },
  paid: { color: '#187344', fontSize: 15, fontWeight: '800' },
  label: { color: '#716779', fontSize: 13, lineHeight: 20, flexShrink: 1 },
  value: { color: '#30213F', fontSize: 13, fontWeight: '600', flexShrink: 1 },
  total: { color: '#45205F', fontSize: 18, fontWeight: '800', flexShrink: 1 },
  heading: { color: '#45205F', fontSize: 15, fontWeight: '700' },
  section: { borderTopWidth: 1, borderColor: '#EEE8F3', paddingTop: 16, gap: 12 },
  item: { flexDirection: 'row', gap: 12, paddingVertical: 6 },
  note: { color: '#82768D', fontSize: 11, textAlign: 'center', marginTop: 8 },
});
