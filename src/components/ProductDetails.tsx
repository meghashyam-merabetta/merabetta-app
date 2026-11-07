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
  onCart: () => void;
  onOffers: () => void;
  onReturns: () => void;
};

export function ProductDetails({ product, variants, wished, quantityControl, suggestions, onWish, onSelectVariant, onAdd, onCart, onOffers, onReturns }: Props) {
  const unavailable = product.available === false;
  const discount = product.mrp > product.price && product.mrp > 0 ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  return <View style={styles.page}>
    <View style={styles.intro}>
      {!!product.brandName && <Text style={styles.brand}>{product.brandName}</Text>}
      <Text accessibilityRole="header" style={styles.title}>{product.name}</Text>
      {!!product.subtitle && product.subtitle !== product.name && <Text style={styles.subtitle}>{product.subtitle}</Text>}
      {!!product.rating && product.rating !== 'Not rated' && <Text style={styles.rating}>★ {product.rating}</Text>}
    </View>

    <ProductGallery key={product.id + JSON.stringify(product.images || [])} product={product} wished={wished} onWish={onWish} />

    <View style={[styles.section, styles.pricing]}>
      <Text style={styles.priceLabel}>PRICE</Text>
      <View style={styles.priceRow}>
        <Text style={styles.price}>{'₹'}{product.price.toLocaleString('en-IN')}</Text>
        {product.mrp > product.price && <Text style={styles.mrp}>M.R.P. <Text style={styles.strike}>{'₹'}{product.mrp.toLocaleString('en-IN')}</Text></Text>}
        {discount > 0 && <View style={styles.discountBadge}><Text style={styles.discount}>{discount}% OFF</Text></View>}
      </View>
      <Text style={styles.caption}>Inclusive of all taxes</Text>
      {product.mrp > product.price && <View style={styles.savingsRow}><Icon name="pricetag-outline" size={16} color={colors.purple} /><Text style={styles.savings}>You save {'₹'}{(product.mrp - product.price).toLocaleString('en-IN', { maximumFractionDigits: 2 })}</Text></View>}
    </View>

    <ProductOptions product={product} variants={variants} onSelect={onSelectVariant} />

    <View style={styles.purchase}>
      <View style={styles.stockRow}><Icon name={unavailable ? 'alert-circle-outline' : 'checkmark-circle'} size={18} color={unavailable ? colors.muted : '#177248'} /><Text style={[styles.stock, unavailable && { color: colors.muted }]}>{unavailable ? 'Currently unavailable' : 'In stock'}</Text></View>
      {!unavailable && <View style={styles.quantityRow}><Text style={styles.quantityLabel}>Quantity</Text>{quantityControl}</View>}
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: unavailable }} disabled={unavailable} onPress={onAdd} style={({ pressed }) => [styles.action, styles.add, unavailable && styles.disabled, pressed && { opacity: 0.8 }]}><Text style={styles.addText}>{unavailable ? 'Out of stock' : 'Add to cart'}</Text></Pressable>
      <Pressable accessibilityRole="button" onPress={onCart} style={({ pressed }) => [styles.action, styles.cart, pressed && { opacity: 0.8 }]}><Text style={styles.cartText}>View cart</Text></Pressable>
    </View>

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
  page: { gap: 12 },
  intro: { gap: 5, paddingHorizontal: 2 },
  brand: { color: colors.purple, fontSize: 13, fontWeight: '700' },
  title: { color: colors.ink, fontSize: 21, lineHeight: 28, fontWeight: '700' },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  rating: { color: '#A65B1F', fontSize: 13, fontWeight: '600' },
  section: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 16, gap: 8 },
  pricing: { gap: 6 },
  priceLabel: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 12, rowGap: 6 },
  discountBadge: { backgroundColor: colors.peach, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  discount: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  price: { color: colors.ink, fontSize: 30, fontWeight: '700' },
  mrp: { color: colors.muted, fontSize: 14 },
  strike: { textDecorationLine: 'line-through' },
  savingsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  savings: { color: colors.purple, fontSize: 13, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  purchase: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: 14, padding: 16, gap: 12 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stock: { color: '#177248', fontSize: 16, fontWeight: '700' },
  quantityRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  quantityLabel: { ...s.text, fontWeight: '600' },
  action: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  add: { backgroundColor: colors.orange },
  addText: { color: colors.onOrange, fontSize: 15, fontWeight: '700' },
  cart: { borderWidth: 1, borderColor: colors.purple, backgroundColor: colors.surface },
  cartText: { color: colors.purple, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  linkText: { flex: 1, gap: 2 },
  linkTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.line },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  description: { color: colors.ink, fontSize: 14, lineHeight: 23 },
});
