import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  ImageSourcePropType,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  OldAgeHome,
  SeniorLivingService,
  SeniorLivingSubscription,
  seniorLivingApi,
} from "../services/senior-living-api";
import { colors, s } from "../theme";
import { Button, Card, Empty, Icon, Loader, Search } from "./ui";

const SERVICE_FILTERS: { key: "" | SeniorLivingService; label: string }[] = [
  { key: "", label: "All" },
  { key: "assistedLiving", label: "Assisted Living" },
  { key: "independentLiving", label: "Independent" },
  { key: "dementiaCare", label: "Dementia Care" },
  { key: "palliativeCare", label: "Palliative Care" },
  { key: "dayCareServices", label: "Day Care" },
  { key: "homeHospital", label: "Home Hospital" },
];

/**
 * Drop your local preview images here for locked cards, e.g.:
 *   require("../../assets/images/senior-living-1.jpg"),
 * When empty, locked cards still render the blurred card layout with a soft lavender backdrop.
 */
const LOCKED_PREVIEW_IMAGES: ImageSourcePropType[] = [
  require("../../assets/images/senior-living/preview-1.jpg"),
  require("../../assets/images/senior-living/preview-2.jpg"),
  require("../../assets/images/senior-living/preview-3.jpg"),
  require("../../assets/images/senior-living/preview-4.jpg"),
  require("../../assets/images/senior-living/preview-5.jpg"),
  require("../../assets/images/senior-living/preview-6.jpg"),
  require("../../assets/images/senior-living/preview-7.jpg"),
];

function pickLockedPreview(id: string): ImageSourcePropType | null {
  if (!LOCKED_PREVIEW_IMAGES.length) return null;
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return LOCKED_PREVIEW_IMAGES[hash % LOCKED_PREVIEW_IMAGES.length];
}

function enabledLabels(obj?: Record<string, boolean> | null): string[] {
  if (!obj) return [];
  return Object.entries(obj)
    .filter(([, enabled]) => Boolean(enabled))
    .map(([key]) =>
      key
        .replace(/([A-Z])/g, " $1")
        .replace(/^./, (c) => c.toUpperCase())
        .trim()
    );
}

function formatTariffRange(home: OldAgeHome): { min: number; max: number } | null {
  const pricing = home.facilityPricing;
  if (!pricing) return null;
  const mins: number[] = [];
  const maxs: number[] = [];
  for (const val of Object.values(pricing)) {
    if (typeof val?.from === "number" && val.from > 0) mins.push(val.from);
    if (typeof val?.to === "number" && val.to > 0) maxs.push(val.to);
  }
  if (!mins.length && !maxs.length) return null;
  const min = mins.length ? Math.min(...mins) : Math.min(...maxs);
  const max = maxs.length ? Math.max(...maxs) : min;
  return { min, max };
}

type Props = {
  isSignedIn: boolean;
  subscription: SeniorLivingSubscription | null;
  wishedIds: string[];
  onToggleWish: (homeId: string) => void;
  onOpenHome: (homeId: string) => void;
  onOpenSubscribe: () => void;
  onOpenEnquiries: () => void;
};

export function SeniorLivingDirectory({
  isSignedIn,
  subscription,
  wishedIds,
  onToggleWish,
  onOpenHome,
  onOpenSubscribe,
  onOpenEnquiries,
}: Props) {
  const [homes, setHomes] = useState<OldAgeHome[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [service, setService] = useState<"" | SeniorLivingService>("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await seniorLivingApi.listHomes({
        limit: 100,
        q: q.trim() || undefined,
        service: service || undefined,
      });
      setHomes(res.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load senior living homes.");
    } finally {
      setLoading(false);
    }
  }, [q, service]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, q ? 300 : 0);
    return () => clearTimeout(timer);
  }, [load, q]);

  const hasActiveSub =
    subscription?.status === "active" &&
    new Date(subscription.expiresAt).getTime() > Date.now();

  // Enforce strict visibility rules:
  // - Without subscription: max 3 unlocked (Trust/NGO) + max 6 locked/blurred cards.
  // - With active subscription: max 10 unlocked homes, zero locked/blurred cards.
  const visibleHomes = useMemo(() => {
    const unlocked = homes.filter((h) => !h.locked);
    if (hasActiveSub) {
      const limit = Math.min(subscription?.unlockLimit || 10, 10);
      return unlocked.slice(0, limit);
    }
    const locked = homes.filter((h) => h.locked);
    return [...unlocked.slice(0, 3), ...locked.slice(0, 6)];
  }, [homes, hasActiveSub, subscription?.unlockLimit]);

  return (
    <View style={{ gap: 16 }}>
      <View style={[s.row, { justifyContent: "space-between", alignItems: "center" }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Senior Living</Text>
          <Text style={s.muted}>
            {hasActiveSub
              ? `${visibleHomes.length} unlocked homes near ${subscription?.city || "you"}`
              : "3 free trusted homes · Unlock more with Senior Living Plus"}
          </Text>
        </View>
        {isSignedIn && (
          <Pressable
            accessibilityRole="button"
            onPress={onOpenEnquiries}
            style={styles.enquiriesPill}
          >
            <Icon name="chatbubble-ellipses-outline" size={16} color={colors.purple} />
            <Text style={styles.enquiriesText}>My Enquiries</Text>
          </Pressable>
        )}
      </View>

      <Search
        value={q}
        onChange={setQ}
        placeholder="Search city, state, or unlocked home name..."
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {SERVICE_FILTERS.map((item) => {
          const active = service === item.key;
          return (
            <Pressable
              key={item.label}
              accessibilityRole="button"
              onPress={() => setService(item.key)}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {loading ? (
        <Loader label="Loading senior living homes…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button secondary label="Retry" onPress={load} />
        </Card>
      ) : !visibleHomes.length ? (
        <Empty
          title="No homes found"
          description="Try clearing your search or selecting another care service."
          action="Reset filters"
          onPress={() => {
            setQ("");
            setService("");
          }}
        />
      ) : (
        <View style={{ gap: 18 }}>
          {visibleHomes.map((home) => {
            if (home.locked) {
              const previewSource = home.image
                ? { uri: home.image }
                : pickLockedPreview(home.id);
              const locationHint = [home.city, home.state].filter(Boolean).join(", ");

              return (
                <View key={home.id} style={[styles.card, styles.cardLocked]}>
                  <View style={styles.mediaBox}>
                    {previewSource ? (
                      <Image
                        source={previewSource}
                        blurRadius={6}
                        style={styles.mediaImg}
                      />
                    ) : (
                      <View style={styles.mediaPlaceholder}>
                        <Icon name="business-outline" size={40} color="#c5b4d8" />
                      </View>
                    )}
                  </View>

                  <View style={styles.lockedFakeBody}>
                    <Text style={styles.cardTitle}>Senior Living Residence</Text>
                    <View style={styles.locRow}>
                      <Icon name="location-outline" size={15} color={colors.orange} />
                      <Text style={styles.locText}>
                        {locationHint || "Location details locked"}
                      </Text>
                    </View>
                    <View style={styles.pricePill}>
                      <Text style={styles.priceBold}>₹XX,XXX – ₹XX,XXX</Text>
                      <Text style={styles.priceSub}>/ month</Text>
                    </View>
                  </View>

                  <View style={styles.lockOverlay}>
                    <View style={styles.lockIconBox}>
                      <Icon name="lock-closed" size={22} color={colors.purple} />
                    </View>
                    <View style={styles.lockOrgPill}>
                      <Text style={styles.lockOrgText}>
                        {home.organizationType || "Senior Living"}
                      </Text>
                    </View>
                    {!!locationHint && <Text style={styles.lockLoc}>{locationHint}</Text>}
                    <Text style={styles.lockCopy}>
                      Unlock full details, monthly pricing &amp; photos
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={onOpenSubscribe}
                      style={styles.ctaPill}
                    >
                      <Text style={styles.ctaText}>Unlock with Subscription</Text>
                      <Icon name="arrow-forward" size={15} color="#fff" />
                    </Pressable>
                  </View>
                </View>
              );
            }

            const wished = wishedIds.includes(home.id);
            const cover = home.image || home.images?.[0] || home.facilityPhotographs?.[0];
            const available = home.availableCapacity ?? 0;
            const isFull = available <= 0;
            const tariff = formatTariffRange(home);
            const services = enabledLabels(home.servicesOffered);
            const medical = enabledLabels(home.medicalFacilities);

            return (
              <Pressable
                key={home.id}
                accessibilityRole="button"
                onPress={() => onOpenHome(home.id)}
                style={styles.card}
              >
                <View style={styles.mediaBox}>
                  {cover ? (
                    <Image source={{ uri: cover }} style={styles.mediaImg} />
                  ) : (
                    <View style={styles.mediaPlaceholder}>
                      <Icon name="business-outline" size={44} color={colors.purple} />
                    </View>
                  )}

                  <View style={[styles.badge, styles.badgeLeft, isFull && styles.badgeFull]}>
                    <Text style={[styles.badgeLeftText, isFull && styles.badgeFullText]}>
                      {isFull ? "No beds available" : `${available} beds available`}
                    </Text>
                  </View>

                  {!!home.organizationType && (
                    <View style={[styles.badge, styles.badgeRight]}>
                      <Text style={styles.badgeRightText}>{home.organizationType}</Text>
                    </View>
                  )}

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={wished ? "Remove from saved homes" : "Save home"}
                    hitSlop={10}
                    onPress={(e) => {
                      e.stopPropagation?.();
                      onToggleWish(home.id);
                    }}
                    style={[styles.wishBtn, wished && styles.wishBtnSaved]}
                  >
                    <Icon
                      name={wished ? "heart" : "heart-outline"}
                      size={18}
                      color={wished ? "#fff" : colors.ink}
                    />
                  </Pressable>
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {home.homeName || home.name || "Senior Living Residence"}
                  </Text>

                  <View style={styles.locRow}>
                    <Icon name="location-outline" size={15} color={colors.orange} />
                    <Text style={styles.locText} numberOfLines={1}>
                      {[
                        home.city && home.state ? `${home.city}, ${home.state}` : home.subtitle,
                        home.pinCode,
                        home.yearEstablished ? `Est. ${home.yearEstablished}` : "",
                      ]
                        .filter(Boolean)
                        .join(" • ")}
                    </Text>
                  </View>

                  {tariff && (
                    <View style={styles.pricePill}>
                      <Text style={styles.priceBold}>
                        ₹{tariff.min.toLocaleString("en-IN")}
                        {tariff.max > tariff.min
                          ? ` – ₹${tariff.max.toLocaleString("en-IN")}`
                          : ""}
                      </Text>
                      <Text style={styles.priceSub}>/ month</Text>
                    </View>
                  )}

                  {services.length > 0 && (
                    <View style={styles.tagsRow}>
                      {services.slice(0, 3).map((tag) => (
                        <View key={tag} style={styles.tag}>
                          <Text style={styles.tagText}>{tag}</Text>
                        </View>
                      ))}
                      {services.length > 3 && (
                        <View style={[styles.tag, styles.tagMore]}>
                          <Text style={styles.tagMoreText}>+{services.length - 3}</Text>
                        </View>
                      )}
                    </View>
                  )}

                  {medical.length > 0 && (
                    <View style={styles.medRow}>
                      <Icon name="medkit-outline" size={14} color="#117a52" />
                      <Text style={styles.medText} numberOfLines={1}>
                        {medical.slice(0, 3).join(" · ")}
                      </Text>
                    </View>
                  )}

                  <View style={styles.cardFoot}>
                    <Text style={styles.capacityText}>
                      Capacity:{" "}
                      <Text style={{ fontWeight: "700", color: colors.ink }}>
                        {home.totalCapacity ?? "--"}
                      </Text>{" "}
                      beds
                    </Text>
                    <View style={styles.ctaPillSmall}>
                      <Text style={styles.ctaTextSmall}>View Details</Text>
                      <Icon name="arrow-forward" size={14} color="#fff" />
                    </View>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  enquiriesPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: colors.lavenderLight,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  enquiriesText: { fontSize: 12, fontWeight: "700", color: colors.purple },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.line,
  },
  filterChipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  filterText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  filterTextActive: { color: "#fff" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#e5d9ee",
    overflow: "hidden",
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  cardLocked: { position: "relative", minHeight: 280 },
  mediaBox: {
    width: "100%",
    aspectRatio: 16 / 9,
    backgroundColor: "#f4edf9",
    position: "relative",
  },
  mediaImg: { width: "100%", height: "100%", resizeMode: "cover" },
  mediaPlaceholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f4edf9",
  },
  badge: {
    position: "absolute",
    top: 12,
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 2,
  },
  badgeLeft: { left: 12, backgroundColor: "#e9f7f0" },
  badgeLeftText: { fontSize: 11.5, fontWeight: "700", color: "#117a52" },
  badgeFull: { backgroundColor: "#fdecec" },
  badgeFullText: { color: "#b42318" },
  badgeRight: { right: 12, backgroundColor: "#fff" },
  badgeRightText: { fontSize: 11.5, fontWeight: "700", color: colors.ink },
  wishBtn: {
    position: "absolute",
    right: 12,
    bottom: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 4,
    elevation: 2,
  },
  wishBtnSaved: { backgroundColor: colors.orange },
  cardBody: { padding: 16, gap: 10 },
  cardTitle: { fontSize: 18, fontWeight: "700", color: colors.ink, lineHeight: 23 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  locText: { fontSize: 13, color: colors.muted, flex: 1 },
  pricePill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "baseline",
    gap: 5,
    backgroundColor: "#fff4ec",
    borderWidth: 1,
    borderColor: "#f6d3bf",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  priceBold: { fontSize: 15, fontWeight: "700", color: colors.ink },
  priceSub: { fontSize: 12, color: colors.muted },
  tagsRow: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  tag: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: "#f4edf9",
    borderWidth: 1,
    borderColor: "#e5d9ee",
  },
  tagText: { fontSize: 11.5, fontWeight: "600", color: colors.purple },
  tagMore: { backgroundColor: "#f2f3f6", borderColor: "#e6e8ee" },
  tagMoreText: { fontSize: 11.5, fontWeight: "600", color: colors.muted },
  medRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  medText: { fontSize: 12.5, fontWeight: "600", color: "#117a52", flex: 1 },
  cardFoot: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 12,
    marginTop: 2,
    borderTopWidth: 1,
    borderTopColor: "#f0e8f6",
  },
  capacityText: { fontSize: 13, color: colors.muted },
  ctaPillSmall: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: colors.orange,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  ctaTextSmall: { fontSize: 13, fontWeight: "700", color: "#fff" },
  lockedFakeBody: { padding: 16, gap: 10, opacity: 0.28 },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255,255,255,0.50)",
    alignItems: "center",
    justifyContent: "center",
    padding: 22,
    gap: 10,
  },
  lockIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 2,
  },
  lockOrgPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: "#fff4ec",
    borderWidth: 1,
    borderColor: "#f6d3bf",
  },
  lockOrgText: { fontSize: 12, fontWeight: "700", color: colors.orange },
  lockLoc: { fontSize: 14, fontWeight: "700", color: colors.ink },
  lockCopy: {
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    maxWidth: 260,
    lineHeight: 19,
  },
  ctaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.orange,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  ctaText: { fontSize: 13.5, fontWeight: "700", color: "#fff" },
});

export function SeniorLivingSavedHomes({
  wishedIds,
  onToggleWish,
  onOpenHome,
}: {
  wishedIds: string[];
  onToggleWish: (homeId: string) => void;
  onOpenHome: (homeId: string) => void;
}) {
  const [homes, setHomes] = useState<OldAgeHome[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!wishedIds.length) {
      setHomes([]);
      return;
    }
    let active = true;
    setLoading(true);
    seniorLivingApi
      .listHomes({ limit: 500 })
      .then((res) => {
        if (!active) return;
        const set = new Set(wishedIds);
        setHomes((res.data || []).filter((h) => set.has(h.id) && !h.locked));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [wishedIds]);

  if (!wishedIds.length) return null;
  if (loading && !homes.length) return <Loader label="Loading saved homes…" />;
  if (!homes.length) return null;

  return (
    <View style={{ gap: 12 }}>
      <Text style={s.heading}>Saved Senior Living Homes</Text>
      {homes.map((home) => {
        const cover = home.image || home.images?.[0] || home.facilityPhotographs?.[0];
        return (
          <Pressable
            key={home.id}
            accessibilityRole="button"
            onPress={() => onOpenHome(home.id)}
          >
            <Card>
              <View style={[s.row, { alignItems: "center" }]}>
                {cover ? (
                  <Image
                    source={{ uri: cover }}
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      backgroundColor: colors.lavenderLight,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: 64,
                      height: 64,
                      borderRadius: 12,
                      backgroundColor: colors.lavenderLight,
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="business-outline" size={24} color={colors.purple} />
                  </View>
                )}
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={s.heading} numberOfLines={2}>
                    {home.homeName || home.name}
                  </Text>
                  <Text style={s.muted}>
                    {[home.city, home.state].filter(Boolean).join(", ")}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Remove from saved homes"
                  hitSlop={10}
                  onPress={(e) => {
                    e.stopPropagation?.();
                    onToggleWish(home.id);
                  }}
                >
                  <Icon name="heart" size={22} color={colors.orange} />
                </Pressable>
              </View>
            </Card>
          </Pressable>
        );
      })}
    </View>
  );
}
