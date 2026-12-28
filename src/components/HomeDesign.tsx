import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Category, Product } from '../data/types';
import { Icon, type IconName } from './ui';
import { LinearGradient } from 'expo-linear-gradient';
import { openSupportContact, SUPPORT_PHONE_LABEL } from '../services/support-contact';
import { categoryLabel } from '../services/category-name';
import { ReferenceCategoryArt, ReferenceExploreArt } from './ReferenceBanner';

const ink = '#260B50';
const purple = '#8522AC';
function categoryImage(name: string) {
  if (/lab|test|patholog/i.test(name)) return require('../../assets/images/optimized/lab.png');
  if (/mobility|wheelchair|walking/i.test(name)) return require('../../assets/images/optimized/mobility.png');
  if (/monitor|device|diagnostic/i.test(name)) return require('../../assets/images/optimized/device.png');
  if (/diaper|incontinence/i.test(name)) return require('../../assets/images/optimized/diapers.png');
  if (/skin|beauty|personal/i.test(name)) return require('../../assets/images/optimized/skincare.png');
  if (/vitamin|nutrition|supplement/i.test(name)) return require('../../assets/images/optimized/vitamins.png');
  if (/bed|furniture|safety/i.test(name)) return require('../../assets/images/optimized/furniture.png');
  return require('../../assets/images/optimized/medicine.png');
}
function CategoryImage({ category, home }: { category: Category; home: boolean }) {
  const uri = category.image?.trim();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  return <Image source={uri && !failed ? { uri } : categoryImage(category.name)}
    onError={() => setFailed(true)} resizeMode="contain"
    style={[styles.categoryPhoto, home && styles.homeCategoryPhoto]} />;
}

export function ProductCategoryTiles({ categories, onSelect, home = false, imageHeight, columns = 3, onViewAll, onLabs }: { categories: Category[]; onSelect: (category: Category) => void; home?: boolean; imageHeight?: number; columns?: 3 | 4; onViewAll?: () => void; onLabs?: () => void }) {
  return <View style={styles.grid}>{categories.map((category, index) => {
    return <Pressable key={category.id} accessibilityRole="button" accessibilityLabel={category.name}
      onPress={() => onSelect(category)} style={({ pressed }) => [styles.category, columns === 4 && { width: '23.5%', padding: 4 }, { backgroundColor: index % 2 ? '#FFF3E9' : '#F2ECFB' }, home && styles.homeCategory, pressed && styles.pressed]}>
      <View style={[styles.categoryArt, home && styles.homeCategoryArt, imageHeight !== undefined && { height: imageHeight, aspectRatio: undefined }]}>
        <CategoryImage category={category} home={home} />
      </View>
      <View style={[styles.categoryLabel, home && styles.homeCategoryLabel]}>
        {home ? <Text numberOfLines={2} style={styles.homeCategoryText}>{categoryLabel(category.name)}</Text> : <Text style={styles.categoryText}>{categoryLabel(category.name)}</Text>}
        {!home && <Icon name="chevron-forward" size={16} color="#D47A32" />}
      </View>
    </Pressable>;
  })}
  {onLabs && <Pressable accessibilityRole="button" accessibilityLabel="Lab tests and packages" onPress={onLabs} style={[styles.category, styles.homeCategory, { width: '23.5%', padding: 2, backgroundColor: '#EEE1FA' }]}><View style={{ height: imageHeight || 36 }}><ReferenceCategoryArt index={6} /></View><View style={styles.homeCategoryLabel}><Text numberOfLines={2} style={styles.homeCategoryText}>Lab Tests &{ '\n' }Packages</Text></View></Pressable>}
  {onViewAll && <Pressable accessibilityRole="button" accessibilityLabel="View all categories"
    onPress={onViewAll} style={({ pressed }) => [styles.category, columns === 4 && { width: '23.5%', padding: 4 }, { backgroundColor: categories.length % 2 ? '#FFF3E9' : '#F2ECFB' }, home && styles.homeCategory, pressed && styles.pressed]}>
    <View style={[styles.categoryArt, home && styles.homeCategoryArt, imageHeight !== undefined && { height: imageHeight, aspectRatio: undefined }, styles.viewAllArt]}>
      <View style={styles.viewAllIconCircle}>
        <Icon name="grid-outline" size={20} color={purple} />
      </View>
    </View>
    <View style={[styles.categoryLabel, home && styles.homeCategoryLabel, home && { alignItems: 'center' }]}>
      {home ? <Text numberOfLines={1} style={[styles.homeCategoryText, { color: purple, fontWeight: '700' }]}>View all</Text> : <Text style={[styles.categoryText, { color: purple, fontWeight: '700' }]}>View all</Text>}
      {!home && <Icon name="chevron-forward" size={16} color={purple} />}
    </View>
  </Pressable>}
  </View>;
}

export function HomeBrand({ compact = false }: { compact?: boolean }) {
  if (compact) return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, flexShrink: 1 }}>
    <View style={{ width: 30, height: 32, overflow: 'hidden' }}><Image source={require('../../assets/images/optimized/merabetta-logo.png')} resizeMode="contain" style={{ width: 64, height: 47, position: 'absolute', left: -17, top: 0 }} /></View>
    <View><Text accessibilityRole="header" style={{ fontSize: 20, lineHeight: 24, fontWeight: '800', color: '#67128C' }}>mera<Text style={{ color: '#F67A08' }}>betta</Text><Text style={{ fontSize: 13 }}>.com</Text></Text><Text style={{ fontSize: 7, lineHeight: 9, color: ink, fontWeight: '600' }}>Care Beyond Age, Support Beyond Limits</Text></View>
  </View>;
  return <View style={{ gap: 2, flexShrink: 1, minWidth: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: compact ? 35 : 44, height: compact ? 32 : 40, overflow: 'hidden' }}><Image source={require('../../assets/images/optimized/merabetta-logo.png')} resizeMode="contain" style={{ width: compact ? 70 : 88, height: compact ? 51 : 64, position: 'absolute', left: compact ? -17.5 : -22, top: 0 }} /></View>
      <Text accessibilityRole="header" style={{ fontSize: compact ? 22 : 26, fontWeight: '800', color: purple }}>mera<Text style={{ color: '#ED7E28' }}>betta</Text><Text style={{ fontSize: compact ? 14 : 17 }}>.com</Text></Text>
    </View>
    <Text style={{ fontSize: compact ? 9 : 10, color: '#655974' }}>Care Beyond Age, Support Beyond Limits</Text>
  </View>;
}

export function CategoryDirectory({ categories, onSelect }: { categories: Category[]; onSelect: (category: Category) => void }) {
  return <View style={{ gap: 12 }}>{categories.map((category, index) => <Pressable key={category.id} accessibilityRole="button" accessibilityLabel={category.name} onPress={() => onSelect(category)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 14, minHeight: 108, borderRadius: 22, borderWidth: 1, borderColor: '#FFFFFF', backgroundColor: index % 2 ? '#F9EDE4' : '#EFE2F8', opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.985 : 1 }] })}>
    <View style={{ width: 82, height: 82, borderRadius: 18, backgroundColor: '#FFFFFFA0', overflow: 'hidden' }}><CategoryImage category={category} home={false} /></View>
    <View style={{ flex: 1, gap: 6 }}><Text style={{ fontSize: 16, fontWeight: '800', color: ink }}>{categoryLabel(category.name)}</Text><Text style={{ fontSize: 12, color: '#756381' }}>Explore the collection</Text></View><View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}><Icon name="arrow-forward" size={18} color={purple} /></View>
  </Pressable>)}</View>;
}

function referenceCategoryIndex(name: string): number | undefined {
  if (/lab|test|patholog/i.test(name)) return 6;
  if (/medicin|generic/i.test(name)) return 0;
  if (/wellness|nutrition|vitamin|daily/i.test(name)) return 1;
  if (/device|monitor|diagnostic/i.test(name)) return 2;
  if (/personal|skin|healthcare/i.test(name)) return 3;
  if (/mobility|walking|wheelchair/i.test(name)) return 4;
  if (/furniture|safety|bed/i.test(name)) return 5;
  return undefined;
}
export function ShopCategoryGrid({ categories, onSelect }: { categories: Category[]; products?: Product[]; onSelect: (category: Category) => void }) {
  const { width } = useWindowDimensions();
  const narrow = width < 360;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: '3%', rowGap: 12 }}>{categories.map((category, index) => (
    <Pressable key={category.id} accessibilityRole="button" accessibilityLabel={category.name} onPress={() => onSelect(category)} style={({ pressed }) => ({ width: narrow ? '48.5%' : '31.33%', borderRadius: 18, borderWidth: 1, borderColor: '#FFFFFF', backgroundColor: index % 2 ? '#FFF0E6' : '#EEE2FA', padding: 6, gap: 4, shadowColor: '#6E238B', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.1, shadowRadius: 6, elevation: 2, opacity: pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] })}>
      <View style={{ width: '100%', height: narrow ? 74 : 66, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: 12 }}><CategoryImage category={category} home={false} /></View>
      <Text numberOfLines={2} style={{ minHeight: 32, fontSize: 12, lineHeight: 16, textAlign: 'center', fontWeight: '700', color: ink }}>{categoryLabel(category.name)}</Text>
    </Pressable>
  ))}</View>;
}
export function HomeDelivery({ city, postalCode, addressLabel, onPress, compact = false }: { city?: string; postalCode?: string; addressLabel?: string; onPress: () => void; compact?: boolean }) {
  if (compact) return <Pressable accessibilityRole="button" accessibilityLabel="Choose delivery address" onPress={onPress} style={styles.compactDelivery}>
    <Icon name="location" size={15} color="#FFFFFF" />
    <Text numberOfLines={1} style={styles.compactDeliveryText}>{city ? [city, postalCode].filter(Boolean).join(', ') : 'Choose location'}</Text>
    <Icon name="chevron-down" size={14} color="#FFFFFF" />
  </Pressable>;
  return <Pressable accessibilityRole="button" accessibilityLabel="Choose delivery address" onPress={onPress} style={[styles.delivery, { paddingVertical: 6, gap: 5, backgroundColor: 'transparent' }]}>
    <Icon name="location" size={20} color="#FFFFFF" />
    <View style={{ flex: 1 }}><Text style={[styles.deliveryTitle, { fontSize: 12, lineHeight: 16, color: '#FFFFFF' }]}>{city ? `Deliver to ${city}` : 'Deliver to'}</Text><Text numberOfLines={1} style={[styles.small, { fontSize: 10, lineHeight: 14, color: '#F8EFFF' }]}>{addressLabel || 'Select delivery address'}</Text></View>
    <Icon name="chevron-down" size={17} color="#FFFFFF" />
    <View style={[styles.pin, { borderColor: 'rgba(255,255,255,0.55)' }]}><Icon name="create-outline" size={19} color="#FFFFFF" /><Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{postalCode || 'Enter PIN'}</Text></View>
  </Pressable>;
}

export function HomeTrustStrip() {
  const items: { icon: IconName; label: string }[] = [
    { icon: 'home-outline', label: 'Home\ncollection' },
    { icon: 'shield-checkmark-outline', label: 'Reliable\n& safe' },
    { icon: 'flask-outline', label: 'Accurate\nreports' },
    { icon: 'headset-outline', label: 'Senior\nsupport' },
  ];
  return <View style={styles.trustStrip}>{items.map((item, index) => <View key={item.label} style={[styles.trustItem, index > 0 && styles.trustDivider]}>
    <Icon name={item.icon} size={23} color={purple} /><Text style={styles.trustLabel}>{item.label}</Text>
  </View>)}</View>;
}

export function HomeExplore({ onComingSoon, onSeniorLiving, onSubscribe, hasSeniorSubscription = false, onBlog, onCommunity }: { onComingSoon: (title: string) => void; onSeniorLiving?: () => void; onSubscribe?: () => void; hasSeniorSubscription?: boolean; onBlog?: () => void; onCommunity?: () => void }) {
  return <View style={{ gap: 12 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text accessibilityRole="header" style={styles.heading}>Explore Life After 55</Text><Pressable accessibilityRole="button" accessibilityLabel="Explore life after 55" onPress={() => (onSeniorLiving ? onSeniorLiving() : onComingSoon('Explore Life After 55'))}><Text style={{ fontSize: 12, fontWeight: '700', color: '#D85D00' }}>View All →</Text></Pressable></View>
    <View style={[styles.exploreCard, { width: '100%', flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8 }]}>
      <Pressable
        accessible={false}
        onPress={() => (onSeniorLiving ? onSeniorLiving() : onComingSoon('Senior Living'))}
        style={{ width: 108, height: 76, borderRadius: 12, overflow: 'hidden', backgroundColor: '#F1E9FA' }}
      >
        <ReferenceExploreArt index={0} />
      </Pressable>
      <View style={{ flex: 1, gap: 4 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => (onSeniorLiving ? onSeniorLiving() : onComingSoon('Senior Living'))}
          style={({ pressed }) => [{ gap: 2 }, pressed && styles.pressed]}
        >
          <Text style={[styles.categoryText, { flex: 0, fontSize: 18, lineHeight: 22, fontWeight: '800', color: '#180633' }]}>Senior Living</Text>
          <Text numberOfLines={1} style={[styles.exploreDescription, { minHeight: 0, fontSize: 12, lineHeight: 16, color: '#463A57', fontWeight: '500' }]}>Old age homes &amp; assisted living</Text>
        </Pressable>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Find senior living homes"
            hitSlop={{ top: 4, bottom: 10, left: 4, right: 4 }}
            onPress={() => (onSeniorLiving ? onSeniorLiving() : onComingSoon('Senior Living'))}
            style={({ pressed }) => [styles.seniorLink, pressed && styles.pressed]}
          >
            <Icon name="search" size={14} color={purple} />
            <Text numberOfLines={1} style={[styles.seniorLinkText, { color: purple }]}>Find Homes</Text>
          </Pressable>
          <View style={{ width: 1, height: 14, backgroundColor: '#D9C3E4' }} />
          {hasSeniorSubscription ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Book a senior living visit"
              hitSlop={{ top: 4, bottom: 10, left: 4, right: 4 }}
              onPress={() => (onSeniorLiving ? onSeniorLiving() : onComingSoon('Senior Living'))}
              style={({ pressed }) => [styles.seniorLink, pressed && styles.pressed]}
            >
              <Icon name="calendar-outline" size={14} color="#D85D00" />
              <Text numberOfLines={1} style={[styles.seniorLinkText, { color: '#D85D00' }]}>Book a Visit</Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Subscribe to Senior Living Plus"
              hitSlop={{ top: 4, bottom: 10, left: 4, right: 4 }}
              onPress={() => (onSubscribe ? onSubscribe() : onComingSoon('Senior Living Plus'))}
              style={({ pressed }) => [styles.seniorLink, pressed && styles.pressed]}
            >
              <Icon name="ribbon-outline" size={14} color="#D85D00" />
              <Text numberOfLines={1} style={[styles.seniorLinkText, { color: '#D85D00' }]}>Subscribe Now</Text>
            </Pressable>
          )}
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open Senior Living"
        hitSlop={{ top: 12, bottom: 12, left: 8, right: 8 }}
        onPress={() => (onSeniorLiving ? onSeniorLiving() : onComingSoon('Senior Living'))}
        style={({ pressed }) => [{ paddingLeft: 2, paddingRight: 2, justifyContent: 'center' }, pressed && styles.pressed]}
      >
        <Icon name="chevron-forward" size={20} color={purple} />
      </Pressable>
    </View>
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Pressable
        accessibilityRole="button"
        onPress={() => (onCommunity ? onCommunity() : onComingSoon('Services & Community'))}
        style={[styles.shortcut, { backgroundColor: '#ECD6FA', paddingVertical: 8 }]}
      >
        <Icon name="people" size={22} color={purple} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.deliveryTitle, { fontSize: 12, lineHeight: 15 }]}>Services &amp; Community</Text>
          <Text style={{ fontSize: 9, lineHeight: 11, color: '#6D4B82' }}>Learn • Heal • Connect</Text>
        </View>
        <Icon name="chevron-forward" size={16} color={purple} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => (onBlog ? onBlog() : onComingSoon('Blogs'))}
        style={[styles.shortcut, { backgroundColor: '#FFECE4', paddingVertical: 8 }]}
      >
        <Icon name="book-outline" size={22} color={purple} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.deliveryTitle, { fontSize: 12, lineHeight: 15 }]}>Blogs</Text>
          <Text style={{ fontSize: 9, lineHeight: 11, color: '#A34D1F' }}>Guides &amp; articles</Text>
        </View>
        <Icon name="chevron-forward" size={16} color={purple} />
      </Pressable>
    </View>
  </View>;
}

type HelpProps = { onError: (message: string) => void; onDelivery: () => void; onReturns: () => void; onPrivacy: () => void; showPolicies?: boolean; showContact?: boolean };
export function HomeHelp({ onError, onDelivery, onReturns, onPrivacy, showPolicies = true, showContact = true }: HelpProps) {
  const contact = (channel: 'phone' | 'whatsapp') => {
    void openSupportContact(channel).catch(() => onError(`Could not open ${channel === 'phone' ? 'the dialler' : 'WhatsApp'}. Contact us on ${SUPPORT_PHONE_LABEL}.`));
  };
  return <View style={{ gap: 12 }}>
    {showContact && <LinearGradient colors={['#46106C', '#A831B7']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.help}>
      <View style={{ flex: 1, minWidth: 130, flexDirection: 'row', alignItems: 'center', gap: 6 }}><View style={styles.headset}><Icon name="headset" color="#FFFFFF" size={26} /></View><View style={{ flex: 1 }}><Text style={[styles.deliveryTitle, { color: '#FFFFFF', fontSize: 11, lineHeight: 15 }]}>Need help choosing?</Text><Text style={[styles.small, { color: '#F5E7FC', fontSize: 10, lineHeight: 14 }]}>Talk to our care team</Text></View></View>
      <View style={{ flex: 1, minWidth: 150, flexDirection: 'row', gap: 6 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Call support ${SUPPORT_PHONE_LABEL}`} onPress={() => contact('phone')} style={[styles.contact, !showPolicies && { minHeight: 30, gap: 4 }, { borderColor: '#D98645' }]}><Icon name="call" color="#D77628" size={19} /><Text style={{ color: '#B75F1C', fontWeight: '700', fontSize: 11 }}>Call us</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Chat with support on WhatsApp" onPress={() => contact('whatsapp')} style={[styles.contact, !showPolicies && { minHeight: 30, gap: 4 }, { borderColor: '#62B78C' }]}><Icon name="logo-whatsapp" color="#189C5B" size={21} /><Text style={{ color: '#13804B', fontWeight: '700', fontSize: 11 }}>WhatsApp</Text></Pressable>
      </View>
    </LinearGradient>}
    {showPolicies && <View style={styles.policyRow}>{([
      { title: 'Delivery information', icon: 'car-outline', onPress: onDelivery },
      { title: 'Returns & refunds', icon: 'cube-outline', onPress: onReturns },
      { title: 'Privacy & support', icon: 'shield-checkmark-outline', onPress: onPrivacy },
    ] satisfies { title: string; icon: IconName; onPress: () => void }[]).map(item => <Pressable key={item.title} accessibilityRole="button" onPress={item.onPress} style={styles.policy}><Icon name={item.icon} size={20} color="#665873" /><Text style={styles.policyText}>{item.title}</Text><Icon name="chevron-forward" size={12} color="#665873" /></Pressable>)}</View>}
  </View>;
}

export const homeHeading = { fontSize: 18, lineHeight: 24, fontWeight: '800' as const, color: ink };
const styles = StyleSheet.create({
  pressed: { opacity: 0.7 }, heading: homeHeading,
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', columnGap: '2%', rowGap: 10 },
  category: { width: '32%', borderRadius: 12, overflow: 'hidden' },
  categoryArt: { width: '100%', aspectRatio: 1.3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  categoryPhoto: { width: '100%', height: '100%' },
  categoryLabel: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 8, minHeight: 44 },
  categoryText: { color: ink, fontWeight: '700', fontSize: 12, lineHeight: 16, flex: 1 },
  homeCategory: { borderRadius: 15, borderWidth: 1, borderColor: '#FFFFFF', padding: 2, shadowColor: '#6E238B', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.14, shadowRadius: 6, elevation: 3 },
  homeCategoryArt: { aspectRatio: 1, borderRadius: 11 },
  homeCategoryPhoto: { width: '100%', height: '100%', borderRadius: 11 },
  homeCategoryLabel: { paddingHorizontal: 2, paddingTop: 1, paddingBottom: 1, minHeight: 26, justifyContent: 'center', alignItems: 'center' },
  homeNameContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  homeCategoryText: { fontSize: 10, lineHeight: 12, fontWeight: '800', color: '#260B50', textAlign: 'center', flexShrink: 1 },
  viewAllArt: { backgroundColor: '#F3ECFB', alignItems: 'center', justifyContent: 'center' },
  viewAllIconCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E8DCF5', alignItems: 'center', justifyContent: 'center' },
  delivery: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 7, backgroundColor: '#F5EFFB', borderRadius: 12 },
  compactDelivery: { flexDirection: 'row', alignItems: 'center', gap: 4, flexShrink: 1, maxWidth: '45%', minHeight: 32, paddingHorizontal: 10, borderWidth: 1, borderColor: '#A461BA', borderRadius: 16, backgroundColor: '#702196' },
  compactDeliveryText: { color: '#FFFFFF', fontSize: 11, fontWeight: '700', flexShrink: 1 },
  trustStrip: { flexDirection: 'row', alignItems: 'center', borderRadius: 17, backgroundColor: '#F0DFF8', borderWidth: 1, borderColor: '#FFFFFF', paddingVertical: 5, shadowColor: '#8134A4', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  trustItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 3 },
  trustDivider: { borderLeftWidth: 1, borderLeftColor: '#D4B8E5' },
  trustLabel: { color: ink, fontSize: 9, lineHeight: 12, fontWeight: '600', flexShrink: 1 },
  deliveryTitle: { fontSize: 14, lineHeight: 19, fontWeight: '800', color: ink }, small: { fontSize: 12, lineHeight: 17, color: '#6D6379' },
  pin: { flexDirection: 'row', gap: 4, alignItems: 'center', borderLeftWidth: 1, borderColor: '#D9CEE5', paddingLeft: 8, minHeight: 36 },
  exploreCard: { width: '32%', borderRadius: 18, overflow: 'hidden', backgroundColor: '#FFF0E6', borderWidth: 1, borderColor: '#FFFFFF', padding: 2, shadowColor: '#692288', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.12, shadowRadius: 7, elevation: 3 },
  seniorLink: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 26, flexShrink: 1 },
  seniorLinkText: { fontSize: 11, lineHeight: 15, fontWeight: '700', flexShrink: 1 },
  exploreArt: { width: '100%', aspectRatio: 1.65, borderRadius: 10, overflow: 'hidden', backgroundColor: '#F1E9FA', flexShrink: 0 },
  exploreDescription: { fontSize: 9, lineHeight: 12, color: '#6D6379', minHeight: 28 }, soon: { fontSize: 9, color: '#8B6B48', lineHeight: 14 },
  shortcut: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, padding: 7, borderRadius: 14, minHeight: 36 },
  help: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', padding: 10, borderRadius: 18, gap: 8 },
  headset: { width: 30, height: 30, borderRadius: 24, backgroundColor: '#FF7900', alignItems: 'center', justifyContent: 'center' },
  contact: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderRadius: 9, minHeight: 44, backgroundColor: '#fff' },
  policyRow: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#E9E3EC', paddingTop: 10 },
  policy: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 3, minHeight: 44 }, policyText: { flex: 1, fontSize: 9, lineHeight: 13, color: '#63576E' },
});
