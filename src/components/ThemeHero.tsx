import React from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ResponsiveText as Text } from './ResponsiveText';
import { colors } from '../theme';
import { Icon } from './ui';

type Props = { variant: 'home' | 'labs'; onPress?: () => void };

export function ThemeHero({ variant, onPress }: Props) {
  const lab = variant === 'labs';
  return <Pressable accessibilityRole={onPress ? 'button' : undefined}
    accessibilityLabel={lab ? 'Explore lab tests' : 'Explore products'} onPress={onPress} disabled={!onPress}
    style={({ pressed }) => [styles.card, !lab && { minHeight: 145 }, pressed && { opacity: 0.85 }]}>
    <LinearGradient colors={lab ? ['#FAF0FC', '#F9E7F7', '#E9D5F5'] : ['#FFF8F5', '#F8E9F7', '#EEDAF7']} style={StyleSheet.absoluteFill} />
    <View pointerEvents="none" style={styles.imageCrop}>
      <Image source={lab ? require('../../assets/images/optimized/lab.png') : require('../../assets/images/home/senior-couple-banner.png')}
        resizeMode="cover" style={lab ? styles.labImage : styles.familyImage} />
    </View>
    <LinearGradient pointerEvents="none" colors={['#FBF3FA', '#FBF3FAE5', '#FBF3FA00']} locations={[0, 0.43, 0.8]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={StyleSheet.absoluteFill} />
    <View style={[styles.content, !lab && { paddingVertical: 10, width: '57%', gap: 2 }]}>
      <Text style={styles.eyebrow}>{lab ? 'LAB TESTS & HEALTH PACKAGES' : 'SENIOR CARE SOLUTIONS'}</Text>
      <View style={styles.rule} />
      {lab ? <Text style={styles.title}>Right tests &{ '\n' }health packages{ '\n' }<Text style={styles.orange}>for senior care</Text></Text>
        : <Text style={[styles.title, { fontSize: 17, lineHeight: 18 }]}>Health & Comfort{ '\n' }for a <Text style={styles.orange}>Better{ '\n' }Tomorrow</Text></Text>}
      <Text style={[styles.subtitle, !lab && { fontSize: 10, lineHeight: 12 }]}>{lab ? 'Explore tests and packages for better care.' : 'Trusted products, lab tests and services for life after 55.'}</Text>
      {!!onPress && <View style={[styles.action, !lab && { minHeight: 23, marginTop: 2 }]}><Text style={styles.actionText}>{lab ? 'Book a test' : 'Explore Now'}</Text><Icon name="arrow-forward" size={15} color={colors.onOrange} /></View>}
    </View>
    {!lab && <LinearGradient colors={['#751394', '#48076E']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', bottom: 0, right: 0, width: '42%', padding: 7, borderTopLeftRadius: 35, borderTopWidth: 3, borderColor: '#FFB438' }}><Text style={{ color: '#FFFFFF', fontSize: 9, lineHeight: 12, textAlign: 'center' }}>Care for your family{ '\n' }<Text style={{ fontWeight: '800' }}>Every step of the way</Text></Text></LinearGradient>}
  </Pressable>;
}

const styles = StyleSheet.create({
  card: { minHeight: 194, borderRadius: 22, overflow: 'hidden', borderWidth: 1, borderColor: '#FFFFFF', shadowColor: colors.purpleDeep, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10, elevation: 4 },
  imageCrop: { position: 'absolute', right: 0, top: 0, bottom: 0, width: '58%', overflow: 'hidden' },
  familyImage: { position: 'absolute', right: 0, top: 0, width: '190%', height: '100%' },
  labImage: { position: 'absolute', right: 0, top: 0, width: '100%', height: '100%' },
  content: { paddingHorizontal: 16, paddingVertical: 15, width: '64%', gap: 6, alignItems: 'flex-start' },
  eyebrow: { color: colors.purpleDeep, fontSize: 9, letterSpacing: 1.1, fontWeight: '800' },
  rule: { width: 25, height: 3, backgroundColor: colors.orange, borderRadius: 3 },
  title: { color: colors.purpleDeep, fontSize: 20, lineHeight: 23, fontWeight: '800', letterSpacing: -0.5 },
  orange: { color: '#D45400' },
  subtitle: { color: colors.ink, fontSize: 11, lineHeight: 15 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 9, minHeight: 36, paddingHorizontal: 14, borderRadius: 20, backgroundColor: colors.orange, marginTop: 3 },
  actionText: { color: colors.onOrange, fontSize: 12, fontWeight: '800' },
});
