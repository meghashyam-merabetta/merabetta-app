import React, { useState } from 'react';
import { usePageBanner } from '../services/banners';
import { asset } from '../services/assets';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export const campaigns = {
  family: { image: require('../../assets/images/campaign/family-care.png'), label: 'Care for them. Peace of mind for you. Health tests for your family.' },
  labs: { image: require('../../assets/images/campaign/home-testing.png'), label: 'Health checks. Closer to home. Explore tests and packages.' },
  essentials: { image: require('../../assets/images/campaign/essentials.png'), label: 'Everyday care. Thoughtfully chosen. Essentials for your family.' },
};
export function CampaignBanner({ variant = 'family', onPress, action, bannerKey }: { variant?: keyof typeof campaigns; onPress?: () => void; action?: string; bannerKey?: string }) {
  const campaign = campaigns[variant];
  const banner = usePageBanner(bannerKey || `home-${variant}`);
  const [failedPath, setFailedPath] = useState('');
  if (banner && !banner.is_active) return null;
  const configured = !!banner?.image_path && banner.image_path !== failedPath;
  return <View style={styles.card}>
    <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? (action || 'Explore care') : undefined} onPress={onPress} style={({ pressed }) => [styles.imageFrame, banner && { aspectRatio: banner.width_px / banner.height_px }, pressed && !!onPress && { opacity: 0.8 }]}><Image source={configured ? asset(banner.image_path) : campaign.image} onError={() => setFailedPath(banner?.image_path || '')} accessibilityLabel={banner?.banner_name || campaign.label} resizeMode="contain" style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} /></Pressable>
    {!!onPress && <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <Text style={styles.actionText}>{action || 'Explore care'}</Text><Text accessible={false} style={styles.arrow}>→</Text>
    </Pressable>}
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  imageFrame: { width: '100%', aspectRatio: 2, overflow: 'hidden' },
  action: { minHeight: 50, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, backgroundColor: '#FFF3E9' },
  actionText: { color: colors.accent, fontSize: 15, lineHeight: 22, fontWeight: '700', flexShrink: 1 },
  arrow: { fontSize: 22, color: colors.accent },
});
