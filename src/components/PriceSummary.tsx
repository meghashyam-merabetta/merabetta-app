import { ResponsiveText as Text } from './ResponsiveText';
import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { type Coupon, totals } from '../services/commerce';
import { colors, s } from '../theme';
import { Card, Icon } from './ui';

const money = (value: number) => '\u20B9' + value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function PriceSummary({ bill, coupon, labs = false, collapsible = false }: { bill: ReturnType<typeof totals>; coupon: Coupon | null | false; labs?: boolean; collapsible?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const offerDiscount = Math.round((bill.mrp - bill.subtotal) * 100) / 100;
  const discountedPrice = Math.round((bill.subtotal - bill.discount) * 100) / 100;
  const row = (label: string, amount: string, saving = false) => <View style={styles.row}><Text style={styles.label}>{label}</Text><Text style={[styles.amount, saving && styles.green]}>{amount}</Text></View>;
  const Container = collapsible ? View : Card;
  return <Container>
    <View style={{ gap: 10 }}>
    {collapsible && <View style={styles.orderTotal}>
      <View style={styles.row}><Text style={styles.orderTotalLabel}>Total amount</Text><Text style={styles.orderTotalAmount}>{money(bill.total)}</Text></View>
    </View>}
    {collapsible ? <Pressable accessibilityRole="button" accessibilityLabel="Price summary" accessibilityState={{ expanded }} onPress={() => setExpanded(value => !value)} style={styles.toggle}>
      <Icon name="receipt-outline" color={colors.purple} size={22} />
      <Text style={styles.toggleLabel}>Price summary</Text>
      <Icon name={expanded ? 'chevron-up' : 'chevron-down'} color={colors.purple} size={20} />
    </Pressable> : <View style={s.row}><Icon name="receipt-outline" color={colors.purple} size={22} /><Text style={s.heading}>Price summary</Text></View>}
    {(!collapsible || expanded) && <>
    {offerDiscount >= 0 && <>
      {row('Total MRP', money(bill.mrp))}
      {row('Offer discount', '- ' + money(offerDiscount), true)}
    </>}
    <View style={styles.subtotal}>{row(offerDiscount >= 0 ? 'Offer price' : 'Test amount', money(bill.subtotal))}</View>
    {!!coupon && <>
      {row(`Coupon discount (${coupon.code})`, '- ' + money(bill.discount), true)}
      <View style={styles.subtotal}>{row('Price after coupon', money(discountedPrice))}</View>
    </>}
    {labs
      ? bill.delivery > 0 && row('Collection charges', money(bill.delivery))
      : row('Delivery charges', bill.delivery ? money(bill.delivery) : 'FREE')}
    {!!bill.handling && row('Handling charges', money(bill.handling))}
    {!!bill.roundOff && row('Round off', money(bill.roundOff))}
    {!collapsible && <View style={styles.final}>
      <View style={styles.row}><Text style={styles.finalLabel}>Final amount</Text><Text style={styles.finalAmount}>{money(bill.total)}</Text></View>
    </View>}
    </>}
    </View>
  </Container>;
}

const styles = StyleSheet.create({
  orderTotal: { paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  orderTotalLabel: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  orderTotalAmount: { color: colors.purpleDeep, fontSize: 24, fontWeight: '800', fontVariant: ['tabular-nums'] },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44 },
  toggleLabel: { flex: 1, flexShrink: 1, color: colors.purple, fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', justifyContent: 'space-between', columnGap: 12, rowGap: 4 },
  label: { color: colors.muted, fontSize: 13, lineHeight: 20, flexShrink: 1 },
  amount: { color: colors.ink, fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  green: { color: '#18724B' },
  subtotal: { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
  final: { backgroundColor: colors.purpleDeep, borderRadius: 14, padding: 14, gap: 7 },
  finalLabel: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  finalAmount: { color: '#FFFFFF', fontSize: 25, fontWeight: '800', fontVariant: ['tabular-nums'] },
});
