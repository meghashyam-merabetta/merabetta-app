import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, AppState, Easing, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Category } from '../data/types';
import { Icon, type IconName } from './ui';
import { openSupportContact, SUPPORT_PHONE_LABEL } from '../services/support-contact';

const ink = '#260B50';
const purple = '#8522AC';
const AnimatedCategoryText = Animated.createAnimatedComponent(Text);
const defaultCategoryImage = require('../../assets/images/optimized/medicine.png');
function CategoryImage({ category, home }: { category: Category; home: boolean }) {
  const uri = category.image?.trim();
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [uri]);
  return <Image source={uri && !failed ? { uri } : defaultCategoryImage}
    onError={() => setFailed(true)} resizeMode="contain"
    style={[styles.categoryPhoto, home && styles.homeCategoryPhoto]} />;
}

function AutoScrollCategoryName({ name }: { name: string }) {
  const offset = useRef(new Animated.Value(0)).current;
  const [width, setWidth] = useState(0);
  const [contentWidth, setContentWidth] = useState(0);
  const [active, setActive] = useState(AppState.currentState === 'active');
  const [reduceMotion, setReduceMotion] = useState(true);
  useEffect(() => {
    let mounted = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (mounted) setReduceMotion(value); }).catch(() => {});
    const motion = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    const app = AppState.addEventListener('change', state => setActive(state === 'active'));
    return () => { mounted = false; motion.remove(); app.remove(); };
  }, []);
  useEffect(() => {
    offset.setValue(0);
    const distance = Math.max(0, contentWidth - width);
    if (!active || reduceMotion || !width || distance < 2) return;
    const duration = Math.max(1800, distance * 45);
    const animation = Animated.loop(Animated.sequence([
      Animated.delay(1400),
      Animated.timing(offset, { toValue: -distance, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false }),
      Animated.delay(1400),
      Animated.timing(offset, { toValue: 0, duration, easing: Easing.linear, useNativeDriver: true, isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [name, width, contentWidth, active, reduceMotion, offset]);
  return <ScrollView key={name} horizontal showsHorizontalScrollIndicator={false} bounces={false}
    scrollEnabled={reduceMotion} nestedScrollEnabled style={{ flex: 1 }}
    onLayout={event => setWidth(event.nativeEvent.layout.width)}
    onContentSizeChange={value => setContentWidth(value)} contentContainerStyle={styles.homeNameContent}>
    <AnimatedCategoryText style={[styles.homeCategoryText, { transform: [{ translateX: offset }] }]}>{name}</AnimatedCategoryText>
  </ScrollView>;
}

export function ProductCategoryTiles({ categories, onSelect, home = false, imageHeight, columns = 3, onViewAll }: { categories: Category[]; onSelect: (category: Category) => void; home?: boolean; imageHeight?: number; columns?: 3 | 4; onViewAll?: () => void }) {
  return <View style={styles.grid}>{categories.map((category, index) => {
    return <Pressable key={category.id} accessibilityRole="button" accessibilityLabel={category.name}
      onPress={() => onSelect(category)} style={({ pressed }) => [styles.category, columns === 4 && { width: '23.5%', padding: 4 }, { backgroundColor: index % 2 ? '#FFF3E9' : '#F2ECFB' }, home && styles.homeCategory, pressed && styles.pressed]}>
      <View style={[styles.categoryArt, home && styles.homeCategoryArt, imageHeight !== undefined && { height: imageHeight, aspectRatio: undefined }]}>
        <CategoryImage category={category} home={home} />
      </View>
      <View style={[styles.categoryLabel, home && styles.homeCategoryLabel]}>
        {home ? <AutoScrollCategoryName name={category.name.trim()} /> : <Text style={styles.categoryText}>{category.name.trim()}</Text>}
        {!home && <Icon name="chevron-forward" size={16} color="#D47A32" />}
      </View>
    </Pressable>;
  })}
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
  return <View style={{ gap: 2, flexShrink: 1, minWidth: 0 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <View style={{ width: compact ? 35 : 44, height: compact ? 32 : 40, overflow: 'hidden' }}><Image source={require('../../assets/images/optimized/merabetta-logo.png')} resizeMode="contain" style={{ width: compact ? 70 : 88, height: compact ? 51 : 64, position: 'absolute', left: compact ? -17.5 : -22, top: 0 }} /></View>
      <Text accessibilityRole="header" style={{ fontSize: compact ? 22 : 26, fontWeight: '800', color: purple }}>mera<Text style={{ color: '#ED7E28' }}>betta</Text><Text style={{ fontSize: compact ? 14 : 17 }}>.com</Text></Text>
    </View>
    <Text style={{ fontSize: compact ? 9 : 10, color: '#655974' }}>Products, health & services for life after 55</Text>
  </View>;
}

export function HomeDelivery({ city, postalCode, addressLabel, onPress }: { city?: string; postalCode?: string; addressLabel?: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel="Choose delivery address" onPress={onPress} style={[styles.delivery, { paddingVertical: 6, gap: 5 }]}>
    <Icon name="location" size={20} color={purple} />
    <View style={{ flex: 1 }}><Text style={[styles.deliveryTitle, { fontSize: 12, lineHeight: 16 }]}>{city ? `Deliver to ${city}` : 'Choose delivery location'}</Text><Text numberOfLines={1} style={[styles.small, { fontSize: 10, lineHeight: 14 }]}>{addressLabel || 'Select delivery address'}</Text></View>
    <Icon name="chevron-down" size={17} color={purple} />
    <View style={styles.pin}><Icon name="create-outline" size={19} color={purple} /><Text style={{ color: purple, fontSize: 11, fontWeight: '700' }}>{postalCode || 'Enter PIN'}</Text></View>
  </Pressable>;
}

export function HomeExplore({ onComingSoon }: { onComingSoon: (title: string) => void }) {
  return <View style={{ gap: 12 }}>
    <Text accessibilityRole="header" style={styles.heading}>Explore life after 55</Text>
    <View style={styles.grid}>{([
      { title: 'Senior Living', description: 'Old age homes & assisted living', image: require('../../assets/images/home/senior-living.jpg') },
      { title: 'Senior Travel', description: 'Pilgrimage · Leisure · Luxury', image: require('../../assets/images/home/senior-travel.jpg') },
      { title: 'Life Mate 50+', description: 'Companionship & marriage', image: require('../../assets/images/home/life-mate.jpg') },
    ] as const).map(item => <Pressable accessibilityRole="button" key={item.title} onPress={() => onComingSoon(item.title)} style={styles.exploreCard}>
      <View style={styles.exploreArt}><Image source={item.image} resizeMode="contain" style={{ width: '100%', height: '100%' }} /></View>
      <View style={{ paddingHorizontal: 4, paddingTop: 8, paddingBottom: 4, gap: 4 }}><Text style={[styles.categoryText, { flex: 0 }]}>{item.title}</Text><Text style={styles.exploreDescription}>{item.description}</Text><Text style={styles.soon}>Coming soon</Text></View>
    </Pressable>)}</View>
    <View style={{ flexDirection: 'row', gap: 10 }}>{([['people', 'Community'], ['book-outline', 'Blogs']] as const).map(([icon, label]) => <Pressable key={label} accessibilityRole="button" onPress={() => onComingSoon(label)} style={[styles.shortcut, { backgroundColor: '#F1E9FA' }]}><Icon name={icon} size={27} color={purple} /><View style={{ flex: 1 }}><Text style={styles.deliveryTitle}>{label}</Text><Text style={styles.soon}>Coming soon</Text></View><Icon name="chevron-forward" size={16} color={purple} /></Pressable>)}</View>
  </View>;
}

type HelpProps = { onError: (message: string) => void; onDelivery: () => void; onReturns: () => void; onPrivacy: () => void };
export function HomeHelp({ onError, onDelivery, onReturns, onPrivacy }: HelpProps) {
  const contact = (channel: 'phone' | 'whatsapp') => {
    void openSupportContact(channel).catch(() => onError(`Could not open ${channel === 'phone' ? 'the dialler' : 'WhatsApp'}. Contact us on ${SUPPORT_PHONE_LABEL}.`));
  };
  return <View style={{ gap: 12 }}>
    <View style={styles.help}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}><View style={styles.headset}><Icon name="headset" color="#ED7E28" size={26} /></View><View style={{ flex: 1 }}><Text style={styles.deliveryTitle}>Need help choosing?</Text><Text style={styles.small}>Talk to our care team</Text></View></View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Call support ${SUPPORT_PHONE_LABEL}`} onPress={() => contact('phone')} style={[styles.contact, { borderColor: '#D98645' }]}><Icon name="call" color="#D77628" size={19} /><Text style={{ color: '#B75F1C', fontWeight: '700' }}>Call us</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Chat with support on WhatsApp" onPress={() => contact('whatsapp')} style={[styles.contact, { borderColor: '#62B78C' }]}><Icon name="logo-whatsapp" color="#189C5B" size={21} /><Text style={{ color: '#13804B', fontWeight: '700' }}>WhatsApp</Text></Pressable>
      </View>
    </View>
    <View style={styles.policyRow}>{([
      { title: 'Delivery information', icon: 'car-outline', onPress: onDelivery },
      { title: 'Returns & refunds', icon: 'cube-outline', onPress: onReturns },
      { title: 'Privacy & support', icon: 'shield-checkmark-outline', onPress: onPrivacy },
    ] satisfies { title: string; icon: IconName; onPress: () => void }[]).map(item => <Pressable key={item.title} accessibilityRole="button" onPress={item.onPress} style={styles.policy}><Icon name={item.icon} size={20} color="#665873" /><Text style={styles.policyText}>{item.title}</Text><Icon name="chevron-forward" size={12} color="#665873" /></Pressable>)}</View>
  </View>;
}

export const homeHeading = { fontSize: 24, lineHeight: 29, fontWeight: '800' as const, color: ink };
const styles = StyleSheet.create({
  pressed: { opacity: 0.7 }, heading: homeHeading,
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-start', columnGap: '2%', rowGap: 10 },
  category: { width: '32%', borderRadius: 12, overflow: 'hidden' },
  categoryArt: { width: '100%', aspectRatio: 1.3, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  categoryPhoto: { width: '100%', height: '100%' },
  categoryLabel: { flexDirection: 'row', alignItems: 'center', gap: 2, padding: 8, minHeight: 44 },
  categoryText: { color: ink, fontWeight: '700', fontSize: 12, lineHeight: 16, flex: 1 },
  homeCategory: { backgroundColor: '#FFFFFF', borderRadius: 16, borderWidth: 1, borderColor: '#ECE4F1', padding: 6, shadowColor: '#392147', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 5, elevation: 1 },
  homeCategoryArt: { aspectRatio: 1, borderRadius: 11, backgroundColor: '#F7F3FA' },
  homeCategoryPhoto: { width: '100%', height: '100%', borderRadius: 11 },
  homeCategoryLabel: { paddingHorizontal: 0, paddingTop: 5, paddingBottom: 2, minHeight: 28, justifyContent: 'center' },
  homeNameContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center' },
  homeCategoryText: { fontSize: 11, lineHeight: 16, fontWeight: '600', color: '#38244A', flexShrink: 0 },
  viewAllArt: { backgroundColor: '#F3ECFB', alignItems: 'center', justifyContent: 'center' },
  viewAllIconCircle: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E8DCF5', alignItems: 'center', justifyContent: 'center' },
  delivery: { flexDirection: 'row', alignItems: 'center', padding: 10, gap: 7, backgroundColor: '#F5EFFB', borderRadius: 12 },
  deliveryTitle: { fontSize: 14, lineHeight: 19, fontWeight: '800', color: ink }, small: { fontSize: 12, lineHeight: 17, color: '#6D6379' },
  pin: { flexDirection: 'row', gap: 4, alignItems: 'center', borderLeftWidth: 1, borderColor: '#D9CEE5', paddingLeft: 8, minHeight: 36 },
  exploreCard: { width: '32%', borderRadius: 15, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#ECE4F1', padding: 5 },
  exploreArt: { width: '100%', aspectRatio: 1, borderRadius: 10, overflow: 'hidden', backgroundColor: '#F1E9FA', flexShrink: 0 },
  exploreDescription: { fontSize: 10, lineHeight: 14, color: '#6D6379', minHeight: 28 }, soon: { fontSize: 9, color: '#8B6B48', lineHeight: 14 },
  shortcut: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, padding: 12, borderRadius: 12, minHeight: 65 },
  help: { padding: 13, borderRadius: 13, backgroundColor: '#FFF5EA', gap: 12 },
  headset: { width: 42, height: 42, borderRadius: 24, backgroundColor: '#FFE6CC', alignItems: 'center', justifyContent: 'center' },
  contact: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderRadius: 9, minHeight: 44, backgroundColor: '#fff' },
  policyRow: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#E9E3EC', paddingTop: 10 },
  policy: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 3, minHeight: 44 }, policyText: { flex: 1, fontSize: 9, lineHeight: 13, color: '#63576E' },
});
