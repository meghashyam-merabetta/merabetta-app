import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { Product } from '../data/types';
import { Button, Card, Icon, Row } from './ui';
import { RedcliffeParameters } from './RedcliffeParameters';
import { colors, s } from '../theme';

function CardTint() {
  return (
    <LinearGradient
      pointerEvents="none"
      accessible={false}
      colors={[colors.lavender, '#FFFFFF', '#FFE2CC']}
      locations={[0, 0.5, 1]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{ position: 'absolute', top: 1.5, right: 1.5, bottom: 1.5, left: 1.5, borderRadius: 18.5 }}
    />
  );
}

function Price({ test }: { test: Product }) {
  const saving = Math.max(0, test.mrp - test.price);
  return <View style={{ gap: 5 }}>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 9 }}>
      <Text style={styles.price}>₹{test.price.toLocaleString('en-IN')}</Text>
      {saving > 0 && <Text style={{ color: colors.muted, textDecorationLine: 'line-through' }}>₹{test.mrp.toLocaleString('en-IN')}</Text>}
    </View>
    {saving > 0 && <Text style={styles.saving}>Save ₹{saving.toLocaleString('en-IN')}</Text>}
  </View>;
}

function Save({ wished, onWish }: { wished: boolean; onWish: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={wished ? 'Remove from saved tests' : 'Save test'} accessibilityState={{ selected: wished }} onPress={onWish} style={({ pressed }) => [styles.save, wished && { backgroundColor: colors.lavender }, pressed && styles.pressed]}>
    <Icon name={wished ? 'heart' : 'heart-outline'} color={colors.purple} size={23} />
  </Pressable>;
}
type Props = { product: Product; onAdd: () => void; onWish: () => void; wished: boolean; inCart: boolean; onCart: () => void };

export function TestCard({ product: test, onOpen, onAdd, onWish, wished, inCart, onCart }: Props & { onOpen: () => void }) {
  const [quickInfo, setQuickInfo] = useState(false);
  return <View style={[s.card, styles.testCard, inCart && styles.selectedCard]}>
    <CardTint />
    <View style={s.between}>
      <Text style={styles.label}>{test.catalogType === 'package' ? 'HEALTH PACKAGE' : 'LAB TEST'} · {test.labName}</Text>
      <Save wished={wished} onWish={onWish} />
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${test.name}`} onPress={onOpen} style={({ pressed }) => [{ gap: 9 }, pressed && styles.pressed]}>
      <Text style={styles.name}>{test.name}</Text>
      <View style={styles.facts}>
        {!!test.parameters && <Text style={styles.fact}>{test.parameters} parameters</Text>}
        {!!test.reportTime && <Text style={styles.fact}>Report: {test.reportTime}</Text>}
      </View>
    </Pressable>
    <View style={styles.actionRow}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: quickInfo }} accessibilityLabel={`Quick information for ${test.name}`} onPress={() => setQuickInfo(value => !value)} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
        
        <Text style={styles.link}>Preparation</Text>
        <Icon name={quickInfo ? 'chevron-up' : 'chevron-down'} color={colors.purple} size={16} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`Full details for ${test.name}`} onPress={onOpen} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
        <Text style={styles.link}>Details</Text><Icon name="arrow-forward" size={17} color={colors.purple} />
      </Pressable>
    </View>
    {quickInfo && <View style={styles.quickPanel}>
      <View style={styles.quickLine}><Icon name="time-outline" size={20} color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoLabel}>Preparation</Text><Text style={styles.body}>{test.fasting || 'Confirm preparation with the lab'}</Text></View></View>
      <View style={styles.quickLine}><Icon name="document-text-outline" size={20} color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.infoLabel}>Report time</Text><Text style={styles.body}>{test.reportTime || 'Confirm with the lab'}</Text></View></View>
    </View>}
    <View style={[styles.purchase, styles.cardPurchase]}>
      <Price test={test} />
      <View style={{ minWidth: 124 }}><Button label={inCart ? 'View cart' : 'Add to cart'} onPress={inCart ? onCart : onAdd} /></View>
    </View>
    {inCart && <View accessibilityLiveRegion="polite" style={styles.quickLine}><Icon name="checkmark-circle" color={colors.purple} size={18} /><Text style={styles.link}>Added to your cart · Ready to book</Text></View>}
  </View>;
}

export function TestDetails({ product: test, onAdd, onWish, wished, inCart, onCart, homeCollection, onInfo }: Props & { homeCollection: boolean; onInfo: (page: string) => void }) {
  const [included, setIncluded] = useState(false);
  return <View style={{ gap: 18 }}>
    <Card style={styles.detailHero}>
      <CardTint />
      <View style={s.between}><Text style={styles.label}>{test.catalogType === 'package' ? 'HEALTH PACKAGE' : 'LAB TEST'} · {test.labName}</Text><Save wished={wished} onWish={onWish} /></View>
      <Text accessibilityRole="header" style={[styles.name, { fontSize: 22, lineHeight: 30 }]}>{test.name}</Text>
      {!!test.subtitle && test.subtitle !== test.name && <Text style={styles.body}>{test.subtitle}</Text>}
      <Price test={test} />
      <Text style={s.muted}>Inclusive of all taxes</Text>
      <Button label={inCart ? 'View cart' : 'Add to cart'} onPress={inCart ? onCart : onAdd} />
      {inCart && <Text accessibilityLiveRegion="polite" style={styles.link}>Added to your cart</Text>}
    </Card>
    <Card>
      <Text accessibilityRole="header" style={s.heading}>Before you book</Text>
      {[
        ['Report time', test.reportTime || 'Confirm with the lab'],
        ['Collection', homeCollection ? 'Home sample collection' : 'Visit the lab'],
        ['Preparation', test.fasting || 'Confirm preparation with your lab'],
        ['Includes', test.parameters ? `${test.parameters} parameters` : 'See included tests'],
      ].map(([label, value]) => <View key={label} style={styles.infoRow}><Text style={styles.infoLabel}>{label}</Text><Text style={styles.body}>{value}</Text></View>)}
    </Card>
    <Card>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: included }} onPress={() => setIncluded(value => !value)} style={{ ...s.between, minHeight: 48 }}>
        <Text style={s.heading}>What's included?</Text><Icon name={included ? 'chevron-up' : 'chevron-down'} color={colors.purple} />
      </Pressable>
      {included && (test.packageCode ? <RedcliffeParameters code={test.packageCode} name={test.name} /> : <Text style={styles.body}>Confirm included tests with the lab.</Text>)}
    </Card>
    <Card>
      <Text accessibilityRole="header" style={s.heading}>Need more information?</Text>
      {['Pre-test Instructions', 'Report Format', 'Why Trust Us?', 'Pre-test Expert Guidance', 'Frequently Booked Together'].map(page => <Row key={page} title={page} onPress={() => onInfo(page)} />)}
    </Card>
    <Button secondary label="View cart" onPress={onCart} />
  </View>;
}

const styles = StyleSheet.create({
  provider: { ...s.muted },
  detailHero: { ...s.card, gap: 16, borderWidth: 1.5, borderColor: colors.purple },
  selectedCard: { borderColor: colors.purple },
  pressed: { opacity: 0.65 },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8 },
  quickAction: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, minHeight: 44, paddingHorizontal: 0 },
  quickPanel: { backgroundColor: colors.lavenderLight, borderRadius: 14, padding: 14, gap: 14 },
  quickLine: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  testCard: { ...s.card, width: '100%', gap: 14, backgroundColor: colors.bg, borderWidth: 1.5, borderColor: colors.purple, shadowOpacity: 0.06, marginBottom: 6 },
  cardPurchase: { paddingTop: 16, borderTopWidth: 1, borderTopColor: colors.line },
  label: { fontSize: 10, lineHeight: 16, letterSpacing: 1.2, fontWeight: '700', color: colors.purple },
  save: { ...s.iconButton },
  name: { ...s.heading, lineHeight: 24 },
  body: { fontSize: 14, lineHeight: 22, color: colors.ink, flexShrink: 1 },
  price: { fontSize: 24, fontWeight: '700', color: colors.ink },
  saving: { fontSize: 12, color: colors.accent, fontWeight: '600' },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fact: { fontSize: 12, lineHeight: 19, color: colors.muted, paddingVertical: 2 },
  purchase: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 14 },
  link: { fontSize: 13, lineHeight: 20, fontWeight: '600', color: colors.purple, flexShrink: 1 },
  infoRow: { gap: 4, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 },
  infoLabel: { fontSize: 12, color: colors.muted },
});
