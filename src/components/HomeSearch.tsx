import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ResponsiveText as Text } from './ResponsiveText';
import type { Product } from '../data/types';
import { colors, s } from '../theme';
import { Icon, Search } from './ui';

export function findMatches(items: Product[], query: string, limit: number) {
  const matches: Product[] = [];
  for (const item of items) {
    if ([item.name, item.subtitle, item.category, item.brandName].some(value => value?.toLowerCase().includes(query))) {
      matches.push(item);
      if (matches.length === limit) break;
    }
  }
  return matches;
}

export function HomeSearch({ products, tests, loadingTests, onSelect, allowMore = false, compact = false }: {
  compact?: boolean;
  products: Product[];
  tests: Product[];
  loadingTests: boolean;
  onSelect: (item: Product) => void;
  allowMore?: boolean;
}) {
  const [query, setQuery] = useState('');
  const [settled, setSettled] = useState('');
  const [limit, setLimit] = useState(4);
  useEffect(() => {
    setLimit(4);
    const timer = setTimeout(() => setSettled(query.trim().toLowerCase()), 200);
    return () => clearTimeout(timer);
  }, [query]);
  const groupedTests = useMemo(() => ({
    tests: tests.filter(item => item.catalogType !== 'package'),
    packages: tests.filter(item => item.catalogType === 'package'),
  }), [tests]);
  const results = useMemo(() => settled ? { products: findMatches(products, settled, limit + 1), tests: findMatches(groupedTests.tests, settled, limit + 1), packages: findMatches(groupedTests.packages, settled, limit + 1) } : { products: [], tests: [], packages: [] }, [products, groupedTests, settled, limit]);
  const matches = [...results.products.slice(0, limit), ...results.tests.slice(0, limit), ...results.packages.slice(0, limit)];
  const searching = !!query.trim() && settled !== query.trim().toLowerCase();
  return <View style={{ gap: 4 }}>
    <Search compact={compact} value={query} onChange={setQuery} placeholder="Search products, tests, services, packages..." />
    {!!query.trim() && !searching && <View style={{ backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, overflow: 'hidden' }}>
      {matches.map((item, index) => <Pressable key={item.id} accessibilityRole="button" accessibilityLabel={`View ${item.name}`} onPress={() => { setQuery(''); onSelect(item); }} style={{ minHeight: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, gap: 10, borderTopWidth: index ? 1 : 0, borderTopColor: colors.line }}>
        <Icon name={item.lab ? 'flask-outline' : 'cube-outline'} size={18} color={colors.purple} />
        <View style={{ flex: 1 }}><Text numberOfLines={1} style={s.text}>{item.name}</Text><Text style={s.tiny}>{item.lab ? (item.catalogType === 'package' ? 'Lab package' : 'Lab test') : 'Product'}</Text></View>
        <Icon name="chevron-forward" size={16} color={colors.muted} />
      </Pressable>)}
      {!matches.length && <Text style={[s.muted, { padding: 14 }]}>{loadingTests ? 'Loading lab tests...' : 'No matching products or tests found.'}</Text>}
      {allowMore && (results.products.length > limit || results.tests.length > limit || results.packages.length > limit) && <Pressable accessibilityRole="button" onPress={() => setLimit(value => value + 10)} style={{ padding: 14, borderTopWidth: 1, borderTopColor: colors.line }}><Text style={s.link}>Show more results</Text></Pressable>}
    </View>}
  </View>;
}
