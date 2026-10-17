import { ReportDownloads } from "./ReportDownloads";
import { ProductPayment } from "./ProductPayment";
import { BookingManage } from "./BookingManage";
import { request } from "../services/customer-api";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import type { Order } from "../services/store";
import type { Product } from "../data/types";
import { asset } from "../services/assets";
import { colors } from "../theme";
import { Button, Icon, IconName } from "./ui";
import { orderStatusStyle } from "./OrderFilters";

export function OrderCard({ order, catalog, onCancel, onBookingChanged }: { order: Order; catalog: Product[]; onCancel: () => void; onBookingChanged: (order: Order) => void }) {
  const [cancelling, setCancelling] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [reason, setReason] = useState("");
  const [cancelError, setCancelError] = useState("");
  const [expanded, setExpanded] = useState(false);
  const status = orderStatusStyle(order.status);
  const statusColor = status.color;
  const statusBackground = status.background;
  const hasTests = !!order.slot || order.items.some(i => (i.snapshot || catalog.find(p => p.id === i.id))?.lab);
  const notes = order.deliveryNotes || order.recipient?.notes;
  const detail = (icon: IconName, label: string, value: string) => <View style={styles.detail}>
    <View style={styles.detailIcon}><Icon name={icon} size={18} color={colors.purple} /></View>
    <View style={styles.copy}><Text style={styles.label}>{label}</Text><Text style={styles.detailValue}>{value}</Text></View>
  </View>;
  return <View style={styles.card}>
    <View style={styles.header}>
      <View style={styles.copy}><Text style={styles.orderId}>#{order.id}</Text><Text style={styles.muted}>{order.date}</Text></View>
      <View style={[styles.status, { backgroundColor: statusBackground }]}>
        <Icon name={status.icon} size={15} color={statusColor} />
        <Text style={[styles.statusText, { color: statusColor }]}>{order.status}</Text>
      </View>
    </View>
    <View style={styles.items}>
      {order.items.map(item => {
        const product = item.snapshot || catalog.find(p => p.id === item.id);
        return <View key={item.id} style={styles.item}>
          <View style={styles.thumbnail}>{product ? <Image source={asset(product.image)} resizeMode="contain" style={styles.image} /> : <Icon name="cube-outline" color={colors.purple} />}</View>
          <View style={styles.copy}>
            <Text style={styles.name}>{product?.name || "Saved order item"}</Text>
            <Text style={styles.muted}>{product?.labName || (product?.lab ? "Lab test" : "Health essential")}</Text>
            <Text style={styles.quantity}>Qty {item.quantity}</Text>
            {item.area && <Text style={styles.muted}>Collection area: {item.area.name} - {item.area.postalCode}</Text>}
          </View>
        </View>;
      })}
    </View>
    {order.additionalMembers?.map(member => <View key={member.id} style={styles.patient}><View style={styles.copy}><Text style={styles.name}>{member.name}</Text>{member.items.map(item => <Text key={item.id} style={styles.muted}>{item.snapshot?.name || "Lab test"}</Text>)}</View></View>)}
    {order.totalEstimated && <Text style={styles.muted}>Estimated total. Final charges confirmed by Redcliffe.</Text>}
    {!hasTests && <ProductPayment order={order} onChanged={onBookingChanged} />}
    {hasTests && <ReportDownloads order={order} />}
    {hasTests && <BookingManage order={order} onChanged={onBookingChanged} />}
    {hasTests && order.recipient && <View style={styles.patient}>
      <Icon name="person-outline" color={colors.purple} size={22} />
      <View style={styles.copy}><Text style={styles.label}>TESTS BOOKED FOR</Text><Text style={styles.name}>{order.recipient.name}</Text><Text style={styles.muted}>{order.recipient.relationship === "Self" ? "Myself" : order.recipient.relationship}</Text></View>
    </View>}
    {!!order.paymentStatus && <Text style={[styles.muted, {paddingHorizontal:16,paddingBottom:12}]}>{order.paymentStatus}</Text>}
    {order.subtotal !== undefined && <View style={{ paddingHorizontal: 16, gap: 4 }}><Text style={styles.muted}>Subtotal: ?{order.subtotal}</Text><Text style={styles.muted}>Coupon discount{order.couponCode ? ` (${order.couponCode})` : ""}: ??{order.discount || 0}</Text><Text style={styles.muted}>{hasTests ? "Collection charges" : "Delivery"}: ?{hasTests ? order.collection || 0 : order.delivery || 0}</Text></View>}
    <View style={styles.totalRow}>
      <View style={styles.copy}><Text style={styles.label}>ORDER TOTAL</Text><Text style={styles.total}>₹{order.total.toLocaleString("en-IN")}</Text></View>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }} accessibilityLabel={`${expanded ? "Hide" : "View"} details for order ${order.id}`} onPress={() => setExpanded(!expanded)} style={styles.detailsButton}>
        <Text style={styles.link}>{expanded ? "Hide details" : "View details"}</Text><Icon name={expanded ? "chevron-up" : "chevron-down"} color={colors.purple} size={16} />
      </Pressable>
    </View>
    {expanded && <View style={styles.details}>
      {detail("location-outline", hasTests ? "Collection / delivery address" : "Delivery address", order.address)}
      {!!order.slot && detail("calendar-outline", "Collection slot", order.slot)}
      {!!order.recipient?.phone && hasTests && detail("call-outline", "Patient contact", order.recipient.phone)}
      {!!notes && detail("document-text-outline", "Delivery notes", notes)}
      {!!order.orderedBy && detail("person-circle-outline", "Ordered by", order.orderedBy.name || order.orderedBy.phone || order.orderedBy.email || "My account")}
    </View>}
    {hasTests && !/cancelled|canceled|completed|delivered|failed/i.test(order.status) && <View style={{ padding: 12, gap: 10 }}>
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
    {!hasTests && !/^MB[a-f0-9]{18}$/.test(order.id) && order.status === "Processing" && <Pressable accessibilityRole="button" accessibilityLabel={`Cancel demo order ${order.id}`} onPress={onCancel} style={({ pressed }) => [styles.cancel, pressed && { opacity: 0.6 }]}><Text style={styles.cancelText}>Cancel demo order</Text></Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  card: { borderRadius: 20, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: colors.line, overflow: "hidden" },
  header: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 12, padding: 16, backgroundColor: colors.lavenderLight, borderBottomWidth: 1, borderColor: colors.line },
  copy: { flex: 1, gap: 4 }, orderId: { fontSize: 13, fontWeight: "700", color: colors.ink }, muted: { fontSize: 12, color: colors.muted, lineHeight: 18 },
  status: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 7, borderRadius: 20 }, statusText: { fontSize: 13, fontWeight: "700" },
  items: { padding: 16, gap: 16 }, item: { flexDirection: "row", alignItems: "center", gap: 12 }, thumbnail: { width: 64, height: 64, borderRadius: 16, backgroundColor: colors.peach, padding: 6, alignItems: "center", justifyContent: "center" }, image: { width: "100%", height: "100%" },
  name: { fontSize: 14, fontWeight: "600", color: colors.ink, lineHeight: 21 }, quantity: { fontSize: 13, color: colors.purple, fontWeight: "600" },
  patient: { marginHorizontal: 16, marginBottom: 14, padding: 13, borderRadius: 14, backgroundColor: colors.lavenderLight, flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontSize: 12, fontWeight: "600", color: colors.muted, lineHeight: 16 }, totalRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10, padding: 16, borderTopWidth: 1, borderColor: colors.line }, total: { fontSize: 22, fontWeight: "800", color: colors.ink },
  detailsButton: { minHeight: 44, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 6, borderRadius: 12, backgroundColor: colors.peach }, link: { fontSize: 12, fontWeight: "600", color: colors.purple },
  details: { padding: 16, paddingTop: 0, gap: 16 }, detail: { flexDirection: "row", gap: 10 }, detailIcon: { paddingTop: 3 }, detailValue: { fontSize: 13, lineHeight: 20, color: colors.ink },
  cancel: { minHeight: 44, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderColor: colors.line, padding: 12 }, cancelText: { fontSize: 12, fontWeight: "600", color: "#b42f4d" },
});
