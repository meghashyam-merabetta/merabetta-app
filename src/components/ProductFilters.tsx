import { ResponsiveText as Text } from './ResponsiveText';
import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { categoryLabel } from '../services/category-name';
import { colors, s } from '../theme';
import { Button, Icon, IconButton } from './ui';

export type ProductSort = 'default' | 'price-asc' | 'price-desc' | 'name-asc' | 'name-desc';
const sorts: { value: ProductSort; label: string }[] = [
  { value: 'default', label: 'Recommended' },
  { value: 'name-asc', label: 'Name: A to Z' },
  { value: 'name-desc', label: 'Name: Z to A' },
  { value: 'price-asc', label: 'Price: Low to High' },
  { value: 'price-desc', label: 'Price: High to Low' },
];

export function ProductFilters({ categories, brands, category, brand, sort, onApply, onSort }: {
  categories: string[]; brands: string[]; category: string; brand: string; sort: ProductSort;
  onApply: (category: string, brand: string) => void; onSort: (sort: ProductSort) => void;
}) {
  const [sheet, setSheet] = useState<'filters' | 'sort' | null>(null);
  const [tab, setTab] = useState<'Category' | 'Brand'>('Category');
  const [draftCategory, setDraftCategory] = useState(category);
  const [draftBrand, setDraftBrand] = useState(brand);
  const insets = useSafeAreaInsets();
  const count = Number(category !== 'All') + Number(brand !== 'All brands');
  const options = tab === 'Category' ? ['All', ...categories] : ['All brands', ...brands];
  return <View style={{ gap: 8 }}>
    <View style={styles.toolbar}>
      <Pressable accessibilityRole="button" onPress={() => setSheet('sort')} style={styles.control}>
        <Icon name="swap-vertical-outline" size={18} color={colors.purple}/><Text style={[s.text, { flexShrink: 1 }]}>{sort === 'default' ? 'Sort by' : sorts.find(item => item.value === sort)?.label}</Text><Icon name="chevron-down" size={14}/>
      </Pressable>
      <View style={{ width: 1, backgroundColor: colors.line }}/>
      <Pressable accessibilityRole="button" onPress={() => { setDraftCategory(category); setDraftBrand(brand); setSheet('filters'); }} style={styles.control}>
        <Icon name="options-outline" size={18} color={colors.purple}/><Text style={s.text}>Filters{count ? ` (${count})` : ''}</Text><Icon name="chevron-down" size={14}/>
      </Pressable>
    </View>
    <Modal visible={sheet !== null} transparent animationType="slide" onRequestClose={() => setSheet(null)}>
      <View style={styles.overlay}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close filters" style={StyleSheet.absoluteFill} onPress={() => setSheet(null)}/>
        <View accessibilityViewIsModal style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16), maxHeight: '85%' }]}>
          <View style={[s.between, { paddingHorizontal: 18, paddingVertical: 12 }]}><Text style={s.heading}>{sheet === 'sort' ? 'Sort by' : 'Filters'}</Text><IconButton name="close" label="Close" onPress={() => setSheet(null)}/></View>
          {sheet === 'sort' ? <ScrollView contentContainerStyle={{ paddingHorizontal: 18 }}>
            {sorts.map(item => <Pressable key={item.value} accessibilityRole="radio" accessibilityState={{ checked: sort === item.value }} onPress={() => { onSort(item.value); setSheet(null); }} style={styles.option}><Text style={[s.text, { flex: 1 }]}>{item.label}</Text><Icon name={sort === item.value ? 'radio-button-on' : 'radio-button-off'} color={sort === item.value ? colors.purple : colors.muted}/></Pressable>)}
          </ScrollView> : <>
            <View style={{ flexDirection: 'row', height: 300, borderTopWidth: 1, borderColor: colors.line }}>
              <View style={{ width: 108, backgroundColor: colors.lavenderLight }}>
                {(['Category', 'Brand'] as const).map(value => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: tab === value }} onPress={() => setTab(value)} style={{ padding: 16, borderLeftWidth: 3, borderColor: tab === value ? colors.purple : 'transparent', backgroundColor: tab === value ? colors.surface : 'transparent' }}><Text style={[s.text, { color: tab === value ? colors.purple : colors.muted }]}>{value}</Text></Pressable>)}
              </View>
              <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16 }}>
                {options.map(value => { const checked = value === (tab === 'Category' ? draftCategory : draftBrand); return <Pressable key={value} accessibilityRole="radio" accessibilityState={{ checked }} onPress={() => tab === 'Category' ? setDraftCategory(value) : setDraftBrand(value)} style={styles.option}><Text style={[s.text, { flex: 1 }]}>{value === 'All' ? 'All Categories' : tab === 'Category' ? categoryLabel(value) : value}</Text><Icon name={checked ? 'radio-button-on' : 'radio-button-off'} size={20} color={checked ? colors.purple : colors.muted}/></Pressable>; })}
              </ScrollView>
            </View>
            <View style={[s.row, { padding: 16, borderTopWidth: 1, borderColor: colors.line }]}>
              <Pressable accessibilityRole="button" onPress={() => { setDraftCategory('All'); setDraftBrand('All brands'); }} style={{ padding: 12 }}><Text style={s.link}>Clear all</Text></Pressable>
              <View style={{ flex: 1 }}><Button label="Apply filters" onPress={() => { onApply(draftCategory, draftBrand); setSheet(null); }}/></View>
            </View>
          </>}
        </View>
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  toolbar: { flexDirection: 'row', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, overflow: 'hidden' },
  control: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12, minHeight: 48 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000066' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' },
  option: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16, minHeight: 52, borderBottomWidth: 1, borderColor: colors.line },
});
