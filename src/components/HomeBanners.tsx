import React, { useEffect, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from "react-native";
import { colors } from "../theme";
import { Icon } from "./ui";

export function HomeBanners({
  onProducts,
  onLabs,
  onFamily,
}: {
  onProducts: () => void;
  onLabs: () => void;
  onFamily: () => void;
}) {
  const [width, setWidth] = useState(0);
  const [active, setActive] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const { fontScale } = useWindowDimensions();
  const slides = [
    {
      tag: "EVERYDAY WELLNESS",
      title: "A little care.\nA healthier you.",
      subtitle: "Health essentials for every day.",
      action: "Shop essentials",
      image: require("../../assets/images/optimized/medicine.png"),
      color: "#f1e6f8",
      onPress: onProducts,
    },
    {
      tag: "KNOW YOUR HEALTH",
      title: "Small checks.\nBetter care.",
      subtitle: "Explore tests and compare labs.",
      action: "Explore labs",
      image: require("../../assets/images/optimized/lab.png"),
      color: "#fde8eb",
      onPress: onLabs,
    },
    {
      tag: "FOR YOUR LOVED ONES",
      title: "Together,\nwe care better.",
      subtitle: "Keep family care close to home.",
      action: "My family",
      image: require("../../assets/images/optimized/website-hero.png"),
      color: "#fff0e2",
      onPress: onFamily,
    },
  ];
  useEffect(() => {
    scroll.current?.scrollTo({ x: active * width, animated: false });
  }, [width]);
  const go = (index: number) => {
    setActive(index);
    scroll.current?.scrollTo({ x: index * width, animated: true });
  };
  const stacked = width < 310 || fontScale > 1.3;
  return (
    <View
      style={{ gap: 2 }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      {width > 0 && (
        <ScrollView
          ref={scroll}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={(event) =>
            setActive(
              Math.max(
                0,
                Math.min(
                  2,
                  Math.round(event.nativeEvent.contentOffset.x / width),
                ),
              ),
            )
          }
        >
          {slides.map((slide, index) => (
            <View
              key={slide.tag}
              accessibilityLabel={`Banner ${index + 1} of 3`}
              style={[
                styles.slide,
                { width, backgroundColor: slide.color },
                stacked && { flexDirection: "column" },
              ]}
            >
              <View style={styles.copy}>
                <Text style={styles.tag}>{slide.tag}</Text>
                <Text accessibilityRole="header" style={styles.title}>
                  {slide.title}
                </Text>
                <Text style={styles.subtitle}>{slide.subtitle}</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={slide.onPress}
                  style={({ pressed }) => [
                    styles.button,
                    pressed && { opacity: 0.75 },
                  ]}
                >
                  <Text style={styles.buttonText}>{slide.action}</Text>
                  <Icon name="arrow-forward" color="#fff" size={16} />
                </Pressable>
              </View>
              <Image
                source={slide.image}
                accessible={false}
                resizeMode="cover"
                style={[
                  styles.image,
                  stacked && { width: "100%", height: 120 },
                ]}
              />
            </View>
          ))}
        </ScrollView>
      )}
      <View pointerEvents="box-none" style={styles.controls}>
        <View style={styles.pagination}>
          {slides.map((slide, index) => (
            <Pressable
              key={slide.tag}
              accessibilityRole="button"
              accessibilityLabel={`Show banner ${index + 1}: ${slide.action}`}
              accessibilityState={{ selected: active === index }}
              onPress={() => go(index)}
              style={styles.dotTarget}
            >
              <View
                style={[styles.dot, active === index && styles.activeDot]}
              />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  slide: {
    minHeight: 238,
    borderRadius: 24,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    overflow: "hidden",
  },
  copy: { flex: 1, gap: 10 },
  tag: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1,
    color: colors.purple,
  },
  title: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.7,
    color: colors.ink,
  },
  subtitle: { fontSize: 12, lineHeight: 18, color: colors.muted },
  image: { width: "36%", height: 176, borderRadius: 70 },
  button: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    alignSelf: "flex-start",
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.orange,
    borderRadius: 24,
  },
  buttonText: { fontSize: 13, fontWeight: "700", color: "#fff" },
  controls: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
  },
  dotTarget: {
    width: 24,
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 10,
    backgroundColor: "#c8b8d9",
  },

  activeDot: {
    width: 18,
    height: 6,
    borderRadius: 10,
    backgroundColor: colors.purple,
  },
});
