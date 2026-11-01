import { ResponsiveText as Text } from './ResponsiveText';
import React from 'react';
import { CampaignBanner } from './CampaignBanner';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Lab } from '../data/types';
import { asset } from '../services/assets';

export function LabProviderBanner({ lab }: { lab: Lab }) {
  if (lab.id === 'redcliffe') return <CampaignBanner variant="labs" bannerKey="lab-details" />;
  return <View style={styles.bannerShell}><LinearGradient colors={['#4E276B', '#76409A', '#F37C3B']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.banner}>
    <View style={styles.copy}>
      <Text accessibilityRole="header" style={styles.name}>{lab.id === 'redcliffe' ? 'Merabetta' : lab.name}</Text>
      <Text style={styles.caption}>{lab.homeCollection ? 'Trusted home sample collection' : 'Trusted tests and health packages'}</Text>
      <View style={styles.partner}><Text style={styles.partnerText}>MERABETTA CARE</Text></View>
    </View>
    <View style={styles.logoFrame}>
      <Image source={lab.id === 'redcliffe' ? require('../../assets/images/merabetta-logo.png') : asset(lab.image)} resizeMode="contain" style={styles.logo} accessibilityLabel={`${lab.id === 'redcliffe' ? 'Merabetta' : lab.name} logo`} />
    </View>
  </LinearGradient></View>;
}

const styles = StyleSheet.create({
  bannerShell: { borderRadius: 20, backgroundColor: '#4E276B', shadowColor: '#382343', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.18, shadowRadius: 12, elevation: 6, marginBottom: 4 },
  banner: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, overflow: 'hidden', minHeight: 136, paddingRight: 14 },
  copy: { flex: 1, padding: 14, gap: 6, justifyContent: 'center' },
  logoFrame: { width: '31%', padding: 10, minHeight: 88, borderRadius: 16, borderWidth: 1, borderColor: '#F0E5F5', backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center', shadowColor: '#281536', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.16, shadowRadius: 6, elevation: 4 },
  logo: { width: '100%', height: 60 },
  name: { fontSize: 17, lineHeight: 22, fontWeight: '800', color: '#FFFFFF' },
  caption: { fontSize: 13, lineHeight: 19, color: '#F9EFFF' },
  partner: { alignSelf: 'flex-start', backgroundColor: '#FFFFFF2B', borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 },
  partnerText: { color: '#FFFFFF', fontSize: 9, letterSpacing: 0.7, fontWeight: '800' },
});
