import React, { useState } from "react";
import { Image, Pressable, Text, View } from "react-native";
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
      <Card style={{ backgroundColor: colors.lavenderLight }}>
        <View style={s.row}>
          <Icon name="flask-outline" size={36} color={colors.accent} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={s.title}>Your health. Your choice.</Text>
            <Text style={s.muted}>
              Choose a lab to explore its tests, packages and prices.
            </Text>
          </View>
        </View>
      </Card>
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
        const cheapest = available.reduce<(typeof available)[number] | undefined>(
          (lowest, test) => !lowest || test.price < lowest.price ? test : lowest, undefined,
        );
        const minimum = cheapest?.price ?? null;
        return (
          <Pressable
            key={l.id}
            accessibilityRole="button"
            accessibilityLabel={`Select ${l.name}`}
            disabled={!l.active || l.id !== "redcliffe"}
            accessibilityState={{ disabled: !l.active || l.id !== "redcliffe" }}
            aria-disabled={!l.active || l.id !== "redcliffe"}
            style={{ opacity: l.active && l.id === "redcliffe" ? 1 : 0.5 }}
            onPress={() => { if (l.active && l.id === "redcliffe") onSelect(l.id); }}
          >
            <Card>
              <View style={s.row}>
                <View
                  style={{
                    backgroundColor: l.bg,
                    borderRadius: 16,
                    padding: 10,
                  }}
                >
                  <Image
                    source={asset(l.image)}
                    style={{ width: 52, height: 52, borderRadius: 10 }}
                  />
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={s.heading}>{l.name}</Text>
                  <Text style={s.muted}>
                    {l.city} · ★ {l.rating}
                  </Text>
                  <Text style={s.tiny}>{l.description}</Text>
                </View>
                <Icon name="chevron-forward" color={l.color} />
              </View>
              <View style={s.between}>
                <View style={s.badge}>
                  <Text style={s.badgeText}>
                    {available.length} tests & packages
                  </Text>
                </View>
                <Text style={[s.text, { fontWeight: "700", color: l.color }]}>
                  {minimum === null ? "Coming soon" : `From ₹${minimum}`}
                </Text>
              </View>
              {cheapest && <Text style={s.muted}>From price: {cheapest.name}</Text>}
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
