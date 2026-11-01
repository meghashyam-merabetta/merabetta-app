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
  return <View style={{ gap: 14 }}>
    <Text style={s.heading}>Available coupons</Text>
    <Text style={s.muted}>Use a coupon code at final checkout. One coupon per booking or order.</Text>
    {loading ? <Loader label="Loading active coupons..." /> : coupons.map(coupon => <View key={coupon.code} style={styles.ticket}>
      <View style={styles.discount}><Icon name="ticket-outline" color={colors.purple} size={24} /><Text style={styles.percent}>{Number(coupon.percent)}%</Text><Text style={s.tiny}>OFF</Text></View>
      <View style={styles.details}>
        <Text selectable style={s.heading}>{coupon.code}</Text>
        <Text style={s.text}>Save up to {'\u20B9'}{(Number(coupon.max_discount_paise) / 100).toLocaleString('en-IN')} ({coupon.percent}%)</Text>
        <Text style={s.tiny}>{coupon.scope === 'both' ? 'Labs & products' : coupon.scope === 'labs' ? 'Lab tests & packages' : 'Products'}</Text>
      </View>
    </View>)}
    {!loading && !error && !coupons.length && <Text style={s.muted}>No active coupons available right now.</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {!!error && <Button secondary label="Try again" disabled={loading} onPress={() => setReload(value => value + 1)} />}
  </View>;
}
const styles = StyleSheet.create({
  ticket: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 18, overflow: 'hidden', backgroundColor: '#FFFFFF' },
  discount: { width: 88, backgroundColor: colors.lavenderLight, padding: 12, alignItems: 'center', justifyContent: 'center', gap: 5 },
  percent: { fontSize: 24, fontWeight: '800', color: colors.purple },
  details: { flex: 1, padding: 16, gap: 6 },
});
