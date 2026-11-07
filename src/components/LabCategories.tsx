import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import type { Product } from "../data/types";
import { Empty, Icon, Search } from "./ui";
import { CategoryIcon } from './CategoryIcon';
import { findMatches } from './HomeSearch';
import { colors, s } from "../theme";

export function LabCategories({ name, tests, onSelect, onSelectTest }: {
  name: string;
  tests: Product[];
  onSelect: (category: string | undefined, kind: 'test' | 'package') => void;
  onSelectTest: (test: Product) => void;
}) {
  const [query, setQuery] = useState("");
  const [settledQuery, setSettledQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettledQuery(query.trim().toLowerCase()), 200);
    return () => clearTimeout(timer);
  }, [query]);
  const [kind, setKind] = useState<'test' | 'package'>('test');
  const typedTests = useMemo(() => tests.filter(test => (test.catalogType || 'test') === kind), [tests, kind]);
  const groupedTests = useMemo(() => ({
    tests: tests.filter(test => test.catalogType !== 'package'),
    packages: tests.filter(test => test.catalogType === 'package'),
  }), [tests]);
  const matches = useMemo(() => settledQuery ? [...findMatches(groupedTests.tests, settledQuery, 4), ...findMatches(groupedTests.packages, settledQuery, 4)] : [], [groupedTests, settledQuery]);
  const { width, fontScale } = useWindowDimensions();
  const columns = fontScale > 1.6 ? 1 : width < 350 || fontScale > 1.3 ? 2 : 3;
  const cardWidth = (Math.min(width, 780) - 32 - (columns - 1) * 8) / columns;
  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const test of typedTests) {
      for (const category of new Set(test.categories?.length ? test.categories : [test.category])) {
        if (category) counts.set(category, (counts.get(category) || 0) + 1);
      }
    }
    return [...counts].sort(([a, countA], [b, countB]) => countB - countA || a.localeCompare(b));
  }, [typedTests]);
  const visible = categories.filter(([name]) => name.toLowerCase().includes(query.trim().toLowerCase()));
  return <View style={{ flex: 1 }}>
    <View style={styles.floatingControls}>
    <View style={styles.labRow}>
      <Icon name="flask-outline" size={16} color={colors.purple} />
      <Text style={styles.labName}>{name.replace(/redcliffe(?: labs)?/ig, "Merabetta")}</Text>
    </View>

    <View style={[styles.tabBar, fontScale > 1.3 && { flexDirection: 'column' }]}>
      {(['test', 'package'] as const).map(value => <Pressable key={value}
        accessibilityRole="tab" accessibilityState={{ selected: kind === value }}
        accessibilityLabel={value === 'test' ? 'Tests, individual health tests' : 'Packages, groups of health tests'}
        onPress={() => { setKind(value); setQuery(''); }}
        style={({ pressed }) => [styles.typeTab, kind === value && styles.typeTabSelected, pressed && styles.pressed]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Icon name={value === 'test' ? 'flask-outline' : 'file-tray-stacked-outline'} size={22} color={kind === value ? "#FFFFFF" : colors.muted} />
          <Text style={[styles.tabTitle, kind === value && { color: "#FFFFFF" }]}>{value === 'test' ? 'Tests' : 'Packages'}</Text>
        </View>

      </Pressable>)}
    </View>
    <Search value={query} onChange={setQuery} placeholder="Search tests, packages and categories..." />
    <View style={styles.categoryHeading}>
      <Text accessibilityRole="header" style={[s.heading, { flexShrink: 1 }]}>Browse by category</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`View all ${typedTests.length} ${kind}s`}
        onPress={() => onSelect(undefined, kind)}
        style={({ pressed }) => [styles.viewAll, pressed && styles.pressed]}>
        <Text style={styles.viewAllText}>View all</Text>
        <Icon name="arrow-forward" size={17} color={colors.accent} />
      </Pressable>
    </View>

    </View>
    <FlatList
    style={{ flex: 1 }}
    key={`${kind}-${columns}`}
    data={visible}
    keyExtractor={item => item[0]}
    numColumns={columns}
    initialNumToRender={6}
    maxToRenderPerBatch={6}
    windowSize={5}
    keyboardShouldPersistTaps="handled"
    showsVerticalScrollIndicator={false}
    contentContainerStyle={[s.content, { paddingTop: 10, gap: 10 }]}
    columnWrapperStyle={columns === 1 ? undefined : { gap: 8 }}
    ListHeaderComponent={!!query.trim() && settledQuery === query.trim().toLowerCase() && matches.length ? <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, overflow: 'hidden' }}>
      {matches.map((item, index) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`View ${item.name}`} onPress={() => onSelectTest(item)} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, gap: 10, borderTopWidth: index ? 1 : 0, borderTopColor: colors.line }}>
        <Icon name="flask-outline" size={18} color={colors.purple} />
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={s.text}>{item.name}</Text><Text style={s.tiny}>{item.catalogType === 'package' ? 'Lab package' : 'Lab test'}</Text></View>
        <Icon name="chevron-forward" size={16} color={colors.muted} />
      </Pressable>)}
    </View> : null}
    renderItem={({ item: [category, count], index }) => <Pressable accessibilityRole="button" accessibilityLabel={`${category}, ${count} ${kind}s`} onPress={() => onSelect(category, kind)} style={({ pressed }) => [styles.categoryCard, { width: cardWidth, backgroundColor: colors.surface }, pressed && styles.pressed]}>
        <View style={styles.categoryIcon}><CategoryIcon name={category} kind={kind} /></View>
        <View style={styles.categoryDetails}>
          <Text style={styles.categoryName}>{category}</Text>
          <Text style={styles.count}>{count} {kind}{count === 1 ? '' : 's'}</Text>
        </View>

      </Pressable>}
    ListEmptyComponent={matches.length && settledQuery === query.trim().toLowerCase() ? null : <Empty title={typedTests.length ? "No matching categories" : `No ${kind}s available`} description={typedTests.length ? `Try another category name or browse all ${kind}s.` : "Please try again later."} action="Clear search" onPress={() => setQuery("")} />}
  />
  </View>;
}

const styles = StyleSheet.create({
  floatingControls: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 8, gap: 6, backgroundColor: colors.bg, borderBottomWidth: 1, borderBottomColor: colors.line, zIndex: 1 },
  labName: { fontSize: 13, fontWeight: "600", color: colors.purple },


  tabBar: { flexDirection: 'row', padding: 5, gap: 6, borderRadius: 18, backgroundColor: '#F8F3FC' },
  typeTab: { flexGrow: 1, flexBasis: 0, padding: 10, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 13, borderWidth: 1, borderColor: 'transparent' },
  typeTabSelected: { borderColor: colors.purple, backgroundColor: colors.purple },
  tabTitle: { fontSize: 15, lineHeight: 22, fontWeight: '700', color: colors.ink },
  labRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  categoryHeading: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  viewAll: { minHeight: 44, paddingHorizontal: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 12, backgroundColor: '#fff5ed' },
  viewAllText: { fontSize: 13, fontWeight: '700', color: colors.accent },
  categoryCard: { ...s.card, flexDirection: "column", padding: 7, gap: 8, alignItems: "center", borderRadius: 20, borderWidth: 1, borderColor: colors.line, backgroundColor: '#FFFFFF' },
  categoryIcon: { width: 92, minHeight: 96, flexShrink: 0, alignItems: "center", justifyContent: "center" },
  categoryDetails: { flex: 1, alignSelf: "stretch", alignItems: "center", gap: 5 },
  categoryName: { fontSize: 13, lineHeight: 19, fontWeight: "700", color: colors.ink, textAlign: "center", flexGrow: 1 },
  count: { fontSize: 13, lineHeight: 19, color: colors.muted, flexShrink: 1, textAlign: "center" },
  pressed: { opacity: 0.75, borderColor: colors.purple },
});
