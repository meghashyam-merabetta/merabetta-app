import React from 'react';
import { Image, Pressable, Text as NativeText, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { ResponsiveText as Text } from './ResponsiveText';
import { inputTypography } from '../theme';

const brandIcon = require('../../assets/images/optimized/merabetta-logo.png');
if (typeof Image.resolveAssetSource === 'function') {
  const uri = Image.resolveAssetSource(brandIcon)?.uri;
  if (uri) void Image.prefetch(uri).catch(() => {});
}
function HeaderActions({ onNotifications, onWishlist }: { onNotifications: () => void; onWishlist: () => void }) {
  return <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginLeft: 'auto' }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Notifications" onPress={onNotifications} hitSlop={6} style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 11, backgroundColor: '#FFFAFF', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}><Ionicons name="notifications-outline" size={22} color="#641080" /><View pointerEvents="none" style={{ position: 'absolute', width: 6, height: 6, borderRadius: 3, right: 5, top: 4, backgroundColor: '#FF8C13' }} /></Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Wishlist" onPress={onWishlist} hitSlop={6} style={({ pressed }) => ({ width: 32, height: 32, borderRadius: 11, backgroundColor: '#FFFAFF', alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.75 : 1 })}><Ionicons name="heart-outline" size={22} color="#641080" /></Pressable>
  </View>;
}
export function HomeHeader({ onNotifications, onWishlist }: { onNotifications: () => void; onWishlist: () => void }) {
  return <View style={{ height: 56, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, backgroundColor: 'transparent' }}>
    <View accessibilityLabel="Merabetta. Care Beyond Age, Support Beyond Limit" style={{ flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1, minWidth: 0 }}>
      <View style={{ width: 30, height: 29, overflow: 'hidden' }}><Image source={brandIcon} fadeDuration={0} resizeMode="contain" style={{ width: 64, height: 47, position: 'absolute', left: -17, top: 0 }} /></View>
      <View style={{ flexShrink: 1 }}><NativeText allowFontScaling={false} numberOfLines={1} style={{ fontFamily: inputTypography.fontFamily, fontSize: 20, lineHeight: 24, fontWeight: '800', color: '#67128C' }}>mera<NativeText allowFontScaling={false} style={{ color: '#F57808' }}>betta</NativeText><NativeText allowFontScaling={false} style={{ fontSize: 12 }}>.com</NativeText></NativeText><NativeText allowFontScaling={false} numberOfLines={1} style={{ fontFamily: inputTypography.fontFamily, fontSize: 7.5, lineHeight: 10, color: '#250B4A', fontWeight: '600' }}>Care Beyond Age, Support Beyond Limit</NativeText></View>
    </View>
    <HeaderActions onNotifications={onNotifications} onWishlist={onWishlist} />
  </View>;
}
export function PageHeader({ title, onBack, onNotifications, onWishlist }: { title: string; onBack: () => void; onNotifications: () => void; onWishlist: () => void }) {
  return <View style={{ minHeight: 52, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'transparent' }}>
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={onBack} hitSlop={6} style={({ pressed }) => ({ width: 30, minHeight: 40, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}><Ionicons name="arrow-back" size={22} color="#250B4A" /></Pressable>
    <Text accessibilityRole="header" numberOfLines={2} style={{ flex: 1, minWidth: 0, maxWidth: '55%', fontSize: 16, lineHeight: 20, fontWeight: '700', color: '#250B4A' }}>{title}</Text>
    <HeaderActions onNotifications={onNotifications} onWishlist={onWishlist} />
  </View>;
}
