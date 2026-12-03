import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useState } from "react";
import { CampaignBanner } from "./CampaignBanner";
import { ActivityIndicator, Image, Pressable, View, ViewStyle, useWindowDimensions } from 'react-native';
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, s, typography } from "../theme";
import { asset } from "../services/assets";
import { Product } from "../data/catalog";
import { responsiveScale } from '../services/responsive-metrics';
export function BrandLogo({ width = 110 }: { width?: number }) {
  return <Image source={require("../../assets/images/optimized/merabetta-logo.png")} accessibilityLabel="Merabetta logo" resizeMode="contain" style={{ width, height: width * 0.72 }} />;
}
export type IconName = React.ComponentProps<typeof Ionicons>["name"];
export function Icon({
  name,
  size = 21,
  color = colors.ink,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) {
  const { width } = useWindowDimensions();
  return <Ionicons name={name} size={size * Math.min(1, responsiveScale(width))} color={color} />;
}
export function IconButton({
  name,
  onPress,
  label,
  compact = false,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={compact ? 6 : undefined}
      style={[s.iconButton, compact && { width: 32, height: 32, borderRadius: 11 }]}
    >
      <Icon name={name} color={colors.purple} />
    </Pressable>
  );
}
export function Button({
  label,
  onPress,
  secondary = false,
  disabled = false,
  loading = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled || loading}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      onPress={onPress}
      style={({ pressed }) => ({ opacity: disabled && !loading ? 0.45 : pressed ? 0.8 : 1 })}
    >
      <LinearGradient
        colors={secondary ? [colors.lavenderLight, colors.lavenderLight] : ['#FF9B12', '#FF6500']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={[s.button, secondary && s.secondaryButton, !secondary && { shadowColor: '#E96900', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 }]}
      >
        <Text style={[s.buttonText, secondary && { color: colors.purple }]}>
          {label}
        </Text>
        {loading ? <ActivityIndicator color={secondary ? colors.purple : colors.onOrange} /> : <Icon
          name="arrow-forward"
          size={15}
          color={secondary ? colors.purple : colors.onOrange}
        />}
      </LinearGradient>
    </Pressable>
  );
}
export function Loader({ label = "Loading…" }: { label?: string }) {
  return <View accessibilityRole="progressbar" accessibilityLabel={label} accessibilityState={{ busy: true }} style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingVertical: 14 }}>
    <ActivityIndicator color={colors.purple} />
    <Text style={[s.muted, { flexShrink: 1 }]}>{label}</Text>
  </View>;
}
export function Section({
  title,
  action,
  onPress,
}: {
  title: string;
  action?: string;
  onPress?: () => void;
}) {
  return (
    <View style={[s.section, { flexWrap: "wrap", gap: 8 }]}>
      <Text accessibilityRole="header" style={s.heading}>{title}</Text>
      {action && onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress} hitSlop={12} style={{ minHeight: 24, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Text style={[s.link, { color: colors.accent }]}>{action}</Text><Icon name="arrow-forward" size={15} color={colors.accent} />
        </Pressable>
      ) : action ? (
        <Text style={s.muted}>{action}</Text>
      ) : null}
    </View>
  );
}
export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: ViewStyle;
}) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Search({
  compact = false,
  value,
  onChange,
  placeholder = "Search products, brands, health solutions...",
}: {
  compact?: boolean;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={[s.search, compact && { minHeight: 32, borderRadius: 22 }]}>
      <Icon name="search-outline" size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChange}
        style={[s.input, compact && { minHeight: 32, fontSize: 13 }]}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" }}
          accessibilityLabel="Clear search"
          onPress={() => onChange("")}
        >
          <Icon name="close-circle" size={18} />
        </Pressable>
      )}
    </View>
  );
}
export function Banner({ onPress, small = false, action, variant, bannerKey }: { bannerKey?: string; onPress?: () => void; small?: boolean; action?: string; variant?: 'family' | 'labs' | 'essentials' }) {
  return <CampaignBanner bannerKey={bannerKey} variant={variant || (small ? 'essentials' : 'family')} onPress={onPress} action={action || (small ? 'Explore essentials' : 'Explore family care')} />;
}
export function ProductCard({
  product,
  onOpen,
  onAdd,
  onWish,
  wished,
  style,
}: {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  onWish: () => void;
  wished: boolean;
  style?: ViewStyle;
}) {
  const [failedImage, setFailedImage] = useState('');
  return (
    <View style={[s.product, { gap: 8 }, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${product.name}`}
        onPress={onOpen}
      >
        {failedImage === product.image ? <View style={[s.productImage, { alignItems: 'center', justifyContent: 'center', gap: 8 }]}><Icon name="image-outline" size={32} color={colors.muted} /><Text style={s.tiny}>Image unavailable</Text></View> : <View style={[s.productImage, { overflow: 'hidden' }]}><Image
          source={asset(product.image)}
          onError={() => setFailedImage(product.image)}
          style={{ width: '100%', height: '100%' }}
          resizeMode="contain"
        /></View>}
      </Pressable>
      {product.mrp > product.price && <View pointerEvents="none" style={{ position: 'absolute', top: 12, left: 12, backgroundColor: '#6F168D', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 4 }}><Text style={{ color: '#FFFFFF', fontSize: 10, lineHeight: 13, fontWeight: '700' }}>{Math.round((1 - product.price / product.mrp) * 100)}% OFF</Text></View>}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          wished ? "Remove from wishlist" : "Save to wishlist"
        }
        onPress={onWish}
        style={{
          position: "absolute",
          right: 10,
          top: 10,
          padding: 7,
          minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center",
          backgroundColor: "#FFFFFF",
          borderRadius: 22,
        }}
      >
        <Icon
          name={wished ? "heart" : "heart-outline"}
          size={16}
          color={wished ? colors.purple : colors.muted}
        />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={`View details for ${product.name}`} onPress={onOpen} style={{ minHeight: 62 }}>
        {!!product.brandName && <Text numberOfLines={1} style={{ color: colors.purple, fontSize: 11, lineHeight: 15, fontWeight: '600' }}>{product.brandName}</Text>}
        <Text
          numberOfLines={2}
          style={{
            fontSize: 14,
            lineHeight: 20,
            fontWeight: "700",
            color: colors.ink,
          }}
        >
          {product.name}
        </Text>
        {!!product.subtitle && <Text numberOfLines={1} style={s.tiny}>{product.subtitle}</Text>}
      </Pressable>
      {!product.lab && product.rating !== 'Not rated' && !!product.rating && <Text style={s.tiny}>
        <Text style={{ color: "#eeb05c" }}>★</Text> {product.rating}
      </Text>}
      <View style={[s.between, { flexWrap: "nowrap", alignItems: "flex-end", gap: 4, marginTop: 'auto' }]}>
        <View style={{ gap: 2, flexGrow: 1, flexShrink: 1, minWidth: 0, justifyContent: "center" }}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[s.heading, typography.price]}>
            {'\u20B9'}{product.price}
          </Text>
          {product.mrp > product.price && <Text style={[s.tiny, { textDecorationLine: 'line-through' }]}>{'\u20B9'}{product.mrp}</Text>}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name} to cart`}
          accessibilityState={{ disabled: product.available === false }}
          disabled={product.available === false}
          onPress={onAdd}
          style={{
            minWidth: 55,
            height: 44,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: product.available === false ? colors.line : colors.purple,
            backgroundColor: product.available === false ? colors.line : colors.orange,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="cart-outline" color="#FFFFFF" size={22} />
        </Pressable>
      </View>
      {product.available === false && <Text style={s.tiny}>Out of stock</Text>}
    </View>
  );
}
export function Row({
  title,
  subtitle,
  icon = "chevron-forward",
  onPress,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={[
        s.between,
        {
          paddingVertical: 14,
          minHeight: 52,
          borderBottomWidth: 1,
          borderBottomColor: colors.line,
        },
      ]}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[s.text, { fontWeight: "600" }]}>{title}</Text>
        {!!subtitle && <Text style={s.muted}>{subtitle}</Text>}
      </View>
      <Icon name={icon} size={17} color={colors.purple} />
    </Pressable>
  );
}
export function Empty({
  title,
  description,
  action,
  onPress,
}: {
  title: string;
  description: string;
  action: string;
  onPress: () => void;
}) {
  return (
    <View style={s.empty}>
      <View style={[s.avatar, { width: 80, height: 80, borderRadius: 30 }]}>
        <Icon name="bag-handle-outline" size={36} color={colors.accent} />
      </View>
      <Text style={[s.title, { textAlign: "center" }]}>{title}</Text>
      <Text style={[s.muted, { textAlign: "center" }]}>{description}</Text>
      <Button label={action} onPress={onPress} />
    </View>
  );
}
