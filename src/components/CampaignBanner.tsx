import React from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

export const campaigns = {
  family: { image: require('../../assets/images/campaign/family-care.png'), label: 'Care for them. Peace of mind for you. Health tests for your family.' },
  labs: { image: require('../../assets/images/campaign/home-testing.png'), label: 'Health checks. Closer to home. Explore tests and packages.' },
  essentials: { image: require('../../assets/images/campaign/essentials.png'), label: 'Everyday care. Thoughtfully chosen. Essentials for your family.' },
};
export function CampaignBanner({ variant = 'family', onPress, action }: { variant?: keyof typeof campaigns; onPress?: () => void; action?: string }) {
  const campaign = campaigns[variant];
  return <View style={styles.card}>
    <View style={styles.imageFrame}><Image source={campaign.image} accessibilityLabel={campaign.label} resizeMode="contain" style={[StyleSheet.absoluteFill, { width: "100%", height: "100%" }]} /></View>
    {!!onPress && <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.action, pressed && { opacity: 0.7 }]}>
      <Text style={styles.actionText}>{action || 'Explore care'}</Text><Text accessible={false} style={styles.arrow}>→</Text>
    </Pressable>}
  </View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.lavenderLight, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
  imageFrame: { width: '100%', aspectRatio: 2, overflow: 'hidden' },
  action: { minHeight: 50, paddingHorizontal: 18, paddingVertical: 12, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12, backgroundColor: '#FFF3E9' },
  actionText: { color: colors.accent, fontSize: 15, lineHeight: 22, fontWeight: '700', flexShrink: 1 },
  arrow: { fontSize: 22, color: colors.accent },
});
