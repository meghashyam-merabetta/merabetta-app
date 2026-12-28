import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { PriceSummary } from "./PriceSummary";
import { LinearGradient } from 'expo-linear-gradient';
import { formatAddress } from "../services/recipients";
import { ReportDownloads } from "./ReportDownloads";
import { ProductPayment } from "./ProductPayment";
import { OrderDocument } from './OrderDocument';
import { BookingManage } from "./BookingManage";
import { ShipmentTracking } from './ShipmentTracking';
import { request } from "../services/customer-api";
import React, { useState } from "react";
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native';
import type { Order } from "../services/store";
import type { Product } from "../data/types";
import { asset } from "../services/assets";
import { colors } from "../theme";
import { Button, Icon, IconName } from "./ui";
import { orderStatusStyle } from "./OrderFilters";
import { orderLabel, orderDate, orderLabId, orderStatusText, canRequestCancellation, cancellationText } from '../services/order-presentation';

export function OrderCard({ order, catalog, onCancel, onBookingChanged }: { order: Order; catalog: Product[]; onCancel: () => void; onBookingChanged: (order: Order) => void }) {
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [documentRevision, setDocumentRevision] = useState(0);
  const [showAllItems, setShowAllItems] = useState(false);
  const statusText = orderStatusText(order);
  const cancelReason = cancellationText(order);
  const status = orderStatusStyle(statusText);
  const statusColor = status.color;
  const statusBackground = status.background;
  const hasTests = order.kind === 'labs' || !!order.providerBookingId || !!order.slot || order.items.some(i => i.id.startsWith('redcliffe:') || (i.snapshot || catalog.find(p => p.id === i.id))?.lab);
  const displayId = orderLabel(order, hasTests);
  const savedItems = [...order.items, ...(order.additionalMembers || []).flatMap(member => member.items)];
  const subtotal = order.subtotal ?? savedItems.reduce((sum, item) => sum + (item.snapshot?.price || 0) * item.quantity, 0);
  const mrp = savedItems.reduce((sum, item) => sum + (item.snapshot?.mrp ?? item.snapshot?.price ?? 0) * item.quantity, 0);
  const discount = order.discount || 0;
  const charges = (hasTests ? order.collection : order.delivery) ?? Math.max(0, order.total - subtotal + discount);
  const savedBill = { subtotal, mrp, discount, delivery: charges, handling: order.handling || 0, total: order.total, savings: mrp - subtotal + discount };
  const savedCoupon = order.couponCode ? { code: order.couponCode, scope: 'both' as const, percent: 0, max_discount_paise: discount * 100 } : null;
  const addressSnapshot = order.addressSnapshot || order.deliveryAddress || order.recipient?.address;
  const orderAddress = addressSnapshot ? formatAddress(addressSnapshot) : order.address;
  const notes = order.deliveryNotes || order.recipient?.notes;
  const detail = (icon: IconName, label: string, value: string) => <View style={styles.detail}>
    <View style={styles.detailIcon}><Icon name={icon} size={18} color={colors.purple} /></View>
    <View style={styles.copy}><Text style={styles.label}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>
  </View>;
  return <View style={styles.card}>
    <LinearGradient colors={['#F0E2F8', '#FFFAFF']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
      <View style={styles.headerCopy}>
        <View style={styles.headerIcon}><Icon name={hasTests ? 'flask-outline' : 'bag-handle-outline'} size={17} color={colors.purple} /></View>
        <View style={styles.copy}><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.orderId}>{displayId}</Text><Text style={styles.headerDate}>{orderDate(order.date)}</Text></View>
        <View style={[styles.status, { backgroundColor: statusBackground }]}><Icon name={status.icon} size={15} color={statusColor} /><Text numberOfLines={2} style={[styles.statusText, { color: statusColor }]}>{statusText}</Text></View>
      </View>
    </LinearGradient>
    <View style={styles.items}>
      {(showAllItems ? order.items : order.items.slice(0, 2)).map(item => {
        const product = item.snapshot || catalog.find(p => p.id === item.id);
        return <View key={item.id} style={styles.item}>
          <View style={styles.thumbnail}>{product ? <Image source={asset(product.image)} resizeMode="contain" style={styles.image} /> : <Icon name="cube-outline" color={colors.purple} />}</View>
          <View style={styles.copy}>
            <Text numberOfLines={showAllItems || expanded ? undefined : 2} style={styles.name}>{product?.name || "Saved order item"}</Text>
            <Text style={styles.quantity}>{hasTests ? "Lab test" : "Product"} | Qty {item.quantity}</Text>
            {(showAllItems || expanded) && item.area && <Text style={styles.muted}>Collection area: {item.area.name} - {item.area.postalCode}</Text>}
          </View>
        </View>;
      })}
    </View>
    {order.items.length > 2 && <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAllItems }} onPress={() => setShowAllItems(value => !value)} style={styles.itemsToggle}><Text style={styles.quantity}>{showAllItems ? "Show fewer items" : `View all ${order.items.length} items`}</Text></Pressable>}
    {hasTests && order.recipient && <Text style={styles.patientSummary}>For {order.recipient.name}{order.additionalMembers?.length ? ` + ${order.additionalMembers.length} family members` : ""}</Text>}
    {hasTests && !!order.slot && <View style={styles.visitSummary}><Icon name="calendar-outline" size={15} color={colors.purple} /><Text style={[styles.muted, { flex: 1 }]}>{order.slot}</Text></View>}
    {hasTests && !!order.reports?.length && <View style={{ paddingHorizontal: 14, paddingBottom: 12 }}><ReportDownloads order={order} /></View>}
    {order.totalEstimated && <Text style={[styles.muted, { paddingHorizontal: 14, paddingBottom: 8 }]}>Estimated total. Final charges confirmed by {orderLabId(order) === 'healthians' ? 'Healthians' : 'Redcliffe'}.</Text>}
    {!hasTests && <ProductPayment order={order} onChanged={onBookingChanged} />}
    {!hasTests && <ShipmentTracking order={order} onDocumentChanged={() => setDocumentRevision(value => value + 1)} onOrderStatusChanged={status => onBookingChanged({ ...order, status, displayStatus: undefined })} />}
    {!!cancelReason && <Text style={[styles.muted, { paddingHorizontal: 14, paddingBottom: 8 }]}>Cancellation reason: {cancelReason}</Text>}
    {!hasTests && canRequestCancellation(order) && <View style={{ paddingHorizontal: 14, paddingBottom: 10 }}><Button secondary label="Cancel order" onPress={() => { setExpanded(true); setConfirmCancel(true); }} /></View>}
    <View style={styles.totalRow}>
      <View style={{ gap: 3 }}><Text style={styles.label}>{order.paymentMethod === 'cod' ? 'Pay on delivery' : order.totalEstimated ? 'Estimated total' : 'Order total'}</Text><Text style={styles.total}>{'\u20B9'}{order.total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</Text></View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${expanded ? "Hide" : "View"} details for ${displayId}`} onPress={() => setExpanded(!expanded)} style={styles.detailsButton}>
        <Text style={styles.link}>{expanded ? "Hide details" : "View details"}</Text><Icon name={expanded ? "chevron-up" : "chevron-down"} color={colors.purple} size={16} />
      </Pressable>
    </View>
    {expanded && <>
      {!hasTests && <OrderDocument order={order} revision={documentRevision} />}
      {hasTests && <BookingManage order={order} onChanged={onBookingChanged} />}
      {!!order.paymentStatus && order.paymentStatus.trim().toLowerCase() !== 'payment to redcliffe' && <Text style={[styles.muted, {paddingHorizontal:14,paddingBottom:12}]}>{order.paymentStatus}</Text>}
      {!!(order as Order & { refundStatus?: string }).refundStatus && <Text style={[styles.muted, {paddingHorizontal:14,paddingBottom:12}]}>Refund: {({ REFUND_PROCESSED: 'Processed', REFUND_INITIATED: 'Initiated', REFUND_FAILED: 'Failed' } as Record<string, string>)[(order as Order & { refundStatus?: string }).refundStatus!] || (order as Order & { refundStatus?: string }).refundStatus}</Text>}
      <View style={styles.billing}><PriceSummary key={order.id} bill={savedBill} coupon={savedCoupon} labs={hasTests} collapsible /></View>
    </>}
    {expanded && <View style={styles.details}>
      {!hasTests && detail("card-outline", "Payment mode", order.paymentMethod === 'cod' ? 'Cash on Delivery (COD)' : order.paymentMethod === 'online' ? 'Online payment' : 'Not available')}
    {hasTests && order.recipient && <View style={styles.patient}>
      <Icon name="person-outline" color={colors.purple} size={22} />
      <View style={styles.copy}><Text style={styles.label}>TESTS BOOKED FOR</Text><Text style={styles.name}>{order.recipient.name}</Text><Text style={styles.muted}>{order.recipient.relationship === "Self" ? "Myself" : order.recipient.relationship}</Text></View>
    </View>}
    {order.additionalMembers?.map(member => <View key={member.id} style={styles.patient}><View style={styles.copy}><Text style={styles.name}>{member.name}</Text>{member.items.map(item => <Text key={item.id} style={styles.muted}>{item.snapshot?.name || "Lab test"}</Text>)}</View></View>)}
      {detail("location-outline", hasTests ? "Collection / delivery address" : "Delivery address", orderAddress)}
      {!!order.slot && detail("calendar-outline", "Collection slot", order.slot)}
      {!!order.recipient?.phone && hasTests && detail("call-outline", "Patient contact", order.recipient.phone)}
      {!!notes && detail("document-text-outline", "Delivery notes", notes)}
      {!!order.orderedBy && detail("person-circle-outline", "Ordered by", order.orderedBy.name || order.orderedBy.phone || order.orderedBy.email || "My account")}
    </View>}
    {expanded && ((hasTests && order.canManageBooking === true) || (!hasTests && confirmCancel)) && <View style={{ padding: 12, gap: 10 }}>
      {!confirmCancel ? <Button secondary label="Cancel booking" onPress={() => setConfirmCancel(true)} /> : <Modal transparent visible animationType="fade" onRequestClose={() => setConfirmCancel(false)}><View style={styles.modalBackdrop}><View style={styles.modalCard}>
        <Text style={styles.name}>Cancel this booking?</Text>
        <Text style={styles.muted}>{hasTests ? 'Cancellation is available while the collection booking is still eligible. The provider will confirm the cancellation.' : 'Cancellation is allowed only before the shipment is booked. Refunds are processed according to payment status.'}</Text>
        <TextInput accessibilityLabel="Cancellation reason" placeholder="Reason for cancellation" value={reason} onChangeText={setReason} editable={!cancelling} maxLength={500} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12 }} />
        {!!cancelError && <Text accessibilityRole="alert" style={styles.cancelText}>{cancelError}</Text>}
        <Button loading={cancelling} disabled={reason.trim().length < 3} label={cancelling ? "Cancelling booking..." : "Confirm cancellation"} onPress={async () => {
          if (cancelling) return;
          setCancelling(true); setCancelError("");
          try { const response = await request<{ data: Partial<Order> }>(hasTests ? "/lab-bookings/" + encodeURIComponent(order.id) + "/cancel" : "/orders/" + encodeURIComponent(order.id) + "/cancel", "POST", { reason: reason.trim() }); onBookingChanged({ ...order, ...response.data, status: "Cancelled", displayStatus: undefined }); setConfirmCancel(false); setReason(""); }
          catch (e) { setCancelError(e instanceof Error ? e.message : "Could not cancel booking."); }
          finally { setCancelling(false); }
        }} />
        <Button secondary disabled={cancelling} label="Keep booking" onPress={() => setConfirmCancel(false)} />
      </View></View></Modal>}
    </View>}
    {!hasTests && !/^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(order.id) && order.status === "Processing" && <Pressable accessibilityRole="button" accessibilityLabel={`Cancel demo order ${order.id}`} onPress={onCancel} style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.6 }]}><Text style={styles.cancelText}>Cancel demo order</Text></Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(28, 15, 42, 0.48)', justifyContent: 'center', padding: 22 },
  modalCard: { backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 10 },
  itemsToggle: { paddingHorizontal: 16, minHeight: 44, justifyContent: "center" },
  patientSummary: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 12, color: colors.muted },
  card: { borderRadius: 20, backgroundColor: colors.surface, borderWidth: 1, borderColor: '#FFFFFF', overflow: "hidden", shadowColor: colors.purpleDeep, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 },
  header: { gap: 7, padding: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  headerCopy: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  headerIcon: { width: 28, height: 28, borderRadius: 9, backgroundColor: '#E8D6F4', alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 0.6, color: colors.purple },
  headerDate: { fontSize: 10, lineHeight: 14, color: colors.muted },
  billing: { marginHorizontal: 14, marginBottom: 12, padding: 12, borderRadius: 16, backgroundColor: colors.lavenderLight, borderWidth: 1, borderColor: colors.line },
  copy: { flex: 1, gap: 4 }, orderId: { fontSize: 14, lineHeight: 20, fontWeight: "700", color: colors.ink }, muted: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  status: { maxWidth: '55%', flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 }, statusText: { flexShrink: 1, fontSize: 11, fontWeight: "700" },
  items: { padding: 14, gap: 10 }, item: { flexDirection: "row", alignItems: "center", gap: 12 }, thumbnail: { width: 56, height: 56, borderRadius: 12, backgroundColor: colors.lavenderLight, padding: 6, alignItems: "center", justifyContent: "center" }, image: { width: "100%", height: "100%" },
  name: { fontSize: 14, fontWeight: "700", color: colors.ink, lineHeight: 20 }, quantity: { fontSize: 12, color: colors.muted },
  visitSummary: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, paddingBottom: 12 },
  patient: { padding: 10, borderRadius: 14, backgroundColor: colors.lavenderLight, flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 12, fontWeight: "600", color: colors.muted, lineHeight: 16 }, totalRow: { padding: 14, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: '#FCF8FF', flexDirection: "row", flexWrap: "wrap", justifyContent: 'space-between', alignItems: "center", gap: 8 }, total: { fontSize: 20, lineHeight: 25, fontWeight: "700", color: colors.ink },
  detailsButton: { flexShrink: 1, minWidth: 128, minHeight: 40, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, borderRadius: 12, borderWidth: 1, borderColor: '#D8B9E8', backgroundColor: '#F1E5F8' }, link: { flexShrink: 1, fontSize: 14, fontWeight: "700", color: colors.purple },
  details: { padding: 14, borderTopWidth: 1, borderTopColor: colors.line, gap: 12 }, detail: { flexDirection: "row", gap: 10 }, detailIcon: { paddingTop: 3 }, detailValue: { fontSize: 13, lineHeight: 20, color: colors.ink },
  cancel: { minHeight: 44, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderColor: colors.line, padding: 12 }, cancelText: { fontSize: 12, fontWeight: "600", color: "#b42f4d" },
});
