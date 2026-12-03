import React, { useEffect, useRef, useState } from 'react';
import { Image, Modal, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { Product } from '../data/types';
import { asset } from '../services/assets';
import { colors, radius } from '../theme';
import { Icon, IconButton } from './ui';

function Photo({ source, label }: { source: string; label: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? <View style={styles.unavailable}><Icon name="image-outline" color={colors.muted} size={36} /><Text allowFontScaling={false} style={styles.hint}>Image unavailable</Text></View>
    : <Image source={asset(source)} accessibilityLabel={label} resizeMode="contain" style={styles.photo} onError={() => setFailed(true)} />;
}

export function ProductGallery({ product, wished, onWish, compact = false }: { product: Product; wished: boolean; onWish: () => void; compact?: boolean }) {
  const images = [...new Set([product.image, ...(product.images || [])].map(image => image.trim()).filter(Boolean))].slice(0, 6);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const pager = useRef<ScrollView>(null);
  useEffect(() => { pager.current?.scrollTo({ x: index * width, animated: false }); }, [width]);
  const select = (next: number) => {
    const selected = Math.max(0, Math.min(images.length - 1, next));
    setIndex(selected);
    pager.current?.scrollTo({ x: selected * width, animated: true });
  };
  return <View style={styles.gallery}>
    <View style={[styles.hero, compact && styles.compactHero]} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && <ScrollView ref={pager} style={styles.imagePager} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={event => setIndex(Math.max(0, Math.min(images.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))))}>
        {images.map((source, i) => <View key={source} style={{ width, height: compact ? Math.max(164, Math.min(208, width * 1.08)) : Math.max(260, Math.min(440, width * 0.88)), alignItems: 'center', justifyContent: 'center' }}><Pressable accessibilityRole="button" accessibilityLabel={`View full screen image ${i + 1} for ${product.name}`} onPress={() => { setIndex(i); setZoomOpen(true); }} style={styles.imageTap}><Photo source={source} label={`${product.name}, image ${i + 1} of ${images.length}`} /></Pressable></View>)}
      </ScrollView>}
      <View style={styles.wishlist}><IconButton name={wished ? 'heart' : 'heart-outline'} label="Toggle wishlist" onPress={onWish} /></View>
      {images.length > 0 && <>
        {compact && images.length > 1 && <View style={[styles.previous, styles.compactArrow]}><IconButton compact name="chevron-back" label="Previous product image" onPress={() => select((index - 1 + images.length) % images.length)} /></View>}
        {compact && images.length > 1 && <View style={[styles.next, styles.compactArrow]}><IconButton compact name="chevron-forward" label="Next product image" onPress={() => select((index + 1) % images.length)} /></View>}
        <View style={styles.counter}><Text allowFontScaling={false} accessibilityLiveRegion="polite" style={styles.counterText}>{index + 1} / {images.length}</Text></View>
      </>}
    </View>
    <Modal visible={zoomOpen} animationType="fade" onRequestClose={() => setZoomOpen(false)}>
      <View style={styles.zoomScreen}>
        <Pressable accessibilityRole="button" accessibilityLabel="Close full screen image" onPress={() => setZoomOpen(false)} style={styles.zoomClose}><IconButton name="close" label="Close image" onPress={() => setZoomOpen(false)} /></Pressable>
        <ScrollView key={`zoom-${index}`} horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentOffset={{ x: index * Math.max(screenWidth, 1), y: 0 }} onMomentumScrollEnd={event => setIndex(Math.max(0, Math.min(images.length - 1, Math.round(event.nativeEvent.contentOffset.x / Math.max(screenWidth, 1)))))}>
          {images.map((source, i) => <Pressable accessibilityRole="button" accessibilityLabel={`Close full screen image ${i + 1}`} onPress={() => setZoomOpen(false)} key={source} style={{ width: Math.max(screenWidth, 1), height: screenHeight, alignItems: 'center', justifyContent: 'center' }}><Image source={asset(source)} accessibilityLabel={`${product.name}, full-screen image ${i + 1}`} resizeMode="contain" style={{ width: '100%', height: '82%' }} /></Pressable>)}
        </ScrollView>
        {images.length > 1 && <Text allowFontScaling={false} style={styles.zoomCounter}>{index + 1} / {images.length}</Text>}
      </View>
    </Modal>
  </View>;
}

const styles = StyleSheet.create({
  gallery: { gap: 0 },
  hero: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5D3EE', borderRadius: 22, overflow: 'hidden', minHeight: 220, justifyContent: 'center' },
  compactHero: { minHeight: 184 },
  imagePager: { flexGrow: 0 },
  imageTap: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', padding: 20 },
  photo: { width: '100%', height: '100%', alignSelf: 'center' },
  wishlist: { position: 'absolute', right: 5, top: 5, backgroundColor: 'rgba(255,255,255,0.78)', borderRadius: 20 },
  compactArrow: { top: '50%', transform: [{ translateY: -18 }], backgroundColor: 'rgba(255,255,255,0.78)', borderRadius: 18 },
  previous: { position: 'absolute', left: 4, top: '50%', transform: [{ translateY: -22 }] },
  next: { position: 'absolute', right: 4, top: '50%', transform: [{ translateY: -22 }] },
  counter: { position: 'absolute', bottom: 10, alignSelf: 'center', backgroundColor: colors.purpleDeep, paddingHorizontal: 11, paddingVertical: 5, borderRadius: 20 },
  counterText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  unavailable: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  hint: { color: colors.muted, fontSize: 12 },
  zoomScreen: { flex: 1, backgroundColor: '#13091A', justifyContent: 'center' },
  zoomClose: { position: 'absolute', top: 46, right: 16, zIndex: 2 },
  zoomCounter: { position: 'absolute', bottom: 36, alignSelf: 'center', color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
});
