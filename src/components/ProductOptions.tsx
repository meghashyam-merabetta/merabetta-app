import { ResponsiveText as Text } from './ResponsiveText';
import React from 'react';
import { Pressable, View } from 'react-native';
import type { Product } from '../data/types';
import { colors, s } from '../theme';
import { productDetails } from '../services/product-details';
import { Card } from './ui';

export function ProductOptions({ product, variants, onSelect }: { product: Product; variants: Product[]; onSelect: (id: string) => void }) {
  const details = productDetails(product);
  if (!product.variantName && !details.length && variants.length < 2) return null;
  return <Card>
    <Text accessibilityRole="header" style={s.heading}>Product details</Text>
    {variants.length > 1 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {variants.map(variant => <Pressable key={variant.id} accessibilityRole="button" accessibilityState={{ selected: variant.id === product.id }} onPress={() => onSelect(variant.id)}
        style={{ paddingHorizontal: 12, paddingVertical: 8, minHeight: 44, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: variant.id === product.id ? colors.purple : colors.line, backgroundColor: variant.id === product.id ? colors.lavenderLight : colors.surface }}>
        <Text style={[s.text, { color: variant.id === product.id ? colors.purple : colors.ink, fontWeight: '600' }]}>{variant.variantName || variant.name}</Text>
        {variant.available === false && <Text style={s.tiny}>Out of stock</Text>}
      </Pressable>)}
    </View>}
    {variants.length <= 1 && !!product.variantName && <Text style={s.text}>{product.variantName}</Text>}
    {details.map(({ label, value }, index) => <View key={`${label}-${index}`} style={{ flexDirection: 'row', gap: 10, paddingVertical: 6, borderTopWidth: index ? 1 : 0, borderColor: colors.line }}>
      <Text style={[s.muted, { width: '37%' }]}>{label}</Text><Text selectable style={[s.text, { flex: 1 }]}>{value}</Text>
    </View>)}
  </Card>;
}
