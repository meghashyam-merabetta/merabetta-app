import React, { useState } from 'react';
import { usePageBanner } from '../services/banners';
import { asset } from '../services/assets';
import { Image, Pressable, StyleSheet, View } from 'react-native';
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
  const aspectRatio = configured && banner && Number.isFinite(banner.width_px) && Number.isFinite(banner.height_px) && banner.width_px > 0 && banner.height_px > 0 ? banner.width_px / banner.height_px : 2;
  return <View style={styles.card}>
    <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={onPress ? (action || 'Explore care') : undefined} onPress={onPress} style={({ pressed }) => [styles.imageFrame, { aspectRatio }, pressed && !!onPress && { opacity: 0.8 }]}><Image source={configured ? asset(banner.image_path) : campaign.image} onError={() => setFailedPath(banner?.image_path || '')} accessibilityLabel={banner?.banner_name || campaign.label} resizeMode="contain" style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} /></Pressable>

  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: '#F3E4FA', borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFF', shadowColor: colors.purpleDeep, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.12, shadowRadius: 10, elevation: 3 },
  imageFrame: { width: '100%', aspectRatio: 2, overflow: 'hidden' },
});
