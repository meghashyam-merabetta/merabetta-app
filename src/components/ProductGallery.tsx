import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useRef, useState } from 'react';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import type { Product } from '../data/types';
import { asset } from '../services/assets';
import { colors, radius } from '../theme';
import { Icon, IconButton } from './ui';

function Photo({ source, label }: { source: string; label: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <View style={styles.unavailable}><Icon name="image-outline" color={colors.muted} size={36} /><Text style={styles.hint}>Image unavailable</Text></View>
    : <Image source={asset(source)} accessibilityLabel={label} resizeMode="contain" style={styles.photo} onError={() => setFailed(true)} />;
}

export function ProductGallery({ product, wished, onWish }: { product: Product; wished: boolean; onWish: () => void }) {
  const images = [...new Set([product.image, ...(product.images || [])].map(image => image.trim()).filter(Boolean))].slice(0, 6);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const pager = useRef<ScrollView>(null);
  useEffect(() => { pager.current?.scrollTo({ x: index * width, animated: false }); }, [width]);
  const select = (next: number) => {
    const selected = Math.max(0, Math.min(images.length - 1, next));
    setIndex(selected);
    pager.current?.scrollTo({ x: selected * width, animated: true });
  };
  return <View style={styles.gallery}>
    <View style={styles.hero} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={event => setIndex(Math.max(0, Math.min(images.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))))}>
        {images.map((source, i) => <View key={source} style={{ width, height: Math.max(270, Math.min(600, width)) }}><Photo source={source} label={`${product.name}, image ${i + 1} of ${images.length}`} /></View>)}
      </ScrollView>}
      <View style={styles.wishlist}><IconButton name={wished ? 'heart' : 'heart-outline'} label="Toggle wishlist" onPress={onWish} /></View>
      {images.length > 1 && <>
        <View style={styles.previous}><IconButton name="chevron-back" label="Previous product image" onPress={() => select((index - 1 + images.length) % images.length)} /></View>
        <View style={styles.next}><IconButton name="chevron-forward" label="Next product image" onPress={() => select((index + 1) % images.length)} /></View>
        <View style={styles.counter}><Text accessibilityLiveRegion="polite" style={styles.counterText}>{index + 1} / {images.length}</Text></View>
      </>}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  gallery: { gap: 10 },
  hero: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: radius.card, overflow: 'hidden', minHeight: 270 },
  photo: { width: '100%', height: '100%' },
  wishlist: { position: 'absolute', right: 12, top: 12 },
  previous: { position: 'absolute', left: 4, top: 116 },
  next: { position: 'absolute', right: 4, top: 116 },
  counter: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: colors.purpleDeep, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20 },
  counterText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  unavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  hint: { color: colors.muted, fontSize: 12 },
});
