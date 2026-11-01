import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Product } from '../data/types';
import { Button, Card, Icon, Row, type IconName } from './ui';
import { RedcliffeParameters } from './RedcliffeParameters';
import { loadLabParameters, labParameterCount } from '../services/lab-parameters';
import { brandGradient, colors, s } from '../theme';

function TestRail({ test }: { test: Product }) {
  const kind = test.catalogType === 'package' ? 'PACKAGE' : 'TEST';
  return <LinearGradient colors={brandGradient} style={styles.rail}>
    <Text accessibilityLabel={kind} style={styles.railText}>{kind.split('').join('\n')}</Text>
  </LinearGradient>;
}

function Price({ test }: { test: Product }) {
  const saving = Math.max(0, test.mrp - test.price);
  return <View style={{ gap: 3, flexShrink: 1, minWidth: 0 }}>
    <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75} style={styles.price}>
      {'\u20B9'}{test.price.toLocaleString('en-IN')}
      {saving > 0 && <Text style={styles.mrp}>{'  \u20B9'}{test.mrp.toLocaleString('en-IN')}</Text>}
    </Text>
    {saving > 0 && <Text style={styles.saving}>Save ₹{saving.toLocaleString('en-IN')} ({Math.round(saving / test.mrp * 100)}%)</Text>}
  </View>;
}

type Props = { product: Product; onAdd: () => void; inCart: boolean; onCart: () => void };

export function TestCard({ product: test, onOpen, onAdd, inCart, onCart }: Props & { onOpen: () => void }) {
  const [quickInfo, setQuickInfo] = useState(false);
  const [parameterCount, setParameterCount] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    setParameterCount(null);
    if (test.packageCode) loadLabParameters(test.packageCode)
      .then(response => { if (active) setParameterCount(labParameterCount(response)); })
      .catch(() => { /* Keep the count unknown instead of displaying stale catalogue data. */ });
    return () => { active = false; };
  }, [test.packageCode]);
  const count = test.packageCode ? parameterCount : test.parameters;
  return <View style={[styles.cardShell, inCart && styles.selectedCard]}>
    <View style={styles.testCard}>
    <View style={styles.ticketTop}>
      <TestRail test={test} />
      <View style={styles.ticketBody}>
        <View style={s.between}>
          <Text style={styles.label}>MERABETTA</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${test.name}`} onPress={onOpen} style={({ pressed }) => [styles.titlePress, pressed && styles.pressed]}>
          <Text numberOfLines={2} style={styles.name}>{test.name}</Text>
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
    </View>
    {quickInfo && <View style={styles.quickPanel}>
      <View style={styles.quickLine}><Icon name="time-outline" size={19} color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoLabel}>Preparation</Text><Text style={styles.body}>{test.fasting || 'Confirm preparation with the lab'}</Text></View></View>
      <View style={styles.quickLine}><Icon name="document-text-outline" size={19} color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoLabel}>Report time</Text><Text style={styles.body}>{test.reportTime || 'Confirm with the lab'}</Text></View></View>
    </View>}
    <View style={styles.ticketFooter}>
      <Price test={test} />
      <Pressable accessibilityRole="button" accessibilityLabel={inCart ? 'View labs cart' : `Add ${test.name} to cart`} onPress={inCart ? onCart : onAdd} style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
        <Text style={styles.addText}>{inCart ? 'View cart' : 'Add to cart'}</Text><Icon name="arrow-forward" size={17} color="#382314" />
      </Pressable>
    </View>
    {inCart && <View accessibilityLiveRegion="polite" style={styles.added}><Icon name="checkmark-circle" color={colors.purple} size={17} /><Text style={styles.link}>Added to your cart · Ready to book</Text></View>}
    </View>
  </View>;
}

export function TestDetails({ product: test, onAdd, inCart, onCart, homeCollection, onInfo }: Props & { homeCollection: boolean; onInfo: (page: string) => void }) {
  const [included, setIncluded] = useState(true);
  const [showParameters, setShowParameters] = useState(false);
  const [parameterCount, setParameterCount] = useState<number | null>(null);
  return <View style={{ gap: 12 }}>
    <View style={[styles.cardShell, inCart && styles.selectedCard]}>
      <View style={styles.testCard}>
        <View style={styles.ticketTop}>
          <TestRail test={test} />
          <View style={[styles.ticketBody, styles.detailBody]}>
            <View style={s.between}><Text style={[styles.label, { flex: 1 }]}>Merabetta</Text></View>
            <Text accessibilityRole="header" style={[styles.name, styles.detailName]}>{test.name}</Text>
            {!!test.subtitle && test.subtitle !== test.name && <Text style={styles.body}>{test.subtitle}</Text>}
          </View>
        </View>
        <View style={styles.ticketFooter}>
          <View style={{ gap: 5 }}><Price test={test} /><Text style={styles.infoLabel}>Inclusive of all taxes</Text></View>
          <Pressable accessibilityRole="button" accessibilityLabel={inCart ? 'View labs cart' : `Add ${test.name} to cart`} onPress={inCart ? onCart : onAdd} style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}>
            <Text style={styles.addText}>{inCart ? 'View cart' : 'Add to cart'}</Text><Icon name="arrow-forward" size={17} color="#382314" />
          </Pressable>
        </View>
        {inCart && <View accessibilityLiveRegion="polite" style={styles.added}><Icon name="checkmark-circle" color={colors.purple} size={17} /><Text style={styles.link}>Added to your cart · Ready to book</Text></View>}
      </View>
    </View>
    <View style={styles.overview}>
      <View style={styles.overviewHeading}>
        <View style={styles.overviewMark}><Icon name="medical-outline" size={20} color={colors.purple} /></View>
        <View style={{ flex: 1, gap: 3 }}><Text accessibilityRole="header" style={s.heading}>Test overview</Text><Text style={styles.infoLabel}>Everything to know before you book</Text></View>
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
            {showParameters && (test.packageCode ? <RedcliffeParameters code={test.packageCode} name={test.name} onCount={setParameterCount} /> : <Text style={styles.body}>Confirm parameters with the lab.</Text>)}
          </ScrollView>
        </View>
      </View>
    </Modal>
    <Card style={styles.detailSection}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: included }} onPress={() => setIncluded(value => !value)} style={{ ...s.between, minHeight: 48 }}>
        <Text style={s.heading}>Included Tests</Text><Icon name={included ? 'chevron-up' : 'chevron-down'} color={colors.purple} />
      </Pressable>
      {included && (test.packageCode ? <RedcliffeParameters code={test.packageCode} name={test.name} mode="tests" onCount={setParameterCount} /> : <Text style={styles.body}>Confirm included tests with the lab.</Text>)}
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
  infoBox: { flexBasis: '46%', flexGrow: 1, minWidth: 135, borderRadius: 18, backgroundColor: '#FFFFFF', shadowColor: colors.purpleDeep, shadowOpacity: 0.06, shadowRadius: 8, shadowOffset: { width: 0, height: 3 }, elevation: 2 },
  infoBoxInner: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 15, gap: 7, borderRadius: 18, borderWidth: 1, borderColor: '#EEE5F3' },
  infoIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: '#EEE3F7', alignItems: 'center', justifyContent: 'center', marginBottom: 3 },
  infoIconWarm: { backgroundColor: '#FBEBD6' },
  boxLabel: { textAlign: 'center', fontSize: 11, lineHeight: 16, fontWeight: '600', color: colors.muted },
  infoValue: { textAlign: 'center', fontSize: 14, lineHeight: 21, fontWeight: '700', color: colors.purpleDeep },
  detailBody: { gap: 12, padding: 16 },
  detailName: { fontSize: 22, lineHeight: 30 },
  detailSection: { borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF' },
  selectedCard: { borderColor: colors.purple, shadowColor: colors.purple, shadowOpacity: 0.18 },
  pressed: { opacity: 0.67 },
  cardShell: { width: '100%', borderRadius: 20, backgroundColor: '#FFFFFF', shadowColor: '#382343', shadowOpacity: 0.12, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 5 },
  testCard: { overflow: 'hidden', borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line },
  ticketTop: { flexDirection: 'row', minHeight: 120 },
  rail: { width: 42, flexShrink: 0, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, paddingVertical: 14 },
  railText: { color: '#FFFFFF', fontSize: 11, lineHeight: 17, textAlign: 'center', fontWeight: '800' },
  ticketBody: { flex: 1, padding: 12, gap: 9 },
  titlePress: { gap: 8 },
  label: { fontSize: 10, lineHeight: 15, letterSpacing: 0.7, fontWeight: '800', color: colors.purple },
  name: { fontSize: 17, lineHeight: 23, fontWeight: '800', color: colors.ink },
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
  addText: { color: '#382314', fontSize: 13, fontWeight: '800' },
  added: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 12, paddingBottom: 12 },
  link: { fontSize: 12, lineHeight: 18, fontWeight: '700', color: colors.purple },
  body: { fontSize: 14, lineHeight: 22, color: colors.ink, flexShrink: 1 },
  infoRow: { gap: 4, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  infoLabel: { fontSize: 12, color: colors.muted },
});
