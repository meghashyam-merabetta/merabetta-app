import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { PriceSummary } from "./PriceSummary";
import { LinearGradient } from 'expo-linear-gradient';
import { formatAddress } from "../services/recipients";
import { ReportDownloads } from "./ReportDownloads";
import { ProductPayment } from "./ProductPayment";
import { PaymentReceipt } from './PaymentReceipt';
import { BookingManage } from "./BookingManage";
import { ShipmentTracking } from './ShipmentTracking';
import { request } from "../services/customer-api";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, View } from 'react-native';
import type { Order } from "../services/store";
import type { Product } from "../data/types";
import { asset } from "../services/assets";
import { brandGradient, colors } from "../theme";
import { Button, Icon, IconName } from "./ui";
import { orderStatusStyle } from "./OrderFilters";
import { orderLabel, orderDate } from '../services/order-presentation';

export function OrderCard({ order, catalog, onCancel, onBookingChanged }: { order: Order; catalog: Product[]; onCancel: () => void; onBookingChanged: (order: Order) => void }) {
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [showAllItems, setShowAllItems] = useState(false);
  const status = orderStatusStyle(order.status);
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
    <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.header}>
      <View style={styles.headerCopy}>
        <View style={styles.headerIcon}><Icon name={hasTests ? 'flask-outline' : 'bag-handle-outline'} size={20} color="#FFFFFF" /></View>
        <View style={styles.copy}><Text style={styles.eyebrow}>{hasTests ? 'LAB BOOKING' : 'PRODUCT ORDER'}</Text><Text style={styles.orderId}>{displayId}</Text><Text style={styles.headerDate}>{orderDate(order.date)}</Text></View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
      <View style={[styles.status, { backgroundColor: statusBackground, alignSelf: 'center' }]}>
        <Icon name={status.icon} size={15} color={statusColor} />
        <Text style={[styles.statusText, { color: statusColor }]}>{order.status}</Text>
      </View>
      {hasTests && <ReportDownloads order={order} />}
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
    {order.totalEstimated && <Text style={styles.muted}>Estimated total. Final charges confirmed by Redcliffe.</Text>}
    {!hasTests && <ProductPayment order={order} onChanged={onBookingChanged} />}
    {!hasTests && <PaymentReceipt order={order} />}
    {!hasTests && <ShipmentTracking order={order} />}
    {hasTests && <BookingManage order={order} onChanged={onBookingChanged} />}

    {!!order.paymentStatus && order.paymentStatus.trim().toLowerCase() !== 'payment to redcliffe' && <Text style={[styles.muted, {paddingHorizontal:16,paddingBottom:12}]}>{order.paymentStatus}</Text>}
    <View style={styles.billing}><PriceSummary key={order.id} bill={savedBill} coupon={savedCoupon} labs={hasTests} collapsible />{order.paymentMethod === 'cod' && <Text style={{color:colors.purple,marginTop:8}}>Cash on Delivery · Pay on delivery</Text>}</View>
    <View style={styles.totalRow}>

      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${expanded ? "Hide" : "View"} details for ${displayId}`} onPress={() => setExpanded(!expanded)} style={styles.detailsButton}>
        <Icon name="document-text-outline" color={colors.purple} size={19} />
        <Text style={styles.link}>{expanded ? "Hide details" : "View details"}</Text><Icon name={expanded ? "chevron-up" : "chevron-down"} color={colors.purple} size={16} />
      </Pressable>
    </View>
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
    {hasTests && order.canManageBooking === true && <View style={{ padding: 12, gap: 10 }}>
      {!confirmCancel ? <Button secondary label="Cancel booking" onPress={() => setConfirmCancel(true)} /> : <>
        <Text style={styles.name}>Cancel this booking?</Text>
        <Text style={styles.muted}>Cancellation charges may apply as per Redcliffe policy.</Text>
        <TextInput accessibilityLabel="Cancellation reason" placeholder="Reason for cancellation" value={reason} onChangeText={setReason} editable={!cancelling} maxLength={500} style={{ borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12 }} />
        {!!cancelError && <Text accessibilityRole="alert" style={styles.cancelText}>{cancelError}</Text>}
        <Button loading={cancelling} disabled={reason.trim().length < 3} label={cancelling ? "Cancelling booking..." : "Confirm cancellation"} onPress={async () => {
          if (cancelling) return;
          setCancelling(true); setCancelError("");
          try { const updated = await request<Order>("/lab-bookings/" + encodeURIComponent(order.id) + "/cancel", "POST", { reason: reason.trim() }); onBookingChanged(updated); setConfirmCancel(false); }
          catch (e) { setCancelError(e instanceof Error ? e.message : "Could not cancel booking."); }
          finally { setCancelling(false); }
        }} />
        <Button secondary disabled={cancelling} label="Keep booking" onPress={() => setConfirmCancel(false)} />
      </>}
    </View>}
    {!hasTests && !/^MB(?:[0-9]{11}|[a-f0-9]{18})$/.test(order.id) && order.status === "Processing" && <Pressable accessibilityRole="button" accessibilityLabel={`Cancel demo order ${order.id}`} onPress={onCancel} style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.6 }]}><Text style={styles.cancelText}>Cancel demo order</Text></Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  itemsToggle: { paddingHorizontal: 16, minHeight: 44, justifyContent: "center" },
  patientSummary: { paddingHorizontal: 16, paddingBottom: 8, fontSize: 12, color: colors.muted },
  card: { borderRadius: 20, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  header: { gap: 12, padding: 16 },
  headerCopy: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#FFFFFF20', alignItems: 'center', justifyContent: 'center' },
  eyebrow: { fontSize: 9, fontWeight: '700', letterSpacing: 1.3, color: '#E9D9F4' },
  headerDate: { fontSize: 11, lineHeight: 17, color: '#F1E5F7' },
  billing: { marginHorizontal: 14, padding: 12, borderRadius: 16, backgroundColor: colors.lavenderLight, borderWidth: 1, borderColor: colors.line },
  copy: { flex: 1, gap: 4 }, orderId: { fontSize: 15, fontWeight: "800", color: '#FFFFFF' }, muted: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  status: { alignSelf: 'flex-start', maxWidth: '100%', flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 }, statusText: { flexShrink: 1, fontSize: 11, fontWeight: "700" },
  items: { padding: 14, gap: 10 }, item: { flexDirection: "row", alignItems: "center", gap: 12 }, thumbnail: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.peach, padding: 6, alignItems: "center", justifyContent: "center" }, image: { width: "100%", height: "100%" },
  name: { fontSize: 14, fontWeight: "600", color: colors.ink, lineHeight: 21 }, quantity: { fontSize: 13, color: colors.purple, fontWeight: "600" },
  patient: { padding: 10, borderRadius: 14, backgroundColor: colors.lavenderLight, flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 12, fontWeight: "600", color: colors.muted, lineHeight: 16 }, totalRow: { paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 }, total: { fontSize: 22, fontWeight: "800", color: colors.ink },
  detailsButton: { flexGrow: 1, flexShrink: 1, minHeight: 48, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10, borderRadius: 12 }, link: { flex: 1, fontSize: 14, fontWeight: "600", color: colors.purple },
  details: { padding: 14, paddingTop: 0, gap: 12 }, detail: { flexDirection: "row", gap: 10 }, detailIcon: { paddingTop: 3 }, detailValue: { fontSize: 13, lineHeight: 20, color: colors.ink },
  cancel: { minHeight: 44, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderColor: colors.line, padding: 12 }, cancelText: { fontSize: 12, fontWeight: "600", color: "#b42f4d" },
});
