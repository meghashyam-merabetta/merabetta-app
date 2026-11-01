import { ResponsiveText as Text } from './ResponsiveText';
import React, { useEffect, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Product } from '../data/types';
import { asset } from '../services/assets';
import { colors } from '../theme';
import { Icon, IconButton } from './ui';

function Photo({ source, label, thumbnail = false }: { source: string; label: string; thumbnail?: boolean }) {
  const [failed, setFailed] = useState(false);
  return failed ? <View style={styles.unavailable}><Icon name="image-outline" color={colors.muted} size={thumbnail ? 20 : 36} />{!thumbnail && <Text style={styles.hint}>Image unavailable</Text>}</View>
    : <Image source={asset(source)} accessibilityLabel={label} resizeMode="contain" style={styles.photo} onError={() => setFailed(true)} />;
}

export function ProductGallery({ product, wished, onWish }: { product: Product; wished: boolean; onWish: () => void }) {
  const thumbnailStep = 72;
  const images = [...new Set([product.image, ...(product.images || [])].map(image => image.trim()).filter(Boolean))].slice(0, 6);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const pager = useRef<ScrollView>(null);
  const thumbnails = useRef<ScrollView>(null);
  useEffect(() => { pager.current?.scrollTo({ x: index * width, animated: false }); }, [width]);
  useEffect(() => { thumbnails.current?.scrollTo({ x: Math.max(0, index - 1) * thumbnailStep, animated: true }); }, [index, thumbnailStep]);
  const select = (next: number) => {
    const selected = Math.max(0, Math.min(images.length - 1, next));
    setIndex(selected);
    pager.current?.scrollTo({ x: selected * width, animated: true });
  };
  return <View style={styles.gallery}>
    <View style={styles.hero} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <ScrollView ref={pager} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={event => setIndex(Math.max(0, Math.min(images.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))))}>
        {images.map((source, i) => <View key={source} style={{ width, height: Math.max(220, Math.min(440, width * 0.8)), padding: 24 }}><Photo source={source} label={`${product.name}, image ${i + 1} of ${images.length}`} /></View>)}
      </ScrollView>}
      <View style={styles.wishlist}><IconButton name={wished ? 'heart' : 'heart-outline'} label="Toggle wishlist" onPress={onWish} /></View>
      {images.length > 1 && <>
        <View style={styles.previous}><IconButton name="chevron-back" label="Previous product image" onPress={() => select((index - 1 + images.length) % images.length)} /></View>
        <View style={styles.next}><IconButton name="chevron-forward" label="Next product image" onPress={() => select((index + 1) % images.length)} /></View>
        <View style={styles.counter}><Text accessibilityLiveRegion="polite" style={styles.counterText}>{index + 1} / {images.length}</Text></View>
      </>}
    </View>
    {images.length > 1 && <ScrollView ref={thumbnails} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbnails}>
      {images.map((source, i) => <Pressable key={source} accessibilityRole="button" accessibilityLabel={`Show product image ${i + 1}`} accessibilityState={{ selected: index === i }} onPress={() => select(i)}
        style={({ pressed }) => [styles.thumbnail, index === i && styles.selected, pressed && { opacity: 0.7 }]}>
        <Photo source={source} label={`${product.name}, thumbnail ${i + 1}`} thumbnail />
      </Pressable>)}
    </ScrollView>}
  </View>;
}

const styles = StyleSheet.create({
  gallery: { gap: 10 },
  hero: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: colors.line, borderRadius: 24, overflow: 'hidden', minHeight: 270 },
  photo: { width: '100%', height: '100%' },
  wishlist: { position: 'absolute', right: 12, top: 12 },
  previous: { position: 'absolute', left: 4, top: 116 },
  next: { position: 'absolute', right: 4, top: 116 },
  counter: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: colors.purpleDeep, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20 },
  counterText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  thumbnails: { gap: 8, paddingVertical: 2 },
  thumbnail: { width: 64, height: 64, padding: 6, borderWidth: 1, borderColor: colors.line, borderRadius: 12, backgroundColor: '#FFFFFF' },
  selected: { borderWidth: 2, borderColor: colors.purple, backgroundColor: colors.lavenderLight },
  unavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  hint: { color: colors.muted, fontSize: 12 },
});
