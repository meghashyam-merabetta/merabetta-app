import { ReferenceBanner } from './ReferenceBanner';
import React, { useEffect, useRef, useState } from 'react';
import { AppState, ScrollView, View } from 'react-native';
import { CampaignBanner } from './CampaignBanner';
import { usePageBanners } from '../services/banners';
import { ThemeHero } from './ThemeHero';

type HomeBannerSliderProps = {
  group: 'home-essentials' | 'home-labs';
  variant: 'essentials' | 'labs';
  action: string;
  onPress: () => void;
};

export function HomeBannerSlider({ group, variant, action, onPress }: HomeBannerSliderProps) {
  const banners = usePageBanners();
  const numbered = banners
    .filter(banner => banner.banner_key.startsWith(`${group}-`) && banner.is_active)
    .sort((a, b) => a.banner_key.localeCompare(b.banner_key));
  const legacy = banners.find(banner => banner.banner_key === group);
  const configured = banners.some(banner => banner.banner_key === group || banner.banner_key.startsWith(`${group}-`));
  const activeBanners = [
    ...(legacy?.is_active ? [legacy] : []),
    ...numbered,
  ];
  const slides = activeBanners.length
    ? activeBanners.map(banner => ({ key: banner.banner_key, variant, bannerKey: banner.banner_key }))
    : configured
      ? []
      : [{ key: group, variant, bannerKey: group }];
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
    setActive(0);
    scroll.current?.scrollTo({ x: 0, animated: false });
  }, [slides.length]);
  useEffect(() => {
    const listener = AppState.addEventListener('change', state => setForeground(state === 'active'));
    return () => listener.remove();
  }, []);
  useEffect(() => {
    if (slides.length < 2 || !width || dragging || !foreground) return;
    const timer = setTimeout(() => select((active + 1) % slides.length), 5000);
    return () => clearTimeout(timer);
  }, [active, slides.length, width, dragging, foreground]);
  useEffect(() => {
    scroll.current?.scrollTo({ x: active * width, animated: false });
  }, [width]);

  if (!slides.length) return null;
  return <View style={{ gap: 6 }} onLayout={event => setWidth(event.nativeEvent.layout.width)}>
    <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
      onScrollBeginDrag={() => setDragging(true)} onScrollEndDrag={() => setDragging(false)}
      onMomentumScrollEnd={event => {
        if (width) setActive(Math.max(0, Math.min(slides.length - 1, Math.round(event.nativeEvent.contentOffset.x / width))));
        setDragging(false);
      }}>
      {width > 0 && slides.map((item, index) => <View key={item.key} style={{ width }} accessibilityElementsHidden={active !== index} importantForAccessibility={active === index ? 'auto' : 'no-hide-descendants'}>
        {!configured && group === 'home-essentials' ? <ReferenceBanner variant="home" onPress={onPress} /> : <CampaignBanner variant={item.variant} bannerKey={item.bannerKey} action={action} onPress={onPress} />}
      </View>)}
    </ScrollView>
    <View accessibilityLabel={`${active + 1} of ${slides.length} banners`} style={{ flexDirection: 'row', justifyContent: 'center', gap: 5 }}>{slides.map((slide, index) => <View key={slide.key} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: active === index ? '#FF8500' : '#D8B3E7' }} />)}</View>
  </View>;
}
