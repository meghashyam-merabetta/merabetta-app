import React from "react";
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from "../theme";
import { Icon, IconName } from "./ui";
import { ResponsiveText as Text } from './ResponsiveText';

export function orderStatusStyle(status: string): { color: string; background: string; icon: IconName } {
  if (/fail|cancel|issue|returning to seller/i.test(status)) return { color: "#b42f4d", background: "#fff0f3", icon: "close-circle-outline" };
  if (/payment pending|under review|refund initiated|return requested|return pickup/i.test(status)) return { color: "#956014", background: "#fff5df", icon: "time-outline" };
  switch (status.toLowerCase()) {
    case "refunded":
    case "delivered":
    case "processed": return { color: "#18724b", background: "#eaf7ef", icon: "checkmark-done-outline" };
    case "confirmed":
    case "booking created": return { color: "#2364a6", background: "#edf5ff", icon: "checkmark-circle-outline" };
    case "processing": return { color: "#956014", background: "#fff5df", icon: "time-outline" };
    default: return { color: colors.purple, background: colors.lavenderLight, icon: "receipt-outline" };
  }
}

const ORDER_TABS: Array<{ key: string; label: string; icon: IconName }> = [
  { key: "Products", label: "Products", icon: "bag-handle-outline" },
  { key: "Labs", label: "Labs", icon: "flask-outline" },
  { key: "Senior Living", label: "Senior Living", icon: "home-outline" },
];

export function OrderFilters({ section, onSectionChange }: { section: string; onSectionChange: (value: string) => void }) {
  return <View style={styles.container}>
    <View style={styles.tabs}>
      {ORDER_TABS.map(tab => {
        const selected = section === tab.key;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            aria-selected={selected}
            accessibilityState={{ selected }}
            onPress={() => onSectionChange(tab.key)}
            style={[styles.tab, selected && styles.selectedTab]}
          >
            <Icon name={tab.icon} size={18} color={selected ? "#fff" : colors.muted} />
            <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={[styles.tabText, selected && { color: "#fff" }]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  tabs: { flexDirection: "row", padding: 5, gap: 5, backgroundColor: colors.lavenderLight, borderRadius: 18 },
  tab: { flex: 1, minHeight: 46, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 14, paddingHorizontal: 6 },
  selectedTab: { backgroundColor: colors.purple },
  tabText: { fontSize: 13, fontWeight: "700", color: colors.muted },
});
