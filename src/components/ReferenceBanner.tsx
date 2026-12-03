import React, { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { ResponsiveText as Text } from './ResponsiveText';
import Ionicons from '@expo/vector-icons/Ionicons';
// Display only the supplied artwork region. Navigation and the rest of the
// screen remain native, interactive components with live catalogue data.
const artwork = {
  home: { source: require('../../assets/images/reference-home.jpeg'), width: 738, height: 1600, x: 24, y: 285, cropWidth: 690, cropHeight: 276 },
  labs: { source: require('../../assets/images/reference-labs.jpeg'), width: 1024, height: 1536, x: 35, y: 215, cropWidth: 954, cropHeight: 290 },
  tests: { source: require('../../assets/images/reference-tests.jpeg'), width: 1024, height: 1536, x: 28, y: 254, cropWidth: 966, cropHeight: 338 },
};
export function ReferenceCategoryArt({ index, fit = 'cover' }: { index: number; fit?: 'cover' | 'contain' }) {
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const x = [26, 205, 382, 557, 26, 205, 382][index] || 26;
  const y = index < 4 ? 738 : 880;
  const cropHeight = index < 4 ? 72 : 64;
  const scale = fit === 'contain' ? Math.min(frame.width / 160, frame.height / cropHeight) : Math.max(frame.width / 160, frame.height / cropHeight);
  return <View onLayout={event => setFrame({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>{frame.width > 0 && <View style={{ position: 'absolute', width: 160 * scale, height: cropHeight * scale, left: (frame.width - 160 * scale) / 2, top: (frame.height - cropHeight * scale) / 2, overflow: 'hidden' }}><Image source={artwork.home.source} resizeMode="stretch" style={{ position: 'absolute', width: 738 * scale, height: 1600 * scale, left: -x * scale, top: -y * scale }} /></View>}</View>;
}
export function ReferenceExploreArt({ index }: { index: number }) {
  const [frame, setFrame] = useState({ width: 0, height: 0 });
  const scale = Math.max(frame.width / 213, frame.height / 95);
  return <View onLayout={event => setFrame({ width: event.nativeEvent.layout.width, height: event.nativeEvent.layout.height })} style={{ width: '100%', height: '100%', overflow: 'hidden' }}>{frame.width > 0 && <Image source={artwork.home.source} resizeMode="stretch" style={{ position: 'absolute', width: 738 * scale, height: 1600 * scale, left: -[28, 263, 499][index] * scale + (frame.width - 213 * scale) / 2, top: -1057 * scale }} />}</View>;
}
export function ReferenceBanner({ variant, onPress }: { variant: keyof typeof artwork; onPress?: () => void }) {
  const [width, setWidth] = useState(0);
  const art = artwork[variant];
  const scale = width / art.cropWidth;
  return <Pressable accessibilityRole={onPress ? 'button' : 'image'} accessibilityLabel={variant === 'home' ? 'Explore products' : 'Explore lab tests'} onPress={onPress} disabled={!onPress} onLayout={event => setWidth(event.nativeEvent.layout.width)} style={{ width: '100%', aspectRatio: art.cropWidth / art.cropHeight, borderRadius: 18, overflow: 'hidden' }}>
    {width > 0 && <View pointerEvents="none" style={{ position: 'absolute', left: -art.x * scale, top: -art.y * scale, width: art.width * scale, height: art.height * scale }}><Image source={art.source} resizeMode="stretch" style={{ width: '100%', height: '100%' }} /></View>}
  </Pressable>;
}
