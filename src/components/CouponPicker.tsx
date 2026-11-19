import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native';
import { request } from '../services/customer-api';
import type { Coupon } from '../services/commerce';
import { colors, s } from '../theme';
import { Button, Card, Icon } from './ui';

export function CouponPicker({ scope, value, onChange, disabled = false, autoApply = false, eligibleSubtotal = 0 }: { scope: 'labs' | 'products'; value: Coupon | null; onChange: (coupon: Coupon | null) => void; disabled?: boolean; autoApply?: boolean; eligibleSubtotal?: number }) {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [reload, setReload] = useState(0);
  const mounted = useRef(false);
  const autoApplied = useRef(false);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    request<{ data: Coupon[] }>('/coupons?scope=' + scope)
      .then(({ data }) => { if (active) setCoupons(data); })
      .catch(e => { if (active) { setCoupons([]); setError(e.message); } })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [scope, reload]);
  useEffect(() => {
    if (scope === 'labs' && eligibleSubtotal <= 0 && value) onChange(null);
  }, [scope, eligibleSubtotal, value, onChange]);
  useEffect(() => {
    if (!autoApply || scope !== 'labs' || loading || eligibleSubtotal <= 0 || value || autoApplied.current || !coupons.length) return;
    autoApplied.current = true;
    onChange(coupons[0]);
  }, [autoApply, scope, loading, eligibleSubtotal, value, coupons, onChange]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') setReload(n => n + 1);
    });
    return () => subscription.remove();
  }, []);
  const apply = async (input: string) => {
    setBusy(true); setError('');
    try {
      const { data } = await request<{ data: Coupon[] }>('/coupons?scope=' + scope);
      if (!mounted.current) return;
      setCoupons(data);
      const coupon = data.find(c => c.code === input.trim().toUpperCase());
      if (scope === 'labs' && eligibleSubtotal <= 0) { onChange(null); setError('Coupons apply only to tests with an offer adjustment.'); return; }
      if (!coupon) { onChange(null); setError('This coupon is invalid or no longer active.'); return; }
      onChange(coupon); setCode('');
    } catch (e) { if (mounted.current) setError(e instanceof Error ? e.message : 'Could not check coupon.'); }
    finally { if (mounted.current) setBusy(false); }
  };
  const locked = disabled || busy;
  const ticket = (coupon: Coupon, applied = false) => <View key={coupon.code} style={[styles.ticket, applied && styles.appliedTicket]}>
    <View style={[styles.discountPanel, applied && styles.appliedPanel]}>
      <Icon name={applied ? 'checkmark-circle' : 'ticket-outline'} size={22} color={applied ? '#18724B' : colors.purple} />
      <Text style={[styles.percent, applied && styles.green]}>{Number(coupon.percent)}%</Text>
      <Text style={[styles.off, applied && styles.green]}>OFF</Text>
    </View>
    <View style={styles.seam}><View style={styles.perforation} /><View style={[styles.notch, styles.topNotch]} /><View style={[styles.notch, styles.bottomNotch]} /></View>
    <View style={styles.ticketBody}>
      <Text selectable style={styles.code}>{coupon.code}</Text>
      <Text style={styles.cap}>Save up to {'\u20B9'}{(Number(coupon.max_discount_paise) / 100).toLocaleString('en-IN')} ({coupon.percent}%)</Text>
      <Text style={s.tiny}>{coupon.scope === 'both' ? 'Labs & products' : coupon.scope === 'labs' ? 'Lab tests & packages' : 'Products'}</Text>
      <View style={styles.ticketFooter}>
        <Text accessibilityLiveRegion="polite" style={[styles.status, applied && styles.green]}>{applied ? 'Coupon applied' : 'Available for you'}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel={applied ? (autoApply && scope === 'labs' ? 'Default coupon applied ' : 'Remove coupon ') + coupon.code : 'Apply coupon ' + coupon.code} accessibilityState={{ disabled: locked || (applied && autoApply && scope === 'labs') }} disabled={locked || (applied && autoApply && scope === 'labs')} onPress={() => applied ? onChange(null) : void apply(coupon.code)} style={({ pressed }) => [styles.ticketAction, applied && styles.removeAction, (pressed || locked || (applied && autoApply && scope === 'labs')) && styles.dim]}>
          <Text style={[styles.actionText, applied && styles.removeText]}>{applied ? autoApply && scope === 'labs' ? 'Auto applied' : 'Remove' : 'Apply'}</Text>
        </Pressable>
      </View>
    </View>
  </View>;
  return <Card>
    <View style={s.row}><View style={styles.headerIcon}><Icon name="pricetag-outline" color={colors.purple} size={22} /></View><View style={{ flex: 1 }}><Text style={s.heading}>Offers & coupons</Text><Text style={s.tiny}>A little extra saving on your care</Text></View></View>
    {scope === 'labs' && eligibleSubtotal <= 0 ? <Text style={s.muted}>No selected test has an offer adjustment eligible for a coupon.</Text> : value ? ticket(value, true) : <>
      <View style={styles.inputRow}>
        <TextInput style={styles.input} accessibilityLabel="Coupon code" placeholder="Enter coupon code" placeholderTextColor={colors.muted} autoCapitalize="characters" autoCorrect={false} maxLength={40} value={code} onChangeText={setCode} onFocus={() => setReload(n => n + 1)} editable={!locked} onSubmitEditing={() => { if (code.trim() && !locked) void apply(code); }} />
        <Pressable accessibilityRole="button" accessibilityLabel="Apply entered coupon" accessibilityState={{ disabled: locked || !code.trim() }} disabled={locked || !code.trim()} onPress={() => void apply(code)} style={({ pressed }) => [styles.inputAction, (pressed || locked || !code.trim()) && styles.dim]}><Text style={styles.inputActionText}>Apply</Text></Pressable>
      </View>
      <View style={s.between}><Text style={styles.sectionLabel}>AVAILABLE COUPONS</Text><Pressable accessibilityRole="button" accessibilityLabel="Refresh coupons" disabled={locked || loading} onPress={() => setReload(n => n + 1)} style={({ pressed }) => [styles.refresh, (pressed || locked || loading) && styles.dim]}><Icon name="refresh-outline" size={15} color={colors.purple} /><Text style={styles.refreshText}>Refresh</Text></Pressable></View>
      {loading && <View style={s.row}><ActivityIndicator size="small" color={colors.purple} /><Text accessibilityLiveRegion="polite" style={s.tiny}>Loading active coupons...</Text></View>}
      {coupons.map(c => ticket(c))}
      {!loading && !coupons.length && !error && <View style={styles.empty}><Icon name="ticket-outline" size={26} color={colors.muted} /><Text style={s.tiny}>No active coupons for this checkout yet.</Text></View>}
    </>}
    {busy && <Text accessibilityLiveRegion="polite" style={s.tiny}>Checking coupon...</Text>}
    <Text style={styles.hint}>One coupon per checkout</Text>
    {!!error && <><Text accessibilityRole="alert" style={s.error}>{error}</Text><Button secondary label="Try again" disabled={locked || loading} onPress={() => setReload(n => n + 1)} /></>}
  </Card>;
}

const styles = StyleSheet.create({
  headerIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: colors.lavenderLight, alignItems: 'center', justifyContent: 'center' },
  inputRow: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 13, backgroundColor: colors.bg, alignItems: 'center', overflow: 'hidden' },
  input: { flex: 1, minWidth: 0, minHeight: 50, paddingHorizontal: 13, paddingVertical: 12, fontSize: 14, color: colors.ink },
  inputAction: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 16 },
  inputActionText: { color: colors.purple, fontWeight: '800', fontSize: 14 },
  sectionLabel: { fontSize: 10, letterSpacing: 1.1, fontWeight: '800', color: colors.muted, flexShrink: 1 },
  refresh: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 4 },
  refreshText: { color: colors.purple, fontSize: 12, fontWeight: '600' },
  ticket: { flexDirection: 'row', borderWidth: 1, borderColor: colors.line, borderRadius: 16, backgroundColor: '#FFFCF9', overflow: 'hidden' },
  appliedTicket: { borderColor: '#B4D9C5', backgroundColor: '#F5FBF7' },
  discountPanel: { width: 82, paddingVertical: 18, paddingHorizontal: 6, alignItems: 'center', justifyContent: 'center', gap: 5, backgroundColor: colors.lavenderLight },
  appliedPanel: { backgroundColor: '#E8F5ED' },
  percent: { color: colors.purpleDeep, fontSize: 26, fontWeight: '900' },
  off: { color: colors.purple, fontSize: 10, fontWeight: '800', letterSpacing: 2 },
  seam: { width: 1, position: 'relative' },
  perforation: { position: 'absolute', top: 12, bottom: 12, borderLeftWidth: 1, borderColor: '#CEBADB', borderStyle: 'dashed' },
  notch: { position: 'absolute', left: -8, width: 16, height: 16, borderRadius: 8, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line },
  topNotch: { top: -9 }, bottomNotch: { bottom: -9 },
  ticketBody: { flex: 1, minWidth: 0, padding: 13, gap: 5 },
  code: { color: colors.ink, fontWeight: '800', fontSize: 15, letterSpacing: 0.8 },
  cap: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  ticketFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginTop: 3 },
  status: { fontSize: 10, color: colors.muted, flexShrink: 1 },
  ticketAction: { minHeight: 44, minWidth: 65, paddingHorizontal: 12, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.orange },
  actionText: { color: colors.onOrange, fontWeight: '800', fontSize: 12 },
  removeAction: { backgroundColor: '#E8F5ED' }, removeText: { color: '#18724B' }, green: { color: '#18724B' },
  dim: { opacity: 0.45 }, hint: { fontSize: 11, color: colors.muted, textAlign: 'center' },
  empty: { padding: 16, gap: 8, alignItems: 'center', backgroundColor: colors.bg, borderRadius: 12 },
});
