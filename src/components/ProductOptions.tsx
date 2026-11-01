import { ResponsiveText as Text } from './ResponsiveText';
import React from 'react';
import { Pressable, View } from 'react-native';
import type { Product } from '../data/types';
import { colors, s } from '../theme';
import { Card, Icon } from './ui';

export function ProductOptions({ product, variants, onSelect }: { product: Product; variants: Product[]; onSelect: (id: string) => void }) {
  const attributes = product.attributes || {};
  const details = [
    ['Size', attributes.size],
    ['Fit / measurements', attributes.source_attributes],
    ['Colour', attributes.color || attributes.colour],
    ['Pack size', attributes.pack_size || attributes.pack_quantity],
    ['Material', attributes.material],
  ].filter(([, value]) => (typeof value === 'string' && value.trim()) || typeof value === 'number');
  if (!product.variantName && !details.length && variants.length < 2) return null;
  return <Card>
    <Text style={s.heading}>Size & variant</Text>
    {variants.length > 1 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {variants.map(variant => <Pressable key={variant.id} accessibilityRole="button" accessibilityState={{ selected: variant.id === product.id }} onPress={() => onSelect(variant.id)}
        style={{ paddingHorizontal: 14, paddingVertical: 12, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: variant.id === product.id ? colors.purple : colors.line, backgroundColor: variant.id === product.id ? colors.lavenderLight : colors.surface }}>
        <Text style={[s.text, { color: variant.id === product.id ? colors.purple : colors.ink, fontWeight: '600' }]}>{variant.variantName || variant.sku || variant.name}</Text>
        {variant.available === false && <Text style={s.tiny}>Out of stock</Text>}
      </Pressable>)}
    </View> : !!product.variantName && <View style={[s.row, { backgroundColor: colors.lavenderLight, padding: 12, borderRadius: 12 }]}>
      <Icon name="checkmark-circle" size={18} color={colors.purple} /><Text style={[s.text, { color: colors.purple, fontWeight: '600', flex: 1 }]}>{product.variantName}</Text>
    </View>}
    {details.map(([label, value]) => <View key={String(label)} style={{ gap: 4, paddingTop: 8 }}><Text style={s.tiny}>{String(label)}</Text><Text style={[s.text, { lineHeight: 23 }]}>{String(value)}</Text></View>)}
  </Card>;
}
