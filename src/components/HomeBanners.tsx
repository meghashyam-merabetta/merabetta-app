import React, { useEffect, useRef, useState } from 'react';
import { AppState, Pressable, ScrollView, Text, View } from 'react-native';
import { CampaignBanner } from './CampaignBanner';
import { colors } from '../theme';
export function HomeBanners({ onProducts, onLabs, onFamily }: { onProducts: () => void; onLabs: () => void; onFamily: () => void }) {
  const [active, setActive] = useState(0);
  const [width, setWidth] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const scroll = useRef<ScrollView>(null);
  const select = (index: number) => {
    setActive(index);
    scroll.current?.scrollTo({ x: index * width, animated: true });
  };
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (!width || dragging || !foreground) return;
    const timer = setTimeout(() => select((active + 1) % 3), 5000);
    return () => clearTimeout(timer);
  }, [active, width, dragging, foreground]);
  useEffect(() => {
    scroll.current?.scrollTo({ x: active * width, animated: false });
  }, [width]);
  const slides = [
    { variant: 'family' as const, action: 'Care for your family', onPress: onFamily },
    { variant: 'essentials' as const, action: 'Shop everyday essentials', onPress: onProducts },
    { variant: 'labs' as const, action: 'Explore tests and packages', onPress: onLabs },
  ];
  return <View onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={() => setDragging(true)} onScrollEndDrag={() => setDragging(false)}
      onMomentumScrollEnd={event => {
        if (width) setActive(Math.max(0, Math.min(2, Math.round(event.nativeEvent.contentOffset.x / width))));
        setDragging(false);
      }}>
      {width > 0 && slides.map((item, index) => <View key={item.variant} style={{ width }} accessibilityElementsHidden={active !== index} importantForAccessibility={active === index ? 'auto' : 'no-hide-descendants'}>
        <CampaignBanner {...item} />
      </View>)}
    </ScrollView>
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center' }}>
      {slides.map((item, index) => <Pressable key={item.variant} accessibilityRole="button" accessibilityLabel={`Show banner ${index + 1}: ${item.action}`} accessibilityState={{ selected: active === index }} onPress={() => select(index)} style={{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: active === index ? 24 : 8, height: 8, borderRadius: 5, backgroundColor: active === index ? colors.purple : colors.lavender }} />
      </Pressable>)}
      <Text style={{ fontSize: 12, color: colors.muted }}>{active + 1} / {slides.length}</Text>
    </View>
  </View>;
}
