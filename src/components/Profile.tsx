import { ResponsiveText as Text } from './ResponsiveText';
import React from 'react';
import { EmailVerification } from './EmailVerification';
import { PhoneVerification } from './PhoneVerification';
import { useStore } from '../services/store';
import { Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Button, Icon, type IconName } from './ui';
import { brandGradient, colors, s } from '../theme';

type Destination = 'My Orders' | 'Wishlist' | 'Offers & Coupons' | 'Family & Addresses' | 'Senior Subscription' | 'FAQs' | 'Customer Support' | 'Return & Refund Policy' | 'Privacy Policy' | 'Terms & Conditions';
type Props = {
  name?: string; phone?: string; email?: string;
  onNavigate: (page: Destination) => void;
  onDelete: () => void; onLogout: () => void; busy: boolean;
};

const shortcuts: { page: Destination; label: string; icon: IconName }[] = [
  { page: 'My Orders', label: 'My orders', icon: 'bag-handle-outline' },
  { page: 'Wishlist', label: 'Wishlist', icon: 'heart-outline' },
  { page: 'Offers & Coupons', label: 'Offers', icon: 'ticket-outline' },
];
const groups: { title: string; items: { page: Destination; description: string; icon: IconName }[] }[] = [
  { title: 'Your care', items: [
    { page: 'Family & Addresses', description: 'Manage loved ones and saved addresses', icon: 'people-outline' },
    { page: 'Senior Subscription', description: 'Manage Senior Living Plus plan & unlocked homes', icon: 'ribbon-outline' },
  ] },
  { title: 'Help & support', items: [
    { page: 'Customer Support', description: 'Get help with your bookings and orders', icon: 'headset-outline' },
    { page: 'FAQs', description: 'Find answers to common questions', icon: 'help-circle-outline' },
  ] },
  { title: 'Policies', items: [
    { page: 'Return & Refund Policy', description: 'Understand returns and refunds', icon: 'receipt-outline' },
    { page: 'Privacy Policy', description: 'How your information is handled', icon: 'shield-checkmark-outline' },
    { page: 'Terms & Conditions', description: 'Terms for using our services', icon: 'document-text-outline' },
  ] },
];

export function Profile({ name, phone, email, onNavigate, onDelete, onLogout, busy }: Props) {
  const { account } = useStore();
  const profileEmail = email || account?.user.email || '';
  const emailVerified = !!profileEmail && !!account?.identities.some(i => i.method === 'email' && i.contact.toLowerCase() === profileEmail.toLowerCase());
  return <View style={styles.page}>
    <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
      <Text style={styles.eyebrow}>MY WELLNESS SPACE</Text>
      <View style={s.row}>
        <View style={styles.avatar}><Text style={styles.initial}>{(name || email || 'M').charAt(0).toUpperCase()}</Text></View>
        <View style={styles.identity}>
          <Text accessibilityRole="header" style={styles.name}>{name || 'My account'}</Text>
          {!!phone && <Text style={styles.contact}>+91 {phone}</Text>}
          {emailVerified && <View style={styles.emailRow} accessible accessibilityLabel={`${profileEmail}, verified email`}>
            <Text style={[styles.contact, styles.emailText]}>{profileEmail}</Text>
            <Icon name="checkmark-circle" size={17} color="#A7F3D0" />
          </View>}
        </View>
      </View>
      <View style={styles.heroFooter}><Icon name="heart-outline" size={17} color="#FFD6BC" /><Text style={styles.tagline}>A little care, every day.</Text></View>
    </LinearGradient>

    {!emailVerified && <EmailVerification />}
    {!!phone && !account?.identities.some(i => i.method === 'phone') && <View style={styles.card}><PhoneVerification phone={phone} /></View>}
    <View style={styles.shortcuts}>{shortcuts.map(item => <Pressable key={item.page} accessibilityRole="button" accessibilityLabel={item.page} onPress={() => onNavigate(item.page)} style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}>
      <View style={styles.shortcutIcon}><Icon name={item.icon} size={24} color={colors.purple} /></View>
      <Text style={styles.shortcutLabel}>{item.label}</Text>
    </Pressable>)}</View>

    {groups.map(group => <View key={group.title} style={styles.group}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{group.title}</Text>
      <View style={styles.card}>{group.items.map((item, index) => <Pressable key={item.page} accessibilityRole="button" onPress={() => onNavigate(item.page)} style={({ pressed }) => [styles.menuRow, index > 0 && styles.divider, pressed && styles.pressed]}>
        <View style={styles.menuIcon}><Icon name={item.icon} size={21} color={colors.purple} /></View>
        <View style={styles.menuCopy}><Text style={styles.menuTitle}>{item.page}</Text><Text style={styles.description}>{item.description}</Text></View>
        <Icon name="chevron-forward" size={17} color={colors.purple} />
      </Pressable>)}</View>
    </View>)}

    <View style={styles.group}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>Account</Text>
      <Button secondary loading={busy} disabled={busy} label={busy ? 'Signing out...' : 'Sign out of all devices'} onPress={onLogout} />
      <Text style={styles.description}>Signs out your account on every phone and browser.</Text>
      <Pressable accessibilityRole="button" onPress={onDelete} style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}>
        <Icon name="trash-outline" size={17} color="#A33A43" /><Text style={styles.deleteText}>Delete my account</Text>
      </Pressable>
    </View>
    <Text style={styles.version}>MERABETTA · VERSION 1.0.0{'\n'}Made with care, for your care.</Text>
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 18 },
  hero: { borderRadius: 22, padding: 16, gap: 14, overflow: 'hidden' },
  eyebrow: { fontSize: 10, letterSpacing: 1.8, color: '#EADBF3', fontWeight: '800' },
  avatar: { width: 48, height: 48, borderRadius: 17, backgroundColor: colors.peach, borderWidth: 2, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  initial: { color: colors.purple, fontSize: 28, fontWeight: '800' },
  identity: { flex: 1, gap: 5 },
  name: { color: '#FFFFFF', fontSize: 20, lineHeight: 25, fontWeight: '700' },
  contact: { color: '#F1E5F7', fontSize: 13, lineHeight: 20 },
  emailRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  emailText: { flexShrink: 1 },
  heroFooter: { flexDirection: 'row', gap: 8, alignItems: 'center', borderTopWidth: 1, borderTopColor: '#FFFFFF30', paddingTop: 14 },
  tagline: { color: '#FFF1E8', fontSize: 13, flexShrink: 1 },
  shortcuts: { flexDirection: 'row', gap: 10 },
  shortcut: { flex: 1, alignItems: 'center', gap: 10, paddingVertical: 16, paddingHorizontal: 6, borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFCFE' },
  shortcutIcon: { width: 44, height: 44, borderRadius: 15, backgroundColor: '#F0E5F7', alignItems: 'center', justifyContent: 'center' },
  shortcutLabel: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: colors.ink, textAlign: 'center' },
  group: { gap: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: colors.ink, marginLeft: 3 },
  card: { borderWidth: 1, borderColor: colors.line, borderRadius: 20, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, minHeight: 68 },
  divider: { borderTopWidth: 1, borderTopColor: colors.line },
  menuIcon: { width: 38, height: 38, borderRadius: 13, backgroundColor: colors.lavenderLight, alignItems: 'center', justifyContent: 'center' },
  menuCopy: { flex: 1, gap: 4 },
  menuTitle: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: colors.ink },
  description: { fontSize: 12, lineHeight: 18, color: colors.muted },
  deleteButton: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  deleteText: { color: '#A33A43', fontSize: 13, fontWeight: '600' },
  version: { color: colors.muted, fontSize: 10, lineHeight: 19, textAlign: 'center', letterSpacing: 0.5 },
  pressed: { opacity: 0.65 },
});
