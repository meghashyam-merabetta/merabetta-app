import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { request } from '../services/customer-api';
import type { Coupon } from '../services/commerce';
import { colors, s } from '../theme';
import { Button, Icon, Loader } from './ui';

export function ActiveCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true); setError('');
      try {
        const results = await Promise.all(['labs', 'products'].map(scope => request<{ data: Coupon[] }>('/coupons?scope=' + scope)));
        if (active) setCoupons([...new Map(results.flatMap(result => result.data).map(coupon => [coupon.code, coupon])).values()].sort((a, b) => a.code.localeCompare(b.code)));
      } catch (e) {
        if (active) { setCoupons([]); setError(e instanceof Error ? e.message : 'Could not load coupons.'); }
      } finally { if (active) setLoading(false); }
    };
    void load();
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') void load(); });
    return () => { active = false; subscription.remove(); };
  }, [reload]);
  return <View style={styles.container}>
    <View style={styles.heading}><View style={styles.headingIcon}><Icon name="pricetag" color="#FFFFFF" size={19} /></View><View style={{ flex: 1, gap: 3 }}><Text style={s.heading}>Available coupons</Text><Text style={styles.intro}>Save on this order with an eligible code.</Text></View></View>
    <View style={styles.note}><Icon name="information-circle-outline" size={16} color={colors.purple} /><Text style={styles.noteText}>Apply one coupon at checkout to see your final savings.</Text></View>
    {loading ? <Loader label="Loading active coupons..." /> : coupons.map(coupon => <View key={coupon.code} style={styles.ticket}>
      <View style={styles.discount}><Icon name="ticket-outline" color={colors.purple} size={24} /><Text style={styles.percent}>{Number(coupon.percent)}%</Text><Text style={s.tiny}>OFF</Text></View>
      <View style={styles.details}>
        <Text selectable style={s.heading}>{coupon.code}</Text>
        <Text style={s.text}>Save up to {'\u20B9'}{(Number(coupon.max_discount_paise) / 100).toLocaleString('en-IN')} ({coupon.percent}%)</Text>
        <Text style={s.tiny}>{coupon.scope === 'both' ? 'Labs & products' : coupon.scope === 'labs' ? 'Lab tests & packages' : 'Products'}</Text>
      </View>
    </View>)}
    {!loading && !error && !coupons.length && <View style={styles.empty}><Icon name="ticket-outline" color={colors.muted} size={24} /><Text style={s.muted}>No active coupons available right now.</Text></View>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {!!error && <Button secondary label="Try again" disabled={loading} onPress={() => setReload(value => value + 1)} />}
  </View>;
}
const styles = StyleSheet.create({
  container: { gap: 12, padding: 14, borderRadius: 22, borderWidth: 1, borderColor: '#E7D7EF', backgroundColor: '#FBF7FE' },
  heading: { flexDirection: 'row', alignItems: 'center', gap: 10 }, headingIcon: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.purple, alignItems: 'center', justifyContent: 'center' },
  intro: { color: colors.muted, fontSize: 11, lineHeight: 16 },
  note: { flexDirection: 'row', alignItems: 'center', gap: 7, padding: 10, borderRadius: 12, backgroundColor: '#F1E7F7' }, noteText: { flex: 1, color: colors.ink, fontSize: 11, lineHeight: 16 },
  ticket: { flexDirection: 'row', borderWidth: 1, borderColor: '#E6D5EE', borderRadius: 17, overflow: 'hidden', backgroundColor: '#FFFFFF', minHeight: 98, shadowColor: colors.purpleDeep, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.07, shadowRadius: 7, elevation: 2 },
  discount: { width: 84, backgroundColor: '#F1E7F7', padding: 10, alignItems: 'center', justifyContent: 'center', gap: 4, borderRightWidth: 1, borderRightColor: '#E6D5EE' },
  percent: { fontSize: 23, fontWeight: '800', color: colors.purple },
  details: { flex: 1, padding: 13, gap: 5, justifyContent: 'center' },
  empty: { alignItems: 'center', gap: 8, padding: 18, backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: colors.line },
});
