import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  Text,
  View,
  TextInput,
  ViewStyle,
} from "react-native";
import Ionicons from "@expo/vector-icons/Ionicons";
import { LinearGradient } from "expo-linear-gradient";
import { colors, s } from "../theme";
import { asset } from "../services/assets";
import { Product } from "../data/catalog";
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
  return <Ionicons name={name} size={size} color={color} />;
}
export function IconButton({
  name,
  onPress,
  label,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={s.iconButton}
    >
      <Icon name={name} />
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
      style={{ opacity: disabled && !loading ? 0.45 : 1 }}
    >
      <LinearGradient
        colors={secondary ? [colors.lavender, colors.lavender] : [colors.orange, colors.orange]}
        style={s.button}
      >
        <Text style={[s.buttonText, secondary && { color: colors.purple }]}>
          {label}
        </Text>
        {loading ? <ActivityIndicator color={secondary ? colors.purple : "#fff"} /> : <Icon
          name="arrow-forward"
          size={15}
          color={secondary ? colors.purple : "#fff"}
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
    <View style={s.section}>
      <Text style={s.heading}>{title}</Text>
      {action && onPress ? (
        <Pressable accessibilityRole="button" onPress={onPress} hitSlop={12}>
          <Text style={s.link}>{action} →</Text>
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
  value,
  onChange,
  placeholder = "Search products, brands, health solutions...",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <View style={s.search}>
      <Icon name="search-outline" size={18} color={colors.muted} />
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
        onChangeText={onChange}
        style={s.input}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityLabel="Clear search"
          onPress={() => onChange("")}
        >
          <Icon name="close-circle" size={18} />
        </Pressable>
      )}
    </View>
  );
}
export function Banner({
  onPress,
  small = false,
}: {
  onPress?: () => void;
  small?: boolean;
}) {
  return (
    <View style={[s.banner, small && { height: 210 }]}>
      <Image
        source={require("../../assets/images/optimized/website-hero.png")}
        style={s.bannerImage}
        resizeMode="cover"
      />
      <View style={s.bannerCopy}>
        <Text
          style={[s.bannerTitle, small && { fontSize: 19, lineHeight: 23 }]}
        >
          {small ? "Good health\ncomes home" : "Healthcare you\ncan trust."}
        </Text>
        <Text style={{ fontSize: 11, lineHeight: 16, color: colors.muted }}>
          {small
            ? "Up to 60% off essentials."
            : "Delivered with care.\nWellness essentials, closer to home."}
        </Text>
        {onPress && (
          <Pressable
            accessibilityRole="button"
            onPress={onPress}
            style={{
              backgroundColor: colors.orange,
              borderRadius: 20,
              paddingVertical: 9,
              paddingHorizontal: 14,
              alignSelf: "flex-start",
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: "700", color: "#fff" }}>
              Shop now →
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
export function ProductCard({
  product,
  onOpen,
  onAdd,
  onWish,
  wished,
}: {
  product: Product;
  onOpen: () => void;
  onAdd: () => void;
  onWish: () => void;
  wished: boolean;
}) {
  return (
    <View style={s.product}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View ${product.name}`}
        onPress={onOpen}
      >
        <Image
          source={asset(product.image)}
          style={s.productImage}
          resizeMode="contain"
        />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          wished ? "Remove from wishlist" : "Save to wishlist"
        }
        onPress={onWish}
        style={{
          position: "absolute",
          right: 15,
          top: 15,
          padding: 7,
          backgroundColor: "#ffffffdd",
          borderRadius: 20,
        }}
      >
        <Icon
          name={wished ? "heart" : "heart-outline"}
          size={16}
          color={wished ? "#e879a3" : colors.muted}
        />
      </Pressable>
      <Pressable onPress={onOpen}>
        <Text
          numberOfLines={2}
          style={{
            fontSize: 12,
            fontWeight: "700",
            color: colors.ink,
            minHeight: 31,
          }}
        >
          {product.name}
        </Text>
        <Text numberOfLines={1} style={s.tiny}>
          {product.subtitle}
        </Text>
      </Pressable>
      {!product.lab && <Text style={s.tiny}>
        <Text style={{ color: "#eeb05c" }}>★</Text> {product.rating} (120
        reviews)
      </Text>}
      <View style={s.between}>
        <View style={{ gap: 3 }}>
          <View style={[s.row, { gap: 6 }]}>
            <Text style={s.heading}>₹{product.price}</Text>
            <Text style={[s.tiny, { textDecorationLine: "line-through" }]}>
              ₹{product.mrp}
            </Text>
          </View>
          <View style={[s.badge, { alignSelf: "flex-start" }]}>
            <Text style={s.badgeText}>
              {Math.round((1 - product.price / product.mrp) * 100)}% OFF
            </Text>
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add ${product.name} to cart`}
          onPress={onAdd}
          style={{
            width: 34,
            height: 34,
            borderRadius: 11,
            backgroundColor: "#fff1e8",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon name="add" color={colors.orange} />
        </Pressable>
      </View>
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
          borderBottomWidth: 1,
          borderBottomColor: colors.line,
        },
      ]}
    >
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.text}>{title}</Text>
        {!!subtitle && <Text style={s.muted}>{subtitle}</Text>}
      </View>
      <Icon name={icon} size={17} color={colors.muted} />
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
      <Text style={s.title}>{title}</Text>
      <Text style={[s.muted, { textAlign: "center" }]}>{description}</Text>
      <Button label={action} onPress={onPress} />
    </View>
  );
}
