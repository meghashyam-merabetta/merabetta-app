import { ResponsiveText as Text } from './ResponsiveText';
import React from "react";
import { Pressable, StyleSheet, View } from 'react-native';
import { colors } from "../theme";
import { Icon } from "./ui";

export function ProductLabTabs({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return <View style={styles.tabs}>
    {["Products", "Labs"].map(section => {
      const selected = value === section;
      return <Pressable key={section} accessibilityRole="tab" accessibilityLabel={section} aria-selected={selected} accessibilityState={{ selected }} onPress={() => onChange(section)} style={[styles.tab, selected && styles.selectedTab]}>
        <Icon name={section === "Labs" ? "flask-outline" : "bag-handle-outline"} size={20} color={selected ? "#fff" : colors.muted} />
        <Text style={[styles.tabText, selected && { color: "#fff" }]}>{section}</Text>
      </Pressable>;
    })}
  </View>;
}

const styles = StyleSheet.create({
  tabs: { flexDirection: "row", padding: 5, gap: 5, backgroundColor: colors.lavenderLight, borderRadius: 18 },
  tab: { flex: 1, minHeight: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 9, borderRadius: 14 },
  selectedTab: { backgroundColor: colors.purple },
  tabText: { fontSize: 15, fontWeight: "700", color: colors.muted },
});
