import React from "react";
import { StyleSheet, View } from 'react-native';
import { colors } from "../theme";
import { IconName } from "./ui";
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

export function OrderFilters({ section, onSectionChange }: { section: string; onSectionChange: (value: string) => void }) {
  return <View style={styles.container}>
    <ProductLabTabs value={section} onChange={onSectionChange} />
  </View>;
}

const styles = StyleSheet.create({ container: { gap: 12 } });
