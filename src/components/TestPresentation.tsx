import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Product } from '../data/types';
import { Button, Card, Icon, Row, type IconName } from './ui';
import { RedcliffeParameters } from './RedcliffeParameters';
import { knownLabParameterCount, loadLabParameters, labParameterCount } from '../services/lab-parameters';
import { brandGradient, colors, s } from '../theme';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { labVisual } from '../services/lab-visuals';

function useHealthiansDetails(product: Product, enabled = true) {
  const [loaded, setLoaded] = useState<{ key: string; details: Partial<Product> } | null>(null);
  const key = `${product.labId}:${product.packageCode}`;
  useEffect(() => {
    let active = true;
    if (enabled && product.labId === 'healthians' && product.packageCode) {
      loadLabParameters(product.packageCode, product.labId).then(response => {
        if (!active || !response.details) return;
        const { description, fasting, reportTime, recommendedAge, recommendedGender, sampleType } = response.details;
        const details = Object.fromEntries(Object.entries({ description, fasting, reportTime, recommendedAge, recommendedGender, sampleType }).filter(([, value]) => !!value));
        setLoaded({ key, details });
      }).catch(() => { /* Retain master data when detail lookup fails. */ });
    }
    return () => { active = false; };
  }, [key, product.packageCode, product.labId, enabled]);
  return loaded?.key === key ? { ...product, ...loaded.details } : product;
}

function TestRail({ test }: { test: Product }) {
  const kind = test.catalogType === 'package' ? 'PACKAGE' : 'TEST';
  const visual = labVisual(test.name, test.category);
  return <View style={styles.railStack}>
  <Image source={require('../../assets/images/optimized/merabetta-logo.png')} resizeMode="contain" accessibilityLabel="Merabetta" style={styles.miniBrand} />
  <LinearGradient accessible accessibilityLabel={kind} colors={[visual.background, '#FFFFFF']} style={styles.rail}>
    <View style={[styles.testIconHighlight, { backgroundColor: visual.highlight }]} />
    <MaterialCommunityIcons name={visual.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={30} color={visual.foreground} />
  </LinearGradient>
  </View>;
}

function Price({ test }: { test: Product }) {
  if (test.priceAvailable === false) return <Text style={styles.infoLabel}>Price unavailable</Text>;
  const saving = Math.max(0, test.mrp - test.price);
  return <View style={{ gap: 3, flexShrink: 1, minWidth: 0 }}>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.price}>
        {'\u20B9'}{test.price.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      {saving > 0 && <Text style={styles.mrp}>{'  \u20B9'}{test.mrp.toLocaleString('en-IN')}</Text>}
    </Text>
    {saving > 0 && <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.saving}>Save ₹{saving.toLocaleString('en-IN')} ({Math.round(saving / test.mrp * 100)}%)</Text>}
  </View>;
}

type Props = { product: Product; onAdd: () => void; inCart: boolean; onCart: () => void };

export function TestCard({ product, onOpen, onAdd, inCart, onCart }: Props & { onOpen: () => void }) {
  const [quickInfo, setQuickInfo] = useState(false);
  const test = useHealthiansDetails(product, quickInfo);
  const [parameterCount, setParameterCount] = useState<number | null>(() => knownLabParameterCount(test.packageCode, test.labId));
  useEffect(() => {
    let active = true;
    const { packageCode, labId } = test;
    const known = knownLabParameterCount(packageCode, labId);
    setParameterCount(known);
    if (!packageCode || known != null || (labId === 'healthians' && test.parameters)) return;
    // Wait briefly so cards that are only scrolled past do not each send a request.
    const timer = setTimeout(() => {
      loadLabParameters(packageCode, labId)
        .then(response => { if (active) setParameterCount(labParameterCount(response)); })
        .catch(() => { /* Keep the count unknown instead of displaying stale catalogue data. */ });
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [test.packageCode, test.labId]);
  const count = test.packageCode ? parameterCount ?? (test.parameters || null) : test.parameters;
  return <View style={[styles.cardShell, inCart && styles.selectedCard]}>
    <View style={styles.testCard}>
    <View style={styles.listRow}>
      <TestRail test={test} />
      <View style={styles.listCopy}>
        <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${test.name}`} onPress={onOpen} style={({ pressed }) => [styles.titlePress, pressed && styles.pressed]}>
          <Text numberOfLines={3} style={styles.name}>{test.name}</Text>
          <View style={styles.facts}>
            <View style={styles.fact}><Icon name="list-outline" size={14} color={colors.purple} /><Text style={styles.factText}>{count == null ? 'View parameters' : `${count} ${count === 1 ? 'parameter' : 'parameters'}`}</Text></View>
            {!!test.reportTime && <View style={styles.fact}><Icon name="time-outline" size={14} color={colors.purple} /><Text style={styles.factText}>{test.reportTime}</Text></View>}
          </View>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: quickInfo }} accessibilityLabel={`Preparation and report information for ${test.name}`} onPress={() => setQuickInfo(value => !value)} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
          <Icon name="document-text-outline" color={colors.purple} size={17} />
          <Text style={[styles.link, { flex: 1 }]}>Preparation & report</Text>
          <Icon name={quickInfo ? 'chevron-up' : 'chevron-forward'} color={colors.purple} size={17} />
        </Pressable>
      </View>
      <View style={styles.listPrice}>
        <Price test={test} />
        <Pressable accessibilityRole="button" accessibilityLabel={inCart ? 'View labs cart' : `Add ${test.name} to cart`} disabled={!inCart && test.priceAvailable === false} accessibilityState={{ disabled: !inCart && test.priceAvailable === false }} onPress={inCart ? onCart : onAdd} style={({ pressed }) => [styles.addButton, styles.listAddButton, pressed && styles.pressed]}>
          <Icon name="cart-outline" size={15} color={colors.onOrange} /><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={styles.addText}>{inCart ? 'View cart' : test.priceAvailable === false ? 'Unavailable' : 'Add to cart'}</Text>
        </Pressable>
      </View>
    </View>
    {quickInfo && <View style={styles.quickPanel}>
      <View style={styles.quickLine}><Icon name="time-outline" size={19} color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoLabel}>Preparation</Text><Text style={styles.body}>{test.fasting || 'Confirm preparation with the lab'}</Text></View></View>
      <View style={styles.quickLine}><Icon name="document-text-outline" size={19} color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoLabel}>Report time</Text><Text style={styles.body}>{test.reportTime || 'Confirm with the lab'}</Text></View></View>
    </View>}
    {inCart && <View accessibilityLiveRegion="polite" style={styles.added}><Icon name="checkmark-circle" color={colors.purple} size={17} /><Text style={styles.link}>Added to your cart · Ready to book</Text></View>}
    </View>
  </View>;
}

export function TestDetails({ product, onAdd, inCart, onCart, homeCollection, onInfo }: Props & { homeCollection: boolean; onInfo: (page: string) => void }) {
  const test = useHealthiansDetails(product);
  const [included, setIncluded] = useState(true);
  const [showParameters, setShowParameters] = useState(false);
  const [parameterCount, setParameterCount] = useState<number | null>(null);
  const visual = labVisual(test.name, test.category);
  const bloodIllustration = /blood|hemoglobin|haemoglobin/i.test(test.name);
  return <View style={{ gap: 12 }}>
    <View style={[styles.cardShell, inCart && styles.selectedCard]}>
      <View style={styles.testCard}>
        <LinearGradient colors={brandGradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.detailHero}>
          {bloodIllustration ? <Image source={require('../../assets/images/lab-blood-tube.png')} resizeMode="contain" style={styles.detailHeroImage} /> : <View pointerEvents="none" style={[styles.detailHeroSymbol, { backgroundColor: visual.background }]}><MaterialCommunityIcons name={visual.icon as React.ComponentProps<typeof MaterialCommunityIcons>['name']} size={55} color={visual.foreground} /></View>}
          <View style={styles.detailHeroIcon}><Icon name="flask-outline" size={24} color={colors.purple} /><View><Text style={styles.heroLabel}>{test.labId === 'healthians' ? 'HEALTHIANS' : 'MERABETTA'}</Text><Text style={styles.heroPowered}>{test.labId === 'healthians' ? 'home diagnostics' : 'powered by redcliffe'}</Text></View></View>
          <Text accessibilityRole="header" style={[styles.name, styles.detailName, { color: '#FFFFFF', maxWidth: '68%' }]}>{test.name}</Text>
          {!!test.subtitle && test.subtitle !== test.name && <Text style={[styles.body, { color: '#F4E8F9', maxWidth: '68%' }]}>{test.subtitle}</Text>}
          <View style={styles.heroFacts}><Icon name="home-outline" size={18} color="#FFFFFF" /><Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '600' }}>{homeCollection ? 'Home sample collection' : 'Lab collection'}</Text></View>
        </LinearGradient>
        <View style={styles.ticketFooter}>
          <View style={{ gap: 5 }}><Price test={test} /><Text style={styles.infoLabel}>Inclusive of all taxes</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={inCart ? 'View labs cart' : `Add ${test.name} to cart`} disabled={!inCart && test.priceAvailable === false} accessibilityState={{ disabled: !inCart && test.priceAvailable === false }} onPress={inCart ? onCart : onAdd} style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Text style={styles.addText}>{inCart ? 'View cart' : test.priceAvailable === false ? 'Unavailable' : 'Add to cart'}</Text><Icon name="arrow-forward" size={17} color={colors.onOrange} />
          </Pressable>
        </View>
        {inCart && <View accessibilityLiveRegion="polite" style={styles.added}><Icon name="checkmark-circle" color={colors.purple} size={17} /><Text style={styles.link}>Added to your cart · Ready to book</Text></View>}
      </View>
    </View>
    <View style={styles.overview}>
      <View style={styles.overviewHeading}>
        <View style={styles.overviewMark}><Icon name="medical-outline" size={20} color={colors.purple} /></View>
        <View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" style={s.heading}>Test at a glance</Text><Text style={styles.infoLabel}>Key details to help you book with confidence</Text></View>
      </View>
      <View style={styles.infoGrid}>
        {([
          ['Parameters', test.packageCode ? (parameterCount === null ? 'View parameters' : String(parameterCount)) : (test.parameters ? String(test.parameters) : 'View parameters'), 'list-outline'],
          ['Recommended gender', test.recommendedGender?.toLowerCase() === 'both' ? 'Male & Female' : test.recommendedGender || 'Confirm with the lab', 'people-outline'],
          ['Recommended age', test.recommendedAge || 'Confirm with the lab', 'body-outline'],
          ['Fasting', test.fasting || 'Confirm with the lab', 'restaurant-outline'],
          ['Report time', test.reportTime || 'Confirm with the lab', 'time-outline'],
          ['Collection', homeCollection ? 'Home sample collection' : 'Visit the lab', 'home-outline'],
        ] as [string, string, IconName][]).map(([label, value, icon], index) => <Pressable key={label} style={styles.infoBox}
          disabled={label !== 'Parameters'}
          accessibilityRole={label === 'Parameters' ? 'button' : undefined}
          accessibilityLabel={label === 'Parameters' ? `View parameters for ${test.name}` : undefined}
          accessibilityState={label === 'Parameters' ? { expanded: showParameters } : undefined}
          onPress={() => setShowParameters(value => !value)}>
          <LinearGradient colors={index % 2 === 0 ? ['#FAF6FF', '#FFFFFF'] : ['#FFF9F2', '#FFFFFF']} style={styles.infoBoxInner}>
            <View style={[styles.infoIcon, index % 2 !== 0 && styles.infoIconWarm]}><Icon name={icon} size={21} color={index % 2 === 0 ? colors.purple : '#995F23'} /></View>
            <Text style={styles.boxLabel}>{label}</Text>
            <Text style={styles.infoValue}>{value}</Text>
            {label === 'Parameters' && <Text style={styles.link}>{showParameters ? 'Hide parameters' : 'View parameters'}</Text>}
          </LinearGradient>
        </Pressable>)}
      </View>
    </View>
    <Modal visible={showParameters} transparent animationType="fade" onRequestClose={() => setShowParameters(false)}>
      <View style={styles.modalBackdrop}>
        <Pressable style={StyleSheet.absoluteFill} accessibilityRole="button" accessibilityLabel="Close parameters" onPress={() => setShowParameters(false)} />
        <View accessibilityViewIsModal style={styles.modalPanel}>
          <View style={styles.modalHeader}>
            <Text accessibilityRole="header" style={s.heading}>Test parameters</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close parameters" onPress={() => setShowParameters(false)} style={styles.closeButton}>
              <Icon name="close" size={24} color={colors.purple} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ padding: 20 }} showsVerticalScrollIndicator>
            {showParameters && (test.packageCode ? <RedcliffeParameters code={test.packageCode} name={test.name} labId={test.labId} onCount={setParameterCount} /> : <Text style={styles.body}>Confirm parameters with the lab.</Text>)}
          </ScrollView>
        </View>
      </View>
    </Modal>
    {!!test.description && <Card style={styles.detailSection}><Text style={s.heading}>About this test</Text><Text style={styles.body}>{test.description}</Text></Card>}
    <Card style={styles.detailSection}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: included }} onPress={() => setIncluded(value => !value)} style={{ ...s.between, minHeight: 48 }}>
        <Text style={s.heading}>Included Tests</Text><Icon name={included ? 'chevron-up' : 'chevron-down'} color={colors.purple} />
      </Pressable>
      {included && (test.packageCode ? <RedcliffeParameters code={test.packageCode} name={test.name} labId={test.labId} mode="tests" onCount={setParameterCount} /> : <Text style={styles.body}>Confirm included tests with the lab.</Text>)}
    </Card>
    <Card style={styles.detailSection}>
      <Text accessibilityRole="header" style={s.heading}>Need more information?</Text>
      {['Pre-test Instructions', 'Report Format', 'Why Trust Us?', 'Pre-test Expert Guidance', 'Frequently Booked Together'].map(page => <Row key={page} title={page} onPress={() => onInfo(page)} />)}
    </Card>
    <Button secondary label="View cart" onPress={onCart} />
  </View>;
}

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(28,18,37,0.55)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 48 },
  modalPanel: { width: '100%', maxWidth: 560, maxHeight: '100%', flexShrink: 1, backgroundColor: '#FFFFFF', borderRadius: 24, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 20, paddingRight: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  closeButton: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  overview: { gap: 14, paddingVertical: 6 },
  overviewHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  overviewMark: { width: 40, height: 40, borderRadius: 14, backgroundColor: colors.lavenderLight, alignItems: 'center', justifyContent: 'center' },
  infoBox: { flexBasis: '30%', flexGrow: 1, minWidth: 0, borderRadius: 18, backgroundColor: '#FFFFFF', shadowColor: colors.purpleDeep, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  infoBoxInner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 8, gap: 6, borderRadius: 18, borderWidth: 1, borderColor: '#EEE5F3' },
  infoIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#EEE3F7', alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  infoIconWarm: { backgroundColor: '#FBEBD6' },
  boxLabel: { textAlign: 'center', fontSize: 11, lineHeight: 16, fontWeight: '600', color: colors.muted },
  infoValue: { textAlign: 'center', fontSize: 14, lineHeight: 21, fontWeight: '700', color: colors.purpleDeep },
  detailBody: { gap: 12, padding: 16 },
  detailHero: { padding: 20, gap: 12, minHeight: 160, justifyContent: 'center' },
  detailHeroImage: { position: 'absolute', right: 8, bottom: 4, width: '35%', height: '85%' },
  detailHeroSymbol: { position: 'absolute', right: 18, bottom: 20, width: 94, height: 94, borderRadius: 32, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-8deg' }] },
  detailHeroIcon: { alignSelf: 'flex-start', flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: '#FFFFFF', paddingVertical: 5, paddingHorizontal: 10, borderRadius: 20 },
  heroLabel: { color: colors.purple, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  heroPowered: { color: colors.muted, fontSize: 8, lineHeight: 11, fontWeight: '600' },
  heroFacts: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingTop: 4 },
  detailName: { fontSize: 22, lineHeight: 30 },
  detailSection: { borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF' },
  selectedCard: { borderColor: colors.purple, shadowColor: colors.purple, shadowOpacity: 0.18 },
  pressed: { opacity: 0.67 },
  cardShell: { width: '100%', borderRadius: 20, backgroundColor: '#FFFFFF', shadowColor: '#382343', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  testCard: { overflow: 'hidden', borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line },
  listRow: { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 9, minHeight: 132 },
  railStack: { width: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center', gap: 4, flexShrink: 0 },
  miniBrand: { width: 34, height: 22 },
  listCopy: { flex: 1, minWidth: 0, minHeight: 108, justifyContent: 'center', gap: 4 },
  listPrice: { width: 108, minWidth: 0, alignSelf: 'stretch', borderLeftWidth: 1, borderLeftColor: colors.line, paddingLeft: 9, justifyContent: 'center', gap: 7 },
  listAddButton: { paddingHorizontal: 4, gap: 3 },
  ticketTop: { flexDirection: 'row', minHeight: 112, paddingLeft: 12, paddingTop: 12 },
  rail: { width: 56, height: 64, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: 15, backgroundColor: colors.lavenderLight },
  testIconHighlight: { position: 'absolute', width: 31, height: 31, borderRadius: 16, top: 6, right: 5, opacity: 0.65 },
  railText: { color: '#FFFFFF', fontSize: 11, lineHeight: 17, textAlign: 'center', fontWeight: '800' },
  ticketBody: { flex: 1, padding: 12, gap: 9 },
  titlePress: { gap: 8 },
  label: { fontSize: 10, lineHeight: 15, letterSpacing: 0.7, fontWeight: '800', color: colors.purple },
  name: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: colors.ink },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 9, backgroundColor: colors.lavenderLight },
  factText: { fontSize: 11, color: colors.muted, fontWeight: '600', flexShrink: 1 },
  quickAction: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 32, paddingHorizontal: 2 },
  quickPanel: { marginHorizontal: 12, marginTop: 10, backgroundColor: colors.lavenderLight, borderRadius: 14, padding: 12, gap: 11 },
  quickLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ticketFooter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 12, borderTopWidth: 1, borderTopColor: '#F0E8F3', backgroundColor: '#FFFCFE' },
  price: { fontSize: 23, fontWeight: '800', color: colors.ink },
  mrp: { color: colors.muted, textDecorationLine: 'line-through', fontSize: 12 },
  saving: { fontSize: 11, color: colors.accent, fontWeight: '700' },
  addButton: { minHeight: 44, borderRadius: 13, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6, backgroundColor: colors.orange },
  addText: { color: colors.onOrange, fontSize: 12, fontWeight: '700', flexShrink: 1 },
  added: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingBottom: 12 },
  link: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: colors.purple },
  body: { fontSize: 14, lineHeight: 22, color: colors.ink, flexShrink: 1 },
  infoRow: { gap: 4, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  infoLabel: { fontSize: 12, color: colors.muted },
});
