import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { request } from '../services/customer-api';
import type { Order } from '../services/store';
import { colors } from '../theme';
import { Icon } from './ui';

type TrackingEvent = { status?: string; location?: string; time?: string; message?: string };
type Shipment = {
  orderId: string;
  state: string;
  awb?: string;
  courierName?: string | null;
  tracking?: { status?: string | null; deliveredAt?: string | null; history?: TrackingEvent[] };
};

const labels: Record<string, string> = {
  pending_pickup: 'Awaiting courier pickup',
  in_transit: 'In transit',
  exception: 'Delivery issue',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  return_to_origin: 'Returning to sender',
  unknown: 'Waiting for a tracking update',
};

export function ShipmentTracking({ order, onDocumentChanged }: { order: Order; onDocumentChanged?: () => void }) {
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [returnData, setReturnData] = useState<{ status: string; refundStatus: string; reverseAwb?: string | null } | null>(null);
  const [returnChecked, setReturnChecked] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [returnBusy, setReturnBusy] = useState(false);
  const [returnError, setReturnError] = useState('');
  const alive = useRef(true);
  const documentChanged = useRef(onDocumentChanged); documentChanged.current = onDocumentChanged;
  const lastTrackingStatus = useRef<string | null | undefined>(undefined);
  const eligible = !order.isTestOrder && !order.fulfillmentBlocked &&
    (order.paymentMethod === 'cod' || order.paymentStatus?.toLowerCase() === 'paid') &&
    /^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(order.id);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await request<Shipment>(`/orders/${encodeURIComponent(order.id)}/shipment`);
      if (alive.current) {
        setShipment(result);
        if (lastTrackingStatus.current !== result.tracking?.status) {
          lastTrackingStatus.current = result.tracking?.status;
          documentChanged.current?.();
        }
      }
    } catch {
      if (alive.current) setError('Tracking is temporarily unavailable. Please try again.');
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [order.id]);

  useEffect(() => {
    alive.current = true;
    setShipment(null);
    setShowHistory(false);
    if (eligible) void refresh();
    return () => { alive.current = false; };
  }, [eligible, refresh]);

  useEffect(() => {
    let active = true;
    setReturnChecked(false);
    if (shipment?.tracking?.status !== 'delivered') return () => { active = false; };
    request<{ data: typeof returnData }>(`/orders/${encodeURIComponent(order.id)}/return`)
      .then(result => { if (active) { setReturnData(result.data); setReturnChecked(true); } })
      .catch(() => { if (active) setReturnError('Return information is temporarily unavailable.'); });
    return () => { active = false; };
  }, [order.id, shipment?.tracking?.status]);

  if (!eligible) return null;
  const history = Array.isArray(shipment?.tracking?.history) ? shipment.tracking.history : [];
  const title = shipment?.state === 'not_created' ? 'Preparing your shipment'
    : shipment?.state === 'submitting' || shipment?.state === 'unknown' ? 'Shipment details are being confirmed'
    : shipment?.tracking ? labels[shipment.tracking.status || 'unknown'] || labels.unknown
    : shipment?.awb ? 'Shipment booked' : 'Tracking update pending';
  const stage = ({ pending_pickup: 0, in_transit: 2, out_for_delivery: 3, delivered: 4 } as Record<string, number>)[shipment?.tracking?.status || ''] ?? 0;
  const steps = ['Order confirmed', 'Courier pickup', 'In transit', 'Out for delivery', 'Delivered'];
  const returnLabels: Record<string, string> = { requested: 'Return requested', accepted: 'Return accepted', pickup_submitting: 'Arranging return pickup', pickup_unknown: 'Confirming return pickup', pickup_booked: 'Return pickup booked', courier_delivered: 'Courier reports return delivered', received: 'Return received at warehouse' };
  const deliveredTime = shipment?.tracking?.deliveredAt ? Date.parse(shipment.tracking.deliveredAt) : NaN;
  const withinWindow = Number.isFinite(deliveredTime) && Date.now() >= deliveredTime && Date.now() < deliveredTime + 7 * 86400000;

  return <View style={styles.box}>
    <View style={styles.heading}><Icon name="car-outline" size={19} color={colors.purple} /><Text style={styles.title}>Delivery tracking</Text></View>
    {loading && !shipment && <View style={styles.loading}><ActivityIndicator size="small" color={colors.purple} /><Text style={styles.muted}>Loading tracking...</Text></View>}
    {shipment && <>
      <Text accessibilityLiveRegion="polite" style={styles.status}>{title}</Text>
      {steps.map((step, index) => <View key={step} style={styles.stepRow}>
        <View style={[styles.stepDot, index <= stage && styles.stepDone]}><Text style={styles.stepMark}>{index <= stage ? '✓' : ''}</Text></View>
        <Text style={[styles.stepText, index <= stage && styles.stepTextDone]}>{step}</Text>
      </View>)}
      {!!shipment.courierName && <Text style={styles.muted}>Courier: {shipment.courierName}</Text>}
      {!!shipment.awb && <Text selectable style={styles.muted}>Tracking number: {shipment.awb}</Text>}
      {history.length > 0 && <>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showHistory }} onPress={() => setShowHistory(value => !value)} style={styles.action}>
          <Text style={styles.link}>{showHistory ? 'Hide tracking history' : 'View tracking history'}</Text>
        </Pressable>
        {showHistory && [...history].reverse().map((event, index) => <View key={`${event.time || ''}-${index}`} style={styles.event}>
          <Text style={styles.eventText}>{event.message || event.status || 'Courier update'}</Text>
          {!!event.location && <Text style={styles.muted}>{event.location}</Text>}
          {!!event.time && <Text style={styles.muted}>{event.time}</Text>}
        </View>)}
      </>}
    </>}
    {shipment?.tracking?.status === 'delivered' && returnChecked && (returnData ? <View style={styles.returnBox}>
      <Text style={styles.status}>{returnLabels[returnData.status] || 'Return update pending'}</Text>
      {!!returnData.reverseAwb && <Text style={styles.muted}>Return tracking number: {returnData.reverseAwb}</Text>}
      <Text style={styles.muted}>Refund: {returnData.refundStatus === 'completed' ? 'Completed' : returnData.refundStatus === 'approved' ? 'Approved' : returnData.refundStatus === 'failed' ? 'Requires attention' : returnData.refundStatus === 'processing' ? 'Processing' : 'Pending'}</Text>
    </View> : withinWindow ? <View style={styles.returnBox}>
      {!returnOpen ? <Pressable accessibilityRole="button" onPress={() => setReturnOpen(true)} style={styles.action}><Text style={styles.link}>Request a return</Text></Pressable> : <>
        <Text style={styles.muted}>Choose products and quantities to return within 7 days of delivery. One return request can be submitted per order.</Text>
        {order.items.map(item => <View key={item.id} style={styles.itemChoice}>
          <Text style={styles.eventText}>{item.snapshot?.name || item.id}</Text>
          <View style={styles.quantityRow}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Decrease return quantity for ${item.snapshot?.name || item.id}`} onPress={() => setQuantities(current => ({ ...current, [item.id]: Math.max(0, (current[item.id] || 0) - 1) }))} style={styles.quantityButton}><Text style={styles.link}>−</Text></Pressable>
            <Text style={styles.eventText}>{quantities[item.id] || 0} / {item.quantity}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Increase return quantity for ${item.snapshot?.name || item.id}`} onPress={() => setQuantities(current => ({ ...current, [item.id]: Math.min(item.quantity, (current[item.id] || 0) + 1) }))} style={styles.quantityButton}><Text style={styles.link}>+</Text></Pressable>
          </View>
        </View>)}
        <TextInput accessibilityLabel="Reason for return" placeholder="Reason for return" value={reason} onChangeText={setReason} maxLength={500} style={styles.input} />
        <Pressable accessibilityRole="button" disabled={returnBusy || reason.trim().length < 3 || !Object.values(quantities).some(value => value > 0)} onPress={async () => {
          setReturnBusy(true); setReturnError('');
          try { const result = await request<{ data: NonNullable<typeof returnData> }>(`/orders/${encodeURIComponent(order.id)}/return`, 'POST', { reason: reason.trim(), items: Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({ id, quantity })) }); if (alive.current) { setReturnData(result.data); setReturnOpen(false); documentChanged.current?.(); } }
          catch (e) { if (alive.current) setReturnError(e instanceof Error ? e.message : 'Could not request return.'); }
          finally { if (alive.current) setReturnBusy(false); }
        }} style={styles.action}><Text style={styles.link}>{returnBusy ? 'Submitting...' : 'Submit return request'}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setReturnOpen(false)} style={styles.action}><Text style={styles.muted}>Cancel</Text></Pressable>
      </>}
    </View> : <View style={styles.returnBox}><Text style={styles.muted}>{Number.isFinite(deliveredTime) ? 'The 7-day return window has ended.' : 'Delivery date verification is pending. Contact support for help with a return.'}</Text></View>)}
    {!!returnError && <Text accessibilityRole="alert" style={styles.error}>{returnError}</Text>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Refresh delivery tracking" disabled={loading} onPress={() => void refresh()} style={styles.action}>
      <Text style={styles.link}>{loading ? 'Refreshing...' : 'Refresh tracking'}</Text>
    </Pressable>
  </View>;
}

const styles = StyleSheet.create({
  box: { marginHorizontal: 14, marginBottom: 12, padding: 12, borderRadius: 14, backgroundColor: colors.lavenderLight, borderWidth: 1, borderColor: colors.line, gap: 5 },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 14, fontWeight: '700', color: colors.ink },
  status: { fontSize: 14, fontWeight: '600', color: colors.purple },
  muted: { fontSize: 12, lineHeight: 18, color: colors.muted },
  loading: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  action: { minHeight: 38, justifyContent: 'center', alignSelf: 'flex-start' },
  link: { fontSize: 13, fontWeight: '600', color: colors.purple },
  event: { borderLeftWidth: 2, borderColor: colors.line, paddingLeft: 10, marginLeft: 3, paddingVertical: 4 },
  eventText: { fontSize: 13, fontWeight: '600', color: colors.ink },
  error: { fontSize: 12, lineHeight: 18, color: '#b42f4d' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 25 },
  stepDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  stepDone: { backgroundColor: colors.purple, borderColor: colors.purple },
  stepMark: { color: '#fff', fontSize: 10, fontWeight: '700' },
  stepText: { color: colors.muted, fontSize: 12 },
  stepTextDone: { color: colors.ink, fontWeight: '600' },
  returnBox: { borderTopWidth: 1, borderColor: colors.line, marginTop: 8, paddingTop: 8, gap: 5 },
  input: { minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingHorizontal: 10, color: colors.ink, backgroundColor: '#fff' },
  itemChoice: { gap: 4, paddingVertical: 5 },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  quantityButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 9 },
});
