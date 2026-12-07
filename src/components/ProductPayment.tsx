import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useRef } from 'react';
import { AppState, View } from 'react-native';
import { request } from '../services/customer-api';
import type { Order } from '../services/store';
import { s } from '../theme';
export function ProductPayment({ order, onChanged }: { order: Order; onChanged: (order: Order) => void }) {
  const changed = useRef(onChanged); changed.current = onChanged;
  const pending = order.kind === 'products' && order.paymentMethod !== 'cod' && order.paymentStatus !== 'Paid' && order.paymentStatus !== 'Failed' && /^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(order.id);
  useEffect(() => {
    if (!pending) return;
    let active = true, checking = false;
    const refresh = async () => {
      if (checking || AppState.currentState !== 'active') return;
      checking = true;
      try { const result = await request<Order>('/orders/' + order.id); if (active) changed.current(result); }
      catch { /* Keep the last known status and retry later. */ }
      finally { checking = false; }
    };
    void refresh();
    const timer = setInterval(() => void refresh(), 30000);
    const listener = AppState.addEventListener('change', state => { if (state === 'active') void refresh(); });
    return () => { active = false; clearInterval(timer); listener.remove(); };
  }, [order.id, pending]);
  if (order.paymentStatus === 'Paid' && order.fulfillmentBlocked) return <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}><Text style={s.muted}>Payment was received and needs review. Please contact support with this order number.</Text></View>;
  if (order.paymentMethod === 'cod' || order.paymentStatus === 'Paid' || order.kind !== 'products') return null;
  return <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}><Text style={s.muted}>{order.paymentStatus === 'Failed' ? 'Payment was unsuccessful and the order was cancelled. If money was debited, contact support before paying again.' : order.status === 'Cancelled' ? 'This order was cancelled after 48 hours. Payment verification continues. If money was debited, contact support before paying again.' : 'Payment confirmation is in progress. Pending orders are cancelled after 48 hours. If money was debited, please do not pay again.'}</Text></View>;
}
