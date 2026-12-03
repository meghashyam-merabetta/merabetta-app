import { ResponsiveText as Text } from './ResponsiveText';
import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { colors } from "../theme";
import { Icon, IconName } from "./ui";
import { ProductLabTabs } from "./ProductLabTabs";

export function orderStatusStyle(status: string): { color: string; background: string; icon: IconName } {
  switch (status.toLowerCase()) {
    case "cancelled": return { color: "#b42f4d", background: "#fff0f3", icon: "close-circle-outline" };
    case "delivered":
    case "processed": return { color: "#18724b", background: "#eaf7ef", icon: "checkmark-done-outline" };
    case "confirmed":
    case "booking created": return { color: "#2364a6", background: "#edf5ff", icon: "checkmark-circle-outline" };
    case "processing": return { color: "#956014", background: "#fff5df", icon: "time-outline" };
    default: return { color: colors.purple, background: colors.lavenderLight, icon: "receipt-outline" };
  }
}

export function OrderFilters({ section, onSectionChange, filter, onFilterChange, statuses }: {
  section: string; onSectionChange: (value: string) => void;
  filter: string; onFilterChange: (value: string) => void; statuses: string[];
}) {
  return <View style={styles.container}>
    <ProductLabTabs value={section} onChange={onSectionChange} />
    <ScrollView horizontal accessibilityLabel="Filter orders by status" showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
      {statuses.map(value => {
        const selected = filter === value;
        const status = orderStatusStyle(value);
        return <Pressable key={value} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onFilterChange(value)} style={[styles.filter, { borderColor: selected ? colors.purple : colors.line, backgroundColor: selected ? colors.purple : colors.surface }]}>
          <Icon name={status.icon} size={16} color={selected ? '#FFFFFF' : status.color} />
          <Text style={[styles.filterText, { color: selected ? '#FFFFFF' : colors.muted }]}>{value}</Text>
          {selected && <Icon name="checkmark" size={14} color="#FFFFFF" />}
        </Pressable>;
      })}
    </ScrollView>
  </View>;
}

const styles = StyleSheet.create({
  container: { gap: 12 },
  label: { fontSize: 12, fontWeight: "600", color: colors.muted, marginTop: 4 },
  filters: { gap: 8, paddingBottom: 4 },
  filter: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, borderRadius: 12, borderWidth: 1 },
  filterText: { fontSize: 12, fontWeight: "600" },
});
