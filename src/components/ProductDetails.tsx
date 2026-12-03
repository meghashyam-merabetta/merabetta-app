import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { Product } from '../data/types';
import { colors, radius, s, spacing } from '../theme';
import { Icon } from './ui';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Defs, LinearGradient as SvgGradient, Path, Stop } from 'react-native-svg';
import { ProductGallery } from './ProductGallery';
import { ProductOptions } from './ProductOptions';
import { ActiveCoupons } from './ActiveCoupons';
import { usePageBanner } from '../services/banners';
import { CampaignBanner } from './CampaignBanner';

type Props = {
  scrollRef?: React.RefObject<ScrollView | null>;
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

export function ProductDetails({ product, variants, wished, quantityControl, suggestions, onWish, onSelectVariant, onAdd, onOffers, onReturns, scrollRef }: Props) {
  const [section, setSection] = useState<'overview' | 'details' | 'offers' | 'delivery'>('overview');
  const aboutRef = useRef<View>(null);
  const detailsRef = useRef<View>(null);
  const offersRef = useRef<View>(null);
  const deliveryRef = useRef<View>(null);
  const offersBanner = usePageBanner('product-details');
  const jumpTo = (next: typeof section, target: React.RefObject<View | null>) => {
    setSection(next);
    requestAnimationFrame(() => requestAnimationFrame(() => target.current?.measure((_x, _y, _width, _height, _pageX, pageY) => {
      const scroll = scrollRef?.current;
      if (!scroll) return;
      const currentOffset = (scrollRef as any).currentOffset?.() ?? 0;
      const desired = currentOffset + pageY - 120;
      scroll.scrollTo({ y: Math.max(0, desired), animated: true });
    })));
  };
  const unavailable = product.available === false;
  const discount = product.mrp > product.price && product.mrp > 0 ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  return <View style={styles.page}>
    <View style={styles.productIntro}>
      <View style={styles.intro}>
        {!!product.brandName && <Text allowFontScaling={false} style={styles.brand}>{product.brandName}</Text>}
        <Text allowFontScaling={false} accessibilityRole="header" style={styles.title}>{product.name}</Text>
        {!!product.subtitle && product.subtitle !== product.name && <Text allowFontScaling={false} style={styles.subtitle}>{product.subtitle}</Text>}
        {!!product.rating && product.rating !== 'Not rated' && <Text allowFontScaling={false} style={styles.rating}>{'\u2605'} {product.rating}</Text>}
      </View>
      <ProductGallery key={product.id + JSON.stringify(product.images || [])} product={product} wished={wished} onWish={onWish} />
    </View>
    <View style={[styles.section, styles.pricing]}>
      <View style={styles.pricingHeader}>
        {product.mrp > product.price && <View style={styles.mrpBlock}>
          <View style={styles.mrpBackground} />
          <View style={styles.mrpText}><Text allowFontScaling={false} style={styles.mrpLabel}>MRP</Text><View><Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.mrpValue}>{'\u20B9'}{product.mrp.toLocaleString('en-IN')}</Text><View style={styles.mrpStrike} /></View></View>
          {discount > 0 && <View style={styles.discountBadge}>
            <Svg width="100%" height="100%" viewBox="0 0 100 110" style={StyleSheet.absoluteFill}>
              <Defs><SvgGradient id="discountFill" x1="0" y1="0" x2="1" y2="1"><Stop offset="0" stopColor="#9B00A7" /><Stop offset="1" stopColor="#50006E" /></SvgGradient></Defs>
              <Path d="M71 17 L72 5 M80 19 L88 10 M84 25 L96 22" stroke="#FF7800" strokeWidth="4" strokeLinecap="round" />
              <Path d="M50 17 C57 17 60 14 66 18 C72 21 73 26 79 29 C85 32 88 37 87 44 C86 50 91 53 90 60 C89 67 85 70 84 76 C83 83 79 87 72 88 C66 89 63 94 56 95 C50 96 46 93 40 95 C33 97 28 94 25 89 C21 84 16 83 13 77 C10 71 12 66 9 60 C6 54 8 48 11 43 C14 38 13 32 18 28 C22 24 28 25 33 21 C38 17 43 18 50 17 Z" fill="url(#discountFill)" stroke="#FFFFFF" strokeWidth="2.5" />
            </Svg>
            <Text allowFontScaling={false} style={styles.discount}>{discount}%{'\n'}OFF</Text>
          </View>}
        </View>}
        <View style={styles.priceInfo}><Text allowFontScaling={false} style={styles.priceLabel}>Selling Price</Text><Text allowFontScaling={false} numberOfLines={1} adjustsFontSizeToFit style={styles.price}>{'\u20B9'}{product.price.toLocaleString('en-IN')}</Text><View style={styles.taxCaption}><Text allowFontScaling={false} style={styles.taxText}>Inclusive of all taxes</Text><Icon name="information-circle-outline" size={15} color={colors.ink} /></View></View>
      </View>
      <View style={styles.purchase}>
        {unavailable && <View style={styles.stockRow}><Icon name="alert-circle-outline" size={20} color={colors.muted} /><Text allowFontScaling={false} style={[styles.stock, { color: colors.muted }]}>Currently unavailable</Text></View>}
        <View style={styles.quantityRow}>
        {!unavailable && <View style={styles.quantityControl}><Text allowFontScaling={false} style={styles.quantityLabel}>Qty</Text>{quantityControl}</View>}
      <Pressable accessibilityRole="button" accessibilityLabel={unavailable ? 'Out of stock' : 'Add to cart'} accessibilityState={{ disabled: unavailable }} disabled={unavailable} onPress={onAdd} style={({ pressed }) => [styles.cartAction, unavailable && { opacity: 0.5 }, pressed && { opacity: 0.8 }]}><LinearGradient colors={['#FF9C00', '#FF5800']} style={styles.cartButton}><Icon name="cart-outline" size={26} color={colors.onOrange} /><Text allowFontScaling={false} style={styles.addText}>{unavailable ? 'Out of stock' : 'Add to Cart'}</Text></LinearGradient></Pressable>
      </View></View>
    </View>

    <View style={styles.stickyTabs}>
    <View style={styles.detailTabs}>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: section === 'overview' }} onPress={() => jumpTo('overview', aboutRef)} style={[styles.detailTab, section === 'overview' && styles.detailTabActive]}><Icon name="information-circle-outline" size={17} color={section === 'overview' ? '#FFFFFF' : colors.purple} /><Text allowFontScaling={false} style={[styles.detailTabText, section === 'overview' && styles.detailTabActiveText]}>Overview</Text></Pressable>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: section === 'details' }} onPress={() => jumpTo('details', detailsRef)} style={[styles.detailTab, section === 'details' && styles.detailTabActive]}><Icon name="list-outline" size={17} color={section === 'details' ? '#FFFFFF' : colors.purple} /><Text allowFontScaling={false} style={[styles.detailTabText, section === 'details' && styles.detailTabActiveText]}>Product details</Text></Pressable>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: section === 'offers' }} onPress={() => jumpTo('offers', offersRef)} style={[styles.detailTab, section === 'offers' && styles.detailTabActive]}><Icon name="pricetag-outline" size={17} color={section === 'offers' ? '#FFFFFF' : colors.purple} /><Text allowFontScaling={false} style={[styles.detailTabText, section === 'offers' && styles.detailTabActiveText]}>Offers</Text></Pressable>
      <Pressable accessibilityRole="tab" accessibilityState={{ selected: section === 'delivery' }} onPress={() => jumpTo('delivery', deliveryRef)} style={[styles.detailTab, section === 'delivery' && styles.detailTabActive]}><Icon name="cube-outline" size={15} color={section === 'delivery' ? '#FFFFFF' : colors.purple} /><Text allowFontScaling={false} numberOfLines={1} style={[styles.detailTabText, section === 'delivery' && styles.detailTabActiveText]}>Delivery & returns</Text></Pressable>
    </View>
    </View>

    <View ref={aboutRef} collapsable={false} style={styles.section}><Text allowFontScaling={false} accessibilityRole="header" style={styles.sectionTitle}>About this product</Text><View style={styles.sectionRule} /><Text allowFontScaling={false} selectable style={styles.description}>{product.description || product.subtitle || 'Product overview'}</Text></View>
    <View ref={detailsRef} collapsable={false}><ProductOptions product={product} variants={variants} onSelect={onSelectVariant} /></View>
    <View ref={offersRef} collapsable={false} style={{ gap: 12 }}>
      <View style={styles.section}><Text allowFontScaling={false} accessibilityRole="header" style={styles.sectionTitle}>Offers & coupons</Text><Text allowFontScaling={false} style={styles.description}>Check available savings for your order.</Text></View>
      {offersBanner ? <CampaignBanner bannerKey="product-details" variant="essentials" action="View available offers" onPress={onOffers} /> : null}
      <ActiveCoupons />
    </View>
    <View ref={deliveryRef} collapsable={false} style={styles.section}>
      <Text allowFontScaling={false} accessibilityRole="header" style={styles.sectionTitle}>Delivery & returns</Text>
      <Text allowFontScaling={false} style={styles.description}>Delivery options depend on your address and product availability. Eligible items can be returned according to the return policy.</Text>
      <Pressable accessibilityRole="button" onPress={onReturns} style={styles.linkRow}><Icon name="cube-outline" color={colors.purple} /><View style={styles.linkText}><Text allowFontScaling={false} style={styles.linkTitle}>View return policy</Text><Text allowFontScaling={false} style={styles.caption}>See return and refund terms</Text></View><Icon name="chevron-forward" color={colors.purple} /></Pressable>
    </View>
    {suggestions}
  </View>;
}

const styles = StyleSheet.create({
  page: { gap: spacing.section },
  productIntro: { gap: 10 },
  productIntroSide: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  productIntroCard: { padding: 12, borderRadius: 22, backgroundColor: 'transparent', borderWidth: 0, shadowColor: 'transparent', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0, shadowRadius: 0, elevation: 0 },
  gallerySide: { minWidth: 0, flexShrink: 0 },
  introSide: { flex: 1, minWidth: 0, alignSelf: 'stretch', justifyContent: 'center' },
  introBelow: { alignItems: 'center', paddingHorizontal: 10 },
  trustStrip: { flexDirection: 'row', backgroundColor: '#F4EAF9', borderRadius: 16, paddingVertical: 11, borderWidth: 1, borderColor: '#FFFFFF' },
  trustItem: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 3 },
  trustBorder: { borderLeftWidth: 1, borderLeftColor: '#DECBEA' },
  trustText: { fontSize: 9, lineHeight: 12, color: colors.ink, fontWeight: '700', flexShrink: 1 },
  stickyTabs: { zIndex: 20, backgroundColor: '#F8F0FC', paddingVertical: 3 },
  detailTabs: { flexDirection: 'row', gap: 2, padding: 4, backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: colors.line, width: '100%' },
  detailTab: { flex: 1, minWidth: 0, flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, minHeight: 48, paddingHorizontal: 2, borderRadius: 13 },
  detailTabActive: { backgroundColor: colors.purple },
  detailTabText: { color: colors.ink, fontSize: 9, lineHeight: 12, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  detailTabActiveText: { color: '#FFFFFF' },
  sectionRule: { width: 32, height: 3, borderRadius: 3, backgroundColor: colors.purple },
  intro: { gap: 5, paddingHorizontal: 2 },
  brand: { color: colors.purple, fontSize: 16, fontWeight: '800' },
  title: { color: colors.ink, fontSize: 15, lineHeight: 20, fontWeight: '800' },
  subtitle: { color: colors.muted, fontSize: 13, lineHeight: 18 },
  rating: { color: '#A65B1F', fontSize: 13, fontWeight: '600' },
  section: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, borderRadius: radius.card, padding: spacing.card, gap: spacing.item, shadowColor: colors.purpleDeep, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 8, elevation: 2 },
  hiddenSection: { display: 'none' },
  pricing: { gap: 10, padding: 12, borderRadius: 22, backgroundColor: '#FFF9FF' },
  pricingHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 82 },
  mrpBlock: { flex: 1.25, minWidth: 0, height: 80, flexDirection: 'row', alignItems: 'center' },
  mrpBackground: { position: 'absolute', left: 0, right: '29%', top: 16, bottom: 7, backgroundColor: '#F2E2F8', borderRadius: 24, transform: [{ skewX: '-10deg' }] },
  mrpText: { flex: 1, minWidth: 0, paddingLeft: 12 },
  mrpLabel: { color: '#746875', fontSize: 13, fontWeight: '700' },
  mrpValue: { color: '#817680', fontSize: 23, fontWeight: '800', includeFontPadding: false },
  mrpStrike: { position: 'absolute', height: 2, backgroundColor: '#F45D2E', left: -2, right: -1, top: '52%', transform: [{ rotate: '-16deg' }] },
  taxCaption: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F2E3F8', borderRadius: 12, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-start' },
  taxText: { color: colors.ink, fontSize: 10, fontWeight: '600' },
  priceInfo: { flex: 1, minWidth: 0, gap: 1, borderLeftWidth: 1, borderLeftColor: '#E4D2EB', paddingLeft: 12 },
  cartAction: { flex: 1, minWidth: 0 },
  cartButton: { minHeight: 50, borderRadius: 28, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center' },
  cartExpanded: { paddingHorizontal: 14, flexDirection: 'row', gap: 6 },
  priceLabel: { color: colors.purple, fontSize: 12, fontWeight: '700' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 6, rowGap: 2 },
  mrpColumn: { alignItems: 'flex-start', gap: 3, flexShrink: 1 },
  discountBadge: { width: 62, height: 76, alignItems: 'center', justifyContent: 'center', marginLeft: -2, shadowColor: colors.purple, shadowOpacity: 0.35, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  discount: { color: '#FFFFFF', fontSize: 15, lineHeight: 17, fontWeight: '900', textAlign: 'center', marginTop: 8, includeFontPadding: false },
  price: { color: '#690079', fontSize: 31, lineHeight: 36, fontWeight: '900', includeFontPadding: false },
  mrp: { color: colors.muted, fontSize: 11 },
  strike: { textDecorationLine: 'line-through' },
  savingsRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 },
  savings: { color: colors.purple, fontSize: 13, fontWeight: '700' },
  caption: { color: colors.muted, fontSize: 12, lineHeight: 18 },
  purchase: { borderTopWidth: 1, borderColor: colors.line, paddingTop: 8, gap: 8 },
  stockRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stock: { color: '#177248', fontSize: 13, fontWeight: '700' },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  quantityControl: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quantityLabel: { ...s.text, fontWeight: '600' },
  action: { minHeight: 48, paddingHorizontal: 16, paddingVertical: 10, justifyContent: 'center', alignItems: 'center', borderRadius: 24 },
  add: { backgroundColor: colors.orange },
  addText: { color: colors.onOrange, fontSize: 16, fontWeight: '800' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48 },
  linkText: { flex: 1, gap: 2 },
  linkTitle: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  divider: { height: 1, backgroundColor: colors.line },
  sectionTitle: { ...s.heading },
  description: { ...s.text },
});
