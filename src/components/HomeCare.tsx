import { ResponsiveText as Text } from './ResponsiveText';
import React from "react";
import { Pressable, StyleSheet, View } from 'react-native';
import { brandGradient, colors, s } from "../theme";
import { LinearGradient } from 'expo-linear-gradient';
import { Icon, IconName } from "./ui";

export function HomeCareIntro({ onProducts, onLabs, onOrders }: { onProducts: () => void; onLabs: () => void; onOrders: () => void }) {
  return <View style={styles.section}>
    <View style={{ gap: 4 }}><Text style={styles.eyebrow}>EVERYDAY WELLNESS</Text><Text accessibilityRole="header" style={styles.heading}>What can we help you with?</Text><Text style={styles.caption}>Essentials for home. Care for your family.</Text></View>
    <View style={styles.grid}>
      {([
        { title: "Shop essentials", description: "Everyday products for better care", icon: "basket-outline", color: colors.lavenderLight, onPress: onProducts },
        { title: "Tests & packages", description: "Find a test that fits your needs", icon: "pulse-outline", color: colors.peach, onPress: onLabs },
      ] satisfies { title: string; description: string; icon: IconName; color: string; onPress: () => void }[]).map(item => <Pressable key={item.title} accessibilityRole="button" onPress={item.onPress} style={({ pressed }) => [styles.service, { backgroundColor: item.color }, pressed && { opacity: 0.7 }]}>
        <View style={styles.icon}><Icon name={item.icon} size={27} color={colors.purple} /></View>
        <Text style={[styles.serviceTitle, { textAlign: "center" }]}>{item.title}</Text>
        <Text style={styles.serviceDescription}>{item.description}</Text>
        <Icon name="arrow-forward" color={colors.purple} size={19} />
      </Pressable>)}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel="My Orders" onPress={onOrders} style={({ pressed }) => [styles.orderShortcut, pressed && { opacity: 0.7 }]}><Icon name="receipt-outline" color={colors.purple} /><View style={{ flex: 1, gap: 3 }}><Text style={styles.serviceTitle}>Your orders, in one place</Text><Text style={styles.caption}>View purchases and lab bookings</Text></View><Icon name="chevron-forward" size={18} color={colors.purple} /></Pressable>
  </View>;
}

export function HomeLabFeature({ onLabs }: { onLabs: () => void }) {
  return <LinearGradient colors={brandGradient} style={styles.labFeature}>
    <View style={styles.header}><Text style={styles.labEyebrow}>A LITTLE CARE GOES A LONG WAY</Text><Icon name="pulse-outline" size={28} color="#F5D7C5" /></View>
    <Text accessibilityRole="header" style={styles.labTitle}>Make time for your health</Text>
    <Text style={styles.labDescription}>Explore lab tests and health packages. Check preparation, report times and prices before you book.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Explore tests and packages" onPress={onLabs} style={({ pressed }) => [styles.labButton, pressed && { opacity: 0.7 }]}><Text style={styles.labButtonText}>Explore tests & packages</Text><Icon name="arrow-forward" size={19} color={colors.onOrange} /></Pressable>
  </LinearGradient>;
}

export function HomeFutureCare({ onSupport }: { onSupport: () => void }) {
  return <View style={styles.section}>
    <View style={styles.header}><Text accessibilityRole="header" style={styles.heading}>More care, on the way</Text><View style={styles.badge}><Text style={styles.badgeText}>Coming soon</Text></View></View>
    <View style={styles.grid}>
      {([
        { title: "Senior living", description: "Old age homes & everyday support", icon: "home-outline", color: "#eee8f7", small: "leaf-outline" },
        { title: "Senior travel", description: "New places. A comfortable pace.", icon: "bus-outline", color: "#fff0df", small: "sunny-outline" },
      ] satisfies { title: string; description: string; icon: IconName; color: string; small: IconName }[]).map(item => <View key={item.title} style={styles.future}>
        <View style={[styles.art, { backgroundColor: item.color }]}>
          <View style={styles.orbit}><Icon name={item.icon} size={45} color={colors.purple} /></View>
          <View style={styles.smallIcon}><Icon name={item.small} size={20} color={colors.accent} /></View>
        </View>
        <View style={styles.futureCopy}><Text style={s.heading}>{item.title}</Text><Text style={styles.caption}>{item.description}</Text></View>
      </View>)}
    </View>
    <Text style={styles.caption}>We're planning these services. Bookings aren't open yet.</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Customer support" onPress={onSupport} style={({ pressed }) => [styles.support, pressed && { opacity: 0.7 }]}>
      <View style={styles.icon}><Icon name="headset-outline" color={colors.purple} size={25} /></View>
      <View style={{ flex: 1, gap: 3 }}><Text style={s.heading}>Need a helping hand?</Text><Text style={styles.caption}>We're here to guide you.</Text></View>
      <Icon name="arrow-forward" color={colors.purple} size={20} />
    </Pressable>
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: 14 }, heading: { fontSize: 21, lineHeight: 28, fontWeight: "800", color: colors.ink }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  eyebrow: { fontSize: 10, letterSpacing: 1.4, fontWeight: '800', color: colors.purple },
  service: { flex: 1, minWidth: 125, borderRadius: 20, padding: 16, alignItems: "center", gap: 10, borderWidth: 1, borderColor: colors.line }, icon: { width: 48, height: 48, borderRadius: 17, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" },
  serviceTitle: { fontSize: 15, lineHeight: 21, fontWeight: "800", color: colors.ink },
  serviceDescription: { textAlign: "center", fontSize: 12, lineHeight: 19, color: colors.muted, flexGrow: 1 },
  orderShortcut: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 18, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface },
  labFeature: { borderRadius: 24, padding: 22, gap: 14 },
  labEyebrow: { color: '#EADBF3', fontSize: 10, lineHeight: 17, fontWeight: '800', letterSpacing: 1.2, flex: 1 },
  labTitle: { fontSize: 25, lineHeight: 32, color: '#FFFFFF', fontWeight: '800' },
  labDescription: { fontSize: 14, lineHeight: 23, color: '#F1E5F7' },
  labButton: { minHeight: 50, padding: 14, borderRadius: 14, backgroundColor: colors.orange, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  labButtonText: { fontSize: 14, lineHeight: 21, fontWeight: '800', color: colors.onOrange, flexShrink: 1 },
  header: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }, badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: "#fff0df" }, badgeText: { fontSize: 12, fontWeight: "700", color: colors.accent },
  future: { flex: 1, minWidth: 135, borderRadius: 20, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: colors.line, overflow: "hidden" }, art: { height: 88, alignItems: "center", justifyContent: "center" }, orbit: { width: 66, height: 66, borderRadius: 45, backgroundColor: "#FFFFFFAA", alignItems: "center", justifyContent: "center" }, smallIcon: { position: "absolute", top: 12, right: 12, padding: 8, borderRadius: 16, backgroundColor: "#FFFFFF" }, futureCopy: { padding: 12, gap: 6 }, caption: { fontSize: 14, lineHeight: 21, color: colors.muted },
  support: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.peach },
});
