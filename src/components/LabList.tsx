import { ResponsiveText as Text } from './ResponsiveText';
import { CampaignBanner } from "./CampaignBanner";
import React from "react";
import { Image, Pressable, View } from 'react-native';
import { useCatalog } from "../services/catalog-context";
import { asset } from "../services/assets";
import { Button, Card, Empty, Icon, Section, Loader } from "./ui";
import { colors, s } from "../theme";
export function LabList({ onSelect }: { onSelect: (id: string) => void }) {
  const { labDirectory: labs, tests, labLoading, labError, reloadLabs } = useCatalog();
  const filtered = [...labs].sort((a, b) => Number(b.active) - Number(a.active));
  return (
    <>
      <Section title="Choose your lab" action={`${filtered.length} labs`} />
      <CampaignBanner variant="labs" bannerKey="lab-list" action="Explore available tests" />
      {labLoading && <Loader label="Loading lab tests..." />}
      {!!labError && <Card><Text accessibilityRole="alert" style={s.error}>{labError}</Text><Button secondary label="Retry lab tests" onPress={reloadLabs} /></Card>}
      {filtered.map((l) => {
        const available = tests.filter((t) => t.labId === l.id);
        const enabled = l.active && ["redcliffe", "healthians"].includes(l.id) && (l.id === "healthians" || available.length > 0);
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            accessibilityLabel={`Select ${l.name}`}
            disabled={!enabled}
            accessibilityState={{ disabled: !enabled }}
            aria-disabled={!enabled}
            style={({ pressed }) => ({ opacity: enabled ? pressed ? 0.75 : 1 : 0.5 })}
            onPress={() => { if (enabled) onSelect(l.id); }}
          >
            <Card style={{ padding: 16, gap: 14 }}>
              <View style={s.row}>
                <View
                  style={{
                    backgroundColor: ["redcliffe", "healthians"].includes(l.id) ? "#F8F1FC" : l.bg,
                    borderRadius: 16,
                    padding: 8,
                    flexShrink: 0,
                  }}
                >
                  <Image
                    source={['redcliffe', 'healthians'].includes(l.id) ? require("../../assets/images/merabetta-logo.png") : asset(l.image)}
                    resizeMode="contain"
                    accessibilityLabel={`${l.name} logo`}
                    style={['redcliffe', 'healthians'].includes(l.id) ? { width: 56, height: 56 } : { width: 52, height: 52, borderRadius: 10 }}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.heading}>{["redcliffe", "healthians"].includes(l.id) ? "Merabetta" : l.name}</Text>
                  {l.id === "redcliffe" && <Text style={{ fontSize: 9, color: colors.muted }}>powered by redcliffe</Text>}
                  {l.id === "healthians" && <Text style={{ fontSize: 9, color: colors.muted }}>powered by Healthians</Text>}
                  <Text style={s.tiny}>{l.description}</Text>
                </View>
                <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: '#F6EDF9', alignItems: 'center', justifyContent: 'center' }}><Icon name="arrow-forward" size={18} color={colors.purple} /></View>
              </View>
              <View style={[s.between, { flexWrap: "wrap", borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12 }]}>
                <View style={s.badge}>
                  <Text style={s.badgeText}>
{available.length ? `${available.length} tests & packages` : l.id === "healthians" ? "Browse by collection area" : "No tests available"}
                  </Text>
                </View>
              <Text style={s.tiny}>
                {!l.active ? "Currently unavailable" : !available.length ? (l.id === "healthians" ? "Select Healthians to browse tests for your collection area" : "Add a collection address to browse tests") : l.homeCollection
                  ? "Home collection available"
                  : "Visit the lab for sample collection"}
              </Text>
              </View>
            </Card>
          </Pressable>
        );
      })}
      {!filtered.length && (
        <Empty
          title="No labs found"
          description="Please try again later."
          action="Retry"
          onPress={reloadLabs}
        />
      )}
      <Text style={s.tiny}>Collection times depend on your selected address and date.</Text>
    </>
  );
}
