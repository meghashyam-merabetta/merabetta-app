import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { request } from '../services/customer-api';
import type { Order } from '../services/store';
import { colors } from '../theme';
import { Button, Icon } from './ui';
import { orderDelivery } from '../services/order-delivery';

type TrackingEvent = { status?: string; status_code?: string; location?: string; time?: string; event_time?: string; message?: string };
type Shipment = {
  orderId: string;
  state: string;
  orderStatus?: string;
  awb?: string;
  courierName?: string | null;
  tracking?: { status?: string | null; deliveredAt?: string | null; returnWindowDays?: number; returnEligibleUntil?: string | null; history?: TrackingEvent[]; expectedDelivery?: string | null; lastUpdated?: string | null };
};

// Accept both the customer API shape and the raw Xpressbees shape. This keeps
// scan history visible even when an API deployment returns the provider's
// status_code/event_time fields directly.
function normalizeShipment(value: unknown): Shipment {
  const root = value && typeof value === 'object' ? value as Record<string, any> : {};
  const payload = root.data && typeof root.data === 'object' ? root.data as Record<string, any> : root;
  const rawTracking = (payload.tracking && typeof payload.tracking === 'object' ? payload.tracking : payload) as Record<string, any>;
  const historyCandidates = [
    rawTracking.history, rawTracking.data?.history,
    payload.tracking?.history, payload.tracking?.data?.history,
    payload.shipment?.history, payload.data?.history, payload.history,
    root.tracking?.history, root.shipment?.history, root.history,
  ];
  const rawHistory = historyCandidates.find(Array.isArray);
  // Keep the provider's event order and values; only rename fields for the UI.
  const history = Array.isArray(rawHistory) ? rawHistory.map((event: any) => ({
    status: String(event?.status ?? event?.status_code ?? ''),
    location: typeof event?.location === 'string' ? event.location : '',
    time: String(event?.time ?? event?.event_time ?? ''),
    message: String(event?.message ?? event?.description ?? ''),
  })).sort((a, b) => {
    const instant = (value: string) => Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : value.replace(' ', 'T') + '+05:30');
    const left = instant(a.time), right = instant(b.time);
    if (!Number.isFinite(left) && !Number.isFinite(right)) return 0;
    if (!Number.isFinite(left)) return 1;
    if (!Number.isFinite(right)) return -1;
    return left - right;
  }) : [];
  return {
    orderId: String(payload.orderId ?? payload.order_id ?? root.orderId ?? ''),
    orderStatus: typeof payload.orderStatus === 'string' ? payload.orderStatus : undefined,
    state: String(payload.state ?? ''),
    awb: typeof (payload.awb ?? payload.awb_number) === 'string' ? payload.awb ?? payload.awb_number : undefined,
    courierName: payload.courierName ?? payload.courier_name ?? 'Xpressbees',
    tracking: {
      ...rawTracking,
      status: rawTracking.status ?? rawTracking.tracking_status,
      deliveredAt: rawTracking.deliveredAt ?? rawTracking.delivered_at,
      returnEligibleUntil: rawTracking.returnEligibleUntil ?? rawTracking.return_eligible_until,
      returnWindowDays: rawTracking.returnWindowDays ?? rawTracking.return_window_days,
      expectedDelivery: rawTracking.expectedDelivery ?? rawTracking.edd,
      lastUpdated: rawTracking.lastUpdated ?? rawTracking.last_updated ?? history[history.length - 1]?.time,
      history,
    },
  };
}

const labels: Record<string, string> = {
  pending_pickup: 'Awaiting courier pickup',
  in_transit: 'In transit',
  exception: 'Delivery issue',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  cancelled: 'Shipment cancelled',
  return_to_origin: 'Returning to sender',
  unknown: 'Waiting for a tracking update',
};
const scanLabels: Record<string, string> = {
  PP: 'Shipment information received',
  IT: 'In transit',
  RAD: 'Reached destination hub',
  FD: 'Out for delivery',
  OFD: 'Out for delivery',
  DL: 'Delivered',
  EX: 'Delivery exception',
  RT: 'Returning to sender',
  'RT-IT': 'Return in transit',
  'RT-DL': 'Returned to sender',
};

export function ShipmentTracking({ order, onDocumentChanged, onOrderStatusChanged }: { order: Order; onDocumentChanged?: () => void; onOrderStatusChanged?: (status: string) => void }) {
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [hasAwb, setHasAwb] = useState(false);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [returnData, setReturnData] = useState<{ status: string; refundStatus: string; reverseAwb?: string | null } | null>(null);
  const [returnChecked, setReturnChecked] = useState(false);
  const [returnOpen, setReturnOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [returnBusy, setReturnBusy] = useState(false);
  const [returnError, setReturnError] = useState('');
  const [clock, setClock] = useState(() => Date.now());
  const alive = useRef(true);
  const documentChanged = useRef(onDocumentChanged); documentChanged.current = onDocumentChanged;
  const orderStatusChanged = useRef(onOrderStatusChanged); orderStatusChanged.current = onOrderStatusChanged;
  const lastTrackingStatus = useRef<string | null | undefined>(undefined);
  const delivery = orderDelivery(order, shipment?.tracking);
  const eligible = !order.isTestOrder && !order.fulfillmentBlocked &&
    (delivery.delivered || order.paymentMethod === 'cod' || order.paymentStatus?.toLowerCase() === 'paid') &&
    /pending|confirm|process|ship|dispatch|deliver|complete|cancel/i.test(order.status) &&
    /^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(order.id);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await request<unknown>(`/orders/${encodeURIComponent(order.id)}/shipment`);
      const result = normalizeShipment(response);
      if (__DEV__) {
        const root = response && typeof response === 'object' ? response as Record<string, any> : {};
        const payload = root.data && typeof root.data === 'object' ? root.data : root;
        console.info('[ShipmentTracking] API shape:', {
          requestedOrderId: order.id,
          responseOrderId: result.orderId,
          rootKeys: Object.keys(root),
          payloadKeys: Object.keys(payload),
          trackingKeys: Object.keys(payload.tracking || {}),
          shipmentState: result.state,
          hasAwb: Boolean(result.awb),
          scans: result.tracking?.history?.length ?? 0,
        });
      }
      if (alive.current) {
        setShipment(result);
        if (result.orderStatus && result.orderStatus !== order.status) orderStatusChanged.current?.(result.orderStatus);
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
    setHasAwb(false);
    if (eligible) {
      if (delivery.delivered) void refresh();
      request<{ hasAwb: boolean }>(`/orders/${encodeURIComponent(order.id)}/shipment/availability`)
        .then(result => { if (alive.current) { const available = result.hasAwb === true; setHasAwb(available); if (available) void refresh(); } })
        .catch(() => { if (alive.current) { setHasAwb(false); void refresh(); } });
    }
    return () => { alive.current = false; };
  }, [eligible, refresh]);

  useEffect(() => {
    let active = true;
    setReturnChecked(false);
    setReturnData(null); setReturnError('');
    if (!delivery.delivered) return () => { active = false; };
    request<{ data: typeof returnData }>(`/orders/${encodeURIComponent(order.id)}/return`)
      .then(result => { if (active) { setReturnData(result.data); setReturnChecked(true); } })
      .catch(() => { if (active) setReturnError('Return information is temporarily unavailable.'); });
    return () => { active = false; };
  }, [order.id, delivery.delivered, open]);

  useEffect(() => {
    if (!delivery.delivered) return;
    const updateClock = () => setClock(Date.now());
    updateClock();
    const timer = setInterval(updateClock, 15000);
    return () => clearInterval(timer);
  }, [delivery.delivered, delivery.returnEligibleUntil]);
  if (!eligible || (!hasAwb && !shipment?.awb && !delivery.delivered)) return null;
  const history = Array.isArray(shipment?.tracking?.history) ? shipment.tracking.history : [];
  const scanTitle = (event: TrackingEvent) => {
    const code = String(event.status_code ?? event.status ?? '').trim().toUpperCase();
    const message = String(event.message ?? '').trim();
    return message && message.toUpperCase() !== code ? message : scanLabels[code] || 'Shipment update';
  };
  const formatEventTime = (value?: string) => {
    if (!value) return { date: '', time: '' };
    const parsed = Date.parse(/(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : value.replace(' ', 'T') + '+05:30');
    if (!Number.isFinite(parsed)) return { date: value, time: '' };
    return { date: new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }).format(parsed), time: new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', hour12: true }).format(parsed) };
  };
  const title = shipment?.tracking ? labels[shipment.tracking.status || 'unknown'] || labels.unknown
    : shipment?.state === 'not_created' ? 'Tracking details unavailable'
    : shipment?.state === 'submitting' || shipment?.state === 'unknown' ? 'Shipment details are being confirmed'
    : shipment?.awb ? 'Shipment booked' : 'Tracking update pending';
  const returnLabels: Record<string, string> = { requested: 'Return requested', accepted: 'Return accepted', pickup_submitting: 'Arranging return pickup', pickup_unknown: 'Confirming return pickup', pickup_booked: 'Return pickup booked', courier_delivered: 'Courier reports return delivered', received: 'Return received at warehouse' };
  const deliveredTime = delivery.deliveredAt ? Date.parse(delivery.deliveredAt) : NaN;
  const returnDeadline = delivery.returnEligibleUntil ? Date.parse(delivery.returnEligibleUntil) : NaN;
  const withinWindow = Number.isFinite(deliveredTime) && Number.isFinite(returnDeadline) && returnDeadline > deliveredTime && clock >= deliveredTime && clock < returnDeadline;
  const returnDaysRemaining = withinWindow ? Math.ceil((returnDeadline - clock) / 86400000) : 0;
  const deliveredDate = Number.isFinite(deliveredTime) ? formatEventTime(new Date(deliveredTime).toISOString()).date : '';
  const deadlineDate = Number.isFinite(returnDeadline) ? formatEventTime(new Date(returnDeadline).toISOString()).date : '';
  const returnButtonDisabled = !withinWindow || !returnChecked || returnBusy;

  return <>
    <View style={styles.launcher}>
      {delivery.delivered ? <View style={styles.deliveryActionRow}>
        <View style={styles.deliverySummary}>
          <Icon name="checkmark-circle" size={22} color="#18724b" />
          <View style={styles.deliveryCopy}>
            <Text style={styles.deliveryTitle}>{deliveredDate ? `Delivered on ${deliveredDate}` : 'Delivered · date pending'}</Text>
            <Text style={styles.muted}>{withinWindow ? `Return eligible for ${delivery.returnWindowDays ?? returnDaysRemaining} days | until ${deadlineDate}` : Number.isFinite(returnDeadline) ? 'Return period ended' : 'Delivery date verification pending'}</Text>
          </View>
        </View>
        {returnData ? <View style={styles.returnStatus}><Text style={styles.returnStatusText}>{returnLabels[returnData.status] || 'Return requested'}</Text></View> : <Pressable accessibilityRole="button" accessibilityState={{ disabled: returnButtonDisabled }} disabled={returnButtonDisabled} onPress={() => { setOpen(true); setReturnOpen(true); void refresh(); }} style={[styles.returnButton, returnButtonDisabled && styles.returnButtonDisabled]}>
          <Text style={[styles.returnButtonText, returnButtonDisabled && styles.returnButtonTextDisabled]}>Request return</Text>

        </Pressable>}
      </View> : <Button label={loading && !shipment ? 'Loading tracking...' : 'Track Order'} loading={loading && !shipment} onPress={() => { setOpen(true); void refresh(); }} />}
      {delivery.delivered && <Button secondary label="View delivery details" onPress={() => { setOpen(true); void refresh(); }} />}
    </View>
    <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
      <View style={styles.overlay}><Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close shipment tracking" /><View style={styles.popup}><View style={styles.modalHeader}><Text style={styles.modalTitle}>Track Order</Text><Pressable accessibilityRole="button" accessibilityLabel="Close tracking" onPress={() => setOpen(false)} style={styles.close}><Icon name="close" size={22} color={colors.ink} /></Pressable></View><ScrollView contentContainerStyle={styles.modalContent}>

        <View style={[styles.hero, shipment?.tracking?.status === 'cancelled' && styles.cancelledHero]}><Text style={styles.heroLabel}>CURRENT STATUS</Text><Text style={[styles.heroStatus, shipment?.tracking?.status === 'cancelled' && styles.cancelledStatus]}>{title}</Text>{!!shipment?.tracking?.expectedDelivery && <Text style={styles.muted}>Expected delivery · {formatEventTime(shipment.tracking.expectedDelivery).date}</Text>}<Text style={styles.muted}>Order #{order.orderNumber || order.id}</Text><Text style={styles.muted}>Shipping partner · {shipment?.courierName || "Xpressbees"}</Text>{!!shipment?.awb && <Text selectable style={styles.muted}>AWB · {shipment.awb}</Text>}{!!shipment?.tracking?.lastUpdated && <Text style={styles.muted}>Updated · {formatEventTime(shipment.tracking.lastUpdated).date} {formatEventTime(shipment.tracking.lastUpdated).time}</Text>}</View>
        {loading && !shipment && <View style={styles.loading}><ActivityIndicator size="small" color={colors.purple} /><Text style={styles.muted}>Loading tracking...</Text></View>}
        {shipment?.state === 'not_created' && <Text style={styles.muted}>This order has no shipment record from the customer API yet.</Text>}

    {shipment && <>
      {history.length > 0 ? history.map((event, index) => {
        const isCurrentScan = index === history.length - 1;
        return <View key={`${event.time || ''}-${index}`} style={styles.historyRow}>
          <View style={styles.timeline}><View style={[styles.timelineDot, styles.timelineDotCompleted, isCurrentScan && styles.timelineDotCurrent]} />{index < history.length - 1 && <View style={[styles.timelineLine, styles.timelineLineCompleted]} />}</View>
          <View style={styles.historyCopy}>
            <View style={styles.eventHeader}><Text style={styles.eventText}>{scanTitle(event)}</Text></View>
            {!!event.location && <View style={styles.locationRow}><Icon name="location-outline" size={14} color={colors.muted} /><Text style={styles.muted}>{event.location}</Text></View>}
            {!!event.time && <Text style={styles.eventTime}>{event.time}</Text>}
          </View>
        </View>;
      }) : <Text style={styles.muted}>Courier scan updates will appear here once available.</Text>}
    </>}
    {delivery.delivered && returnChecked && (returnData ? <View style={styles.returnBox}>
      <Text style={styles.status}>{returnLabels[returnData.status] || 'Return update pending'}</Text>
      {!!returnData.reverseAwb && <Text style={styles.muted}>Return tracking number: {returnData.reverseAwb}</Text>}
      <Text style={styles.muted}>Refund: {returnData.refundStatus === 'completed' ? 'Completed' : returnData.refundStatus === 'approved' ? 'Approved' : returnData.refundStatus === 'failed' ? 'Requires attention' : returnData.refundStatus === 'processing' ? 'Processing' : 'Pending'}</Text>
    </View> : withinWindow ? <View style={styles.returnBox}>
      {!returnOpen ? <Pressable accessibilityRole="button" onPress={() => setReturnOpen(true)} style={styles.action}><Text style={styles.link}>Request a return</Text></Pressable> : <>
        <Text style={styles.muted}>Choose products and quantities to return within the eligible return period. One return request can be submitted per order.</Text>
        {order.items.map(item => <View key={item.id} style={styles.itemChoice}>
          <Text style={styles.eventText}>{item.snapshot?.name || item.id}</Text>
          <View style={styles.quantityRow}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Decrease return quantity for ${item.snapshot?.name || item.id}`} onPress={() => setQuantities(current => ({ ...current, [item.id]: Math.max(0, (current[item.id] || 0) - 1) }))} style={styles.quantityButton}><Text style={styles.link}>−</Text></Pressable>
            <Text style={styles.eventText}>{quantities[item.id] || 0} / {item.quantity}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={`Increase return quantity for ${item.snapshot?.name || item.id}`} onPress={() => setQuantities(current => ({ ...current, [item.id]: Math.min(item.quantity, (current[item.id] || 0) + 1) }))} style={styles.quantityButton}><Text style={styles.link}>+</Text></Pressable>
          </View>
        </View>)}
        <TextInput accessibilityLabel="Reason for return" placeholder="Reason for return" value={reason} onChangeText={setReason} maxLength={500} style={styles.input} />
        <Pressable accessibilityRole="button" disabled={returnBusy || !withinWindow || reason.trim().length < 3 || !Object.values(quantities).some(value => value > 0)} onPress={async () => {
          setReturnBusy(true); setReturnError('');
          try { const result = await request<{ data: NonNullable<typeof returnData> }>(`/orders/${encodeURIComponent(order.id)}/return`, 'POST', { reason: reason.trim(), items: Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([id, quantity]) => ({ id, quantity })) }); if (alive.current) { setReturnData(result.data); setReturnOpen(false); documentChanged.current?.(); } }
          catch (e) { if (alive.current) setReturnError(e instanceof Error ? e.message : 'Could not request return.'); }
          finally { if (alive.current) setReturnBusy(false); }
        }} style={styles.action}><Text style={styles.link}>{returnBusy ? 'Submitting...' : 'Submit return request'}</Text></Pressable>
        <Pressable accessibilityRole="button" onPress={() => setReturnOpen(false)} style={styles.action}><Text style={styles.muted}>Cancel</Text></Pressable>
      </>}
    </View> : <View style={styles.returnBox}><Text style={styles.muted}>{Number.isFinite(deliveredTime) ? 'The return window has ended.' : 'Delivery date verification is pending. Contact support for help with a return.'}</Text></View>)}
    {!!returnError && <Text accessibilityRole="alert" style={styles.error}>{returnError}</Text>}
    {!!error && <Text accessibilityRole="alert" style={styles.error}>{error}</Text>}
      </ScrollView></View></View>
    </Modal>
  </>;
}

const styles = StyleSheet.create({
  launcher: { paddingHorizontal: 16, paddingVertical: 8 },
  deliveryActionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, borderRadius: 14, padding: 11, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line },
  deliverySummary: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 8 },
  deliveryCopy: { flex: 1, minWidth: 0, gap: 2 },
  deliveryTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  returnButton: { minWidth: 118, minHeight: 46, alignItems: 'center', justifyContent: 'center', borderRadius: 12, paddingHorizontal: 10, backgroundColor: colors.purple },
  returnButtonDisabled: { backgroundColor: '#E6E2EA', borderColor: '#DDD8E2' },
  returnButtonText: { color: '#fff', fontSize: 13, fontWeight: '800' },
  returnButtonTextDisabled: { color: '#89838E' },
  returnStatus: { minHeight: 40, justifyContent: 'center', borderRadius: 12, backgroundColor: colors.lavenderLight, paddingHorizontal: 10 },
  returnStatusText: { color: colors.purple, fontSize: 12, fontWeight: '700' },
  overlay: { flex: 1, backgroundColor: 'rgba(37,11,74,0.38)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 22, paddingVertical: 28 },
  popup: { width: '100%', maxWidth: 500, height: '72%', maxHeight: 620, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.bg, elevation: 12, shadowColor: colors.purpleDeep, shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.22, shadowRadius: 18 },
  modalContent: { paddingHorizontal: 16, paddingBottom: 30, gap: 12, backgroundColor: colors.bg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingVertical: 10, backgroundColor: colors.surface, borderBottomWidth: 1, borderColor: colors.line },
  modalTitle: { fontSize: 20, fontWeight: '800', color: colors.ink },
  close: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.lavenderLight },
  hero: { padding: 18, borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, gap: 7, marginTop: 4 },
  cancelledHero: { backgroundColor: '#FFF4F5', borderColor: '#F1C8D0' },
  heroLabel: { fontSize: 11, letterSpacing: 0.8, fontWeight: '800', color: colors.muted },
  heroStatus: { fontSize: 22, lineHeight: 28, fontWeight: '800', color: colors.purple },
  cancelledStatus: { color: '#B42F4D' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, title: { fontSize: 14, fontWeight: '700', color: colors.ink }, status: { fontSize: 14, fontWeight: '600', color: colors.purple },
  muted: { fontSize: 13, lineHeight: 19, color: colors.muted }, loading: { flexDirection: 'row', alignItems: 'center', gap: 8 }, action: { minHeight: 42, justifyContent: 'center', alignSelf: 'flex-start' }, link: { fontSize: 14, fontWeight: '700', color: colors.purple },
  journeyHeader: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 16, marginTop: 6 }, journeyTitle: { color: colors.ink, fontSize: 17, fontWeight: '800' },
  journeyRow: { flexDirection: 'row', minHeight: 94, gap: 12 }, journeyRail: { width: 34, alignItems: 'center' }, journeyDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: colors.line, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', zIndex: 1 }, journeyDone: { backgroundColor: colors.purple, borderColor: colors.purple }, journeyCurrent: { backgroundColor: colors.orange, borderColor: colors.orange }, journeyLine: { position: 'absolute', top: 31, bottom: -2, width: 2, backgroundColor: colors.line }, journeyLineDone: { backgroundColor: colors.purple }, journeyCopy: { flex: 1, gap: 4, paddingBottom: 14 }, journeyStepTitle: { color: colors.muted, fontSize: 15, fontWeight: '700' }, journeyStepComplete: { color: colors.ink }, journeyDate: { color: colors.muted, fontSize: 12 }, journeyDescription: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  historyRow: { flexDirection: 'row', minHeight: 66, gap: 10 }, timeline: { width: 16, alignItems: 'center' }, timelineDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.lavender, marginTop: 4 }, timelineDotCompleted: { backgroundColor: colors.purple }, timelineDotCurrent: { backgroundColor: colors.purple, width: 12, height: 12, borderRadius: 6 }, timelineLine: { width: 2, flex: 1, backgroundColor: colors.line, marginTop: 3 }, timelineLineCompleted: { backgroundColor: colors.purple }, historyCopy: { flex: 1, gap: 4, paddingBottom: 12 }, eventHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8 }, locationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 4 }, eventTime: { color: colors.muted, fontSize: 12, fontWeight: '600' }, eventText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.ink }, error: { fontSize: 13, lineHeight: 19, color: '#b42f4d' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 25 }, stepDot: { width: 18, height: 18, borderRadius: 9, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }, stepDone: { backgroundColor: colors.purple, borderColor: colors.purple }, stepMark: { color: '#fff', fontSize: 10, fontWeight: '700' }, stepText: { color: '#aaa', fontSize: 12 }, stepTextDone: { color: '#fff', fontWeight: '600' },
  returnBox: { borderTopWidth: 1, borderColor: colors.line, marginTop: 8, paddingTop: 12, gap: 7 }, input: { minHeight: 44, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 10, color: colors.ink, backgroundColor: colors.surface }, itemChoice: { gap: 4, paddingVertical: 5 }, quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 12 }, quantityButton: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: 9 },
});
