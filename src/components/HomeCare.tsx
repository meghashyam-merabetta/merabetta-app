import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, s } from "../theme";
import { Icon, IconName } from "./ui";

export function HomeCareIntro({ onProducts, onLabs, onOrders }: { onProducts: () => void; onLabs: () => void; onOrders: () => void }) {
  return <View style={styles.section}>
    <Text accessibilityRole="header" style={styles.heading}>Care, your way</Text>
    <View style={styles.grid}>
      {([
        { title: "Essentials", icon: "medical-outline", color: "#f1e6f8", onPress: onProducts },
        { title: "Lab tests", icon: "flask-outline", color: "#fde8eb", onPress: onLabs },
        { title: "My Orders", icon: "bag-handle-outline", color: "#fff0e2", onPress: onOrders },
      ] satisfies { title: string; icon: IconName; color: string; onPress: () => void }[]).map(item => <Pressable key={item.title} accessibilityRole="button" onPress={item.onPress} style={({ pressed }) => [styles.service, { backgroundColor: item.color }, pressed && { opacity: 0.7 }]}>
        <View style={styles.icon}><Icon name={item.icon} size={27} color={item.title === "Lab tests" ? "#c51d4b" : colors.purple} /></View>
        <Text style={styles.serviceTitle}>{item.title}</Text>
      </Pressable>)}
    </View>
    <View style={styles.note}><Icon name="heart-outline" size={17} color={colors.accent} /><Text style={styles.noteText}>Made for seniors. Here for the whole family.</Text></View>
  </View>;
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
  section: { gap: 12 }, heading: { fontSize: 18, fontWeight: "700", color: colors.ink }, grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  service: { flex: 1, minWidth: 86, borderRadius: 20, padding: 12, alignItems: "center", gap: 10 }, icon: { width: 48, height: 48, borderRadius: 17, backgroundColor: "#ffffffbb", alignItems: "center", justifyContent: "center" },
  serviceTitle: { fontSize: 13, fontWeight: "600", color: colors.ink, textAlign: "center" }, note: { flexDirection: "row", gap: 7, alignItems: "center", justifyContent: "center", paddingVertical: 5 }, noteText: { flexShrink: 1, fontSize: 11, color: colors.muted, lineHeight: 17 },
  header: { flexDirection: "row", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }, badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, backgroundColor: "#fff0df" }, badgeText: { fontSize: 10, fontWeight: "700", color: colors.accent },
  future: { flex: 1, minWidth: 135, borderRadius: 20, borderWidth: 1, borderColor: colors.line, overflow: "hidden" }, art: { height: 126, alignItems: "center", justifyContent: "center" }, orbit: { width: 90, height: 90, borderRadius: 45, backgroundColor: "#ffffff88", alignItems: "center", justifyContent: "center" }, smallIcon: { position: "absolute", top: 12, right: 12, padding: 8, borderRadius: 16, backgroundColor: "#ffffffaa" }, futureCopy: { padding: 14, gap: 6 }, caption: { fontSize: 12, lineHeight: 18, color: colors.muted },
  support: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, borderRadius: 20, backgroundColor: colors.lavenderLight },
});
