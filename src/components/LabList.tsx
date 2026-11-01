import { ResponsiveText as Text } from './ResponsiveText';
import { CampaignBanner } from "./CampaignBanner";
import React, { useState } from "react";
import { Image, Pressable, View } from 'react-native';
import { useCatalog } from "../services/catalog-context";
import { asset } from "../services/assets";
import { Button, Card, Empty, Icon, Search, Section, Loader } from "./ui";
import { colors, s } from "../theme";
export function LabList({ onSelect }: { onSelect: (id: string) => void }) {
  const { labDirectory: labs, tests, labLoading, labError, reloadLabs } = useCatalog();
  const [query, setQuery] = useState("");
  const filtered = labs
    .filter((l) =>
      (l.name + " " + l.city).toLowerCase().includes(query.trim().toLowerCase()),
    )
    .sort((a, b) => Number(b.active) - Number(a.active));
  return (
    <>
      <CampaignBanner variant="labs" bannerKey="labs-list" />
      <Search
        value={query}
        onChange={setQuery}
        placeholder="Search labs by name or city..."
      />
      <Section title="Choose your lab" action={`${filtered.length} labs`} />
      {labLoading && <Loader label="Loading lab tests..." />}
      {!!labError && <Card><Text accessibilityRole="alert" style={s.error}>{labError}</Text><Button secondary label="Retry lab tests" onPress={reloadLabs} /></Card>}
      {filtered.map((l) => {
        const available = tests.filter((t) => t.labId === l.id);
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            accessibilityLabel={`Select ${l.name}`}
            disabled={!l.active || l.id !== "redcliffe"}
            accessibilityState={{ disabled: !l.active || l.id !== "redcliffe" }}
            aria-disabled={!l.active || l.id !== "redcliffe"}
            style={({ pressed }) => ({ opacity: l.active && l.id === "redcliffe" ? pressed ? 0.75 : 1 : 0.5 })}
            onPress={() => { if (l.active && l.id === "redcliffe") onSelect(l.id); }}
          >
            <Card>
              <View style={s.row}>
                <View
                  style={{
                    backgroundColor: l.id === "redcliffe" ? "#FFFFFF" : l.bg,
                    borderRadius: 16,
                    padding: l.id === "redcliffe" ? 6 : 10,
                    flexShrink: 0,
                    ...(l.id === "redcliffe" ? { borderWidth: 1, borderColor: colors.line } : {}),
                  }}
                >
                  <Image
                    source={l.id === "redcliffe" ? require("../../assets/images/merabetta-logo.png") : asset(l.image)}
                    resizeMode="contain"
                    accessibilityLabel={`${l.name} logo`}
                    style={l.id === "redcliffe" ? { width: 108, height: 78 } : { width: 52, height: 52, borderRadius: 10 }}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.heading}>{l.name}</Text>
                  {l.id === "redcliffe" && <Text style={{ fontSize: 9, color: colors.muted }}>powered by redcliffe</Text>}
                  <Text style={s.tiny}>{l.description}</Text>
                </View>
                <Icon name="chevron-forward" color={l.color} />
              </View>
              <View style={[s.between, { flexWrap: "wrap" }]}>
                <View style={s.badge}>
                  <Text style={s.badgeText}>
                    {available.length} tests & packages
                  </Text>
                </View>
              </View>
              <Text style={s.tiny}>
                {!l.active || l.id !== "redcliffe" ? "Currently unavailable" : l.homeCollection
                  ? "Home collection available"
                  : "Visit the lab for sample collection"}
              </Text>
            </Card>
          </Pressable>
        );
      })}
      {!filtered.length && (
        <Empty
          title="No labs found"
          description="Try a different name or city."
          action="Clear search"
          onPress={() => setQuery("")}
        />
      )}
      <Text style={s.tiny}>Collection times depend on your selected address and date.</Text>
    </>
  );
}
