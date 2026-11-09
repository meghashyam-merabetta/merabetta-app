import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ResponsiveText as Text } from './ResponsiveText';
import type { Product } from '../data/types';
import { colors, s } from '../theme';
import { Icon } from './ui';
import { ProductGallery } from './ProductGallery';
import { ProductOptions } from './ProductOptions';

type Props = {
  product: Product;
  variants: Product[];
  wished: boolean;
  quantityControl: React.ReactNode;
  suggestions?: React.ReactNode;
  onWish: () => void;
  onSelectVariant: (id: string) => void;
  onAdd: () => void;
  onOffers: () => void;
  onReturns: () => void;
};

export function ProductDetails({ product, variants, wished, quantityControl, suggestions, onWish, onSelectVariant, onAdd, onOffers, onReturns }: Props) {
  const unavailable = product.available === false;
  const discount = product.mrp > product.price && product.mrp > 0 ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  return <View style={styles.page}>
    <View style={styles.intro}>
      {!!product.brandName && <Text style={styles.brand}>{product.brandName}</Text>}
      <Text accessibilityRole="header" numberOfLines={4} style={styles.title}>{product.name}</Text>
      {!!product.subtitle && product.subtitle !== product.name && <Text numberOfLines={1} style={styles.subtitle}>{product.subtitle}</Text>}
      {!!product.rating && product.rating !== 'Not rated' && <Text style={styles.rating}>★ {product.rating}</Text>}
    </View>

    <ProductGallery key={product.id + JSON.stringify(product.images || [])} product={product} wished={wished} onWish={onWish} />

    <View style={[styles.section, styles.pricing]}>
      <View style={styles.pricingHeader}>
        <View style={styles.priceInfo}>
          {discount > 0 ? <View style={styles.discountBadge}><Text style={styles.discount}>{discount}% OFF ({'\u20B9'}{(product.mrp - product.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })})</Text></View> : <Text style={styles.priceLabel}>BEST PRICE</Text>}
          <View style={styles.priceRow}>
            <Text style={styles.price}>{'\u20B9'}{product.price.toLocaleString('en-IN')}</Text>
            {product.mrp > product.price && <Text style={styles.mrp}>M.R.P. <Text style={styles.strike}>{'\u20B9'}{product.mrp.toLocaleString('en-IN')}</Text></Text>}
          </View>
          <Text style={styles.caption}>Inclusive of all taxes</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={unavailable ? "Out of stock" : "Add to cart"} accessibilityState={{ disabled: unavailable }} disabled={unavailable} onPress={onAdd} style={({ pressed }) => [styles.cartButton, styles.cartExpanded, unavailable && { opacity: 0.5 }, pressed && { opacity: 0.8 }]}><Icon name="cart-outline" size={24} color={colors.onOrange} /><Text style={styles.addText}>{unavailable ? 'Out of stock' : 'Add to cart'}</Text></Pressable>
      </View>
      <View style={styles.purchase}>
        <View style={styles.quantityRow}>
          <View style={styles.stockRow}><Icon name={unavailable ? 'alert-circle-outline' : 'checkmark-circle'} size={16} color={unavailable ? colors.muted : '#177248'} /><Text style={[styles.stock, unavailable && { color: colors.muted }]}>{unavailable ? 'Currently unavailable' : 'In stock'}</Text></View>
          {!unavailable && <View style={styles.quantityControl}><Text style={styles.quantityLabel}>Qty</Text>{quantityControl}</View>}
        </View>
      </View>
    </View>

    <ProductOptions product={product} variants={variants} onSelect={onSelectVariant} />



    <View style={styles.section}>
      <Pressable accessibilityRole="button" onPress={onOffers} style={styles.linkRow}><Icon name="pricetag-outline" size={19} color={colors.purple} /><View style={styles.linkText}><Text style={styles.linkTitle}>Offers & coupons</Text><Text style={styles.caption}>Explore available savings</Text></View><Icon name="chevron-forward" size={18} color={colors.muted} /></Pressable>
      <View style={styles.divider} />
      <Pressable accessibilityRole="button" onPress={onReturns} style={styles.linkRow}><Icon name="cube-outline" size={19} color={colors.purple} /><View style={styles.linkText}><Text style={styles.linkTitle}>Delivery & returns</Text><Text style={styles.caption}>View our return and refund policy</Text></View><Icon name="chevron-forward" size={18} color={colors.muted} /></Pressable>
    </View>

    {!!(product.description || product.subtitle) && <View style={styles.section}><Text accessibilityRole="header" style={styles.sectionTitle}>About this product</Text><Text selectable style={styles.description}>{product.description || product.subtitle}</Text></View>}
    {suggestions}
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: 8 },
  intro: { gap: 3, paddingHorizontal: 2 },
  brand: { color: colors.purple, fontSize: 13, fontWeight: '700' },
  title: { color: colors.ink, fontSize: 14, lineHeight: 19, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  rating: { color: '#A65B1F', fontSize: 13, fontWeight: '600' },
  section: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  pricing: { gap: 8, padding: 12, borderRadius: 18 },
  pricingHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  priceInfo: { flex: 1, gap: 5 },
  cartButton: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.orange, alignItems: 'center', justifyContent: 'center' },
  cartExpanded: { width: undefined, paddingHorizontal: 14, flexDirection: 'row', gap: 6 },
  priceLabel: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6, rowGap: 2 },
  mrpColumn: { alignItems: 'flex-start', gap: 3, flexShrink: 1 },
  discountBadge: { alignSelf: 'flex-start', backgroundColor: colors.peach, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  discount: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  price: { color: colors.ink, fontSize: 20, fontWeight: '700' },
  mrp: { color: colors.muted, fontSize: 11 },
  strike: { textDecorationLine: 'line-through' },
  savingsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  savings: { color: colors.purple, fontSize: 13, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  purchase: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 8, gap: 8 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stock: { color: '#177248', fontSize: 13, fontWeight: '700' },
  quantityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  quantityControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quantityLabel: { ...s.text, fontWeight: '600' },
  action: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  add: { backgroundColor: colors.orange },
  addText: { color: colors.onOrange, fontSize: 15, fontWeight: '700' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  linkText: { flex: 1, gap: 2 },
  linkTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.line },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  description: { color: colors.ink, fontSize: 14, lineHeight: 23 },
});
