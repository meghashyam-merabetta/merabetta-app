import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Image,
  ImageSourcePropType,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";
import {
  UNSUBSCRIBED_PREVIEW_HOMES,
  UNSUBSCRIBED_TOTAL_LABEL,
} from "../data/seniorLivingPreviews";
import {
  OldAgeHome,
  SeniorLivingService,
  SeniorLivingSubscription,
  enabledSeniorLivingKeys,
  isPreviewHomeId,
  seniorLivingApi,
  seniorLivingItemLabel,
} from "../services/senior-living-api";
import { colors, s } from "../theme";
import { SeniorLivingPartnerModal } from "./SeniorLivingPartnerModal";
import { Button, Card, Empty, Icon, Loader, Search } from "./ui";

const SERVICE_FILTERS: { key: "" | SeniorLivingService; label: string }[] = [
  { key: "", label: "All Services" },
  { key: "assistedLiving", label: "Assisted Living" },
  { key: "independentLiving", label: "Independent" },
  { key: "dementiaCare", label: "Dementia Care" },
  { key: "palliativeCare", label: "Palliative Care" },
  { key: "homeHospital", label: "Home Hospital" },
  { key: "dayCareServices", label: "Day Care" },
  { key: "meals", label: "Nutritious Meals" },
  { key: "recreationalActivities", label: "Activities" },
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

function enabledLabels(obj?: Record<string, boolean | string> | null): string[] {
  return enabledSeniorLivingKeys(obj).map((key) => seniorLivingItemLabel(obj, key));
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
  const [cityFilter, setCityFilter] = useState("");
  const [stateFilter, setStateFilter] = useState("");
  const [service, setService] = useState<"" | SeniorLivingService>("");
  const [pickerKind, setPickerKind] = useState<"state" | "city" | null>(null);

  const hasActiveSub =
    subscription?.status === "active" &&
    new Date(subscription.expiresAt).getTime() > Date.now();

  const load = useCallback(async () => {
    if (!hasActiveSub) {
      setHomes(UNSUBSCRIBED_PREVIEW_HOMES);
      setError("");
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await seniorLivingApi.listHomes({
        limit: 500,
      });
      setHomes(res.data || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load senior living homes.");
    } finally {
      setLoading(false);
    }
  }, [hasActiveSub]);

  useEffect(() => {
    void load();
  }, [load]);

  const scopedHomes = useMemo(() => {
    const unlocked = homes.filter((h) => !h.locked);
    if (hasActiveSub) {
      const limit = Math.min(subscription?.unlockLimit || 10, 10);
      return unlocked.slice(0, limit);
    }
    const locked = homes.filter((h) => h.locked);
    return [...unlocked.slice(0, 3), ...locked.slice(0, 6)];
  }, [homes, hasActiveSub, subscription?.unlockLimit]);

  const stateOptions = useMemo(
    () =>
      Array.from(
        new Set(scopedHomes.map((h) => h.state?.trim()).filter((v): v is string => Boolean(v)))
      ).sort(),
    [scopedHomes]
  );

  const cityOptions = useMemo(
    () =>
      Array.from(
        new Set(
          scopedHomes
            .filter((h) => !stateFilter || h.state?.toLowerCase() === stateFilter.toLowerCase())
            .map((h) => h.city?.trim())
            .filter((v): v is string => Boolean(v))
        )
      ).sort(),
    [scopedHomes, stateFilter]
  );

  const visibleHomes = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return scopedHomes.filter((home) => {
      if (stateFilter && (home.state ?? "").toLowerCase() !== stateFilter.toLowerCase()) {
        return false;
      }
      if (cityFilter && (home.city ?? "").toLowerCase() !== cityFilter.toLowerCase()) {
        return false;
      }
      if (service) {
        if (home.locked) return false;
        const val = home.servicesOffered?.[service];
        if (!val || val === "false" || val === "no") return false;
      }
      if (needle) {
        const hay = [
          home.city,
          home.state,
          home.organizationType,
          home.locked ? "" : home.homeName || home.name,
          home.locked ? "" : home.address,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [scopedHomes, q, cityFilter, stateFilter, service]);

  const hasFilters = Boolean(q.trim() || cityFilter || stateFilter || service);

  return (
    <View style={{ gap: 12 }}>
      <View style={[s.row, { justifyContent: "space-between", alignItems: "center", gap: 8 }]}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Senior Living</Text>
          <Text style={s.muted} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
            {hasActiveSub
              ? `List of ${scopedHomes.length} old age homes`
              : `${visibleHomes.length} of ${UNSUBSCRIBED_TOTAL_LABEL} homes`}
          </Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Chat on WhatsApp"
            onPress={() => {
              const msg = encodeURIComponent(
                "Hi Merabetta, I'm exploring senior living homes and need help."
              );
              void Linking.openURL(`https://wa.me/918999188267?text=${msg}`).catch(() => {});
            }}
            style={styles.chatPill}
          >
            <Icon name="logo-whatsapp" size={15} color="#117a52" />
            <Text style={styles.chatPillText}>Chat</Text>
          </Pressable>
          {isSignedIn && (
            <Pressable
              accessibilityRole="button"
              onPress={onOpenEnquiries}
              style={styles.enquiriesPill}
            >
              <Icon name="chatbubble-ellipses-outline" size={15} color={colors.purple} />
              <Text style={styles.enquiriesText}>Enquiries</Text>
            </Pressable>
          )}
        </View>
      </View>

      {!hasActiveSub && (
        <View style={styles.statsStrip}>
          <View style={styles.statsStripItem}>
            <Text style={styles.statsStripValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>40</Text>
            <Text style={styles.statsStripLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Homes</Text>
          </View>
          <View style={styles.statsStripDivider} />
          <View style={styles.statsStripItem}>
            <Text style={styles.statsStripValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>1</Text>
            <Text style={styles.statsStripLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>City</Text>
          </View>
          <View style={styles.statsStripDivider} />
          <View style={styles.statsStripItemWide}>
            <Text style={styles.statsStripValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>510</Text>
            <Text style={styles.statsStripLabel} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>Beds Available</Text>
          </View>
        </View>
      )}

      <Search
        value={q}
        onChange={setQ}
        placeholder="Search city or home name..."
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
              onPress={() => setService((cur) => (cur === item.key ? "" : item.key))}
              style={[styles.filterChip, active && styles.filterChipActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {(stateOptions.length > 0 || cityOptions.length > 0) && (
        <View style={styles.dropdownRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPickerKind("state")}
            style={[styles.dropdownBox, Boolean(stateFilter) && styles.dropdownBoxActive]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={styles.dropdownLabel}>STATE</Text>
              <Text style={styles.dropdownValue} numberOfLines={1}>
                {stateFilter || "All States"}
              </Text>
            </View>
            <Icon
              name="chevron-down"
              size={17}
              color={stateFilter ? colors.purple : colors.muted}
            />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            onPress={() => setPickerKind("city")}
            style={[styles.dropdownBox, Boolean(cityFilter) && styles.dropdownBoxActive]}
          >
            <View style={{ flex: 1, gap: 1 }}>
              <Text style={styles.dropdownLabel}>CITY</Text>
              <Text style={styles.dropdownValue} numberOfLines={1}>
                {cityFilter || "All Cities"}
              </Text>
            </View>
            <Icon
              name="chevron-down"
              size={15}
              color={cityFilter ? colors.purple : colors.muted}
            />
          </Pressable>
        </View>
      )}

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
          description="Try clearing your search or selecting another city, state, or care service."
          action="Reset filters"
          onPress={() => {
            setQ("");
            setCityFilter("");
            setStateFilter("");
            setService("");
          }}
        />
      ) : (
        <View style={{ gap: 18 }}>
          {visibleHomes.map((home) => {
            if (home.locked) {
              const previewSource =
                home.localImages?.[0] ??
                (home.image ? { uri: home.image } : pickLockedPreview(home.id));
              const locationHint = [home.city, home.state].filter(Boolean).join(", ");

              return (
                <View key={home.id} style={[styles.card, { position: "relative", minHeight: 375 }]}>
                  <View style={styles.mediaBox}>
                    {previewSource ? (
                      <Image
                        source={previewSource}
                        blurRadius={4}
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
                      <Icon name="lock-closed" size={20} color={colors.purple} />
                    </View>
                    <View style={styles.lockOrgPill}>
                      <Text style={styles.lockOrgText}>
                        {home.organizationType || "Senior Living"}
                      </Text>
                    </View>
                    {!!locationHint && <Text style={styles.lockLoc}>{locationHint}</Text>}
                    <Text style={styles.lockCopy}>
                      For full details of 10 senior living homes with monthly pricing and photos
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      onPress={onOpenSubscribe}
                      style={styles.ctaPill}
                    >
                      <Text style={styles.ctaText}>Subscribe to Unlock</Text>
                      <Icon name="arrow-forward" size={15} color="#fff" />
                    </Pressable>
                  </View>
                </View>
              );
            }

            const isPreview = isPreviewHomeId(home.id);
            const wished = wishedIds.includes(home.id);
            const coverUri = home.image || home.images?.[0] || home.facilityPhotographs?.[0];
            const coverSource: ImageSourcePropType | null =
              home.localImages?.[0] ?? (coverUri ? { uri: coverUri } : null);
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
                  {coverSource ? (
                    <Image source={coverSource} style={styles.mediaImg} />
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

                  {(isPreviewHomeId(home.id) || !!home.organizationType) && (
                    <View style={[styles.badge, styles.badgeRight]}>
                      <Text style={styles.badgeRightText}>
                        {isPreviewHomeId(home.id) ? "Demo Preview" : home.organizationType}
                      </Text>
                    </View>
                  )}

                  {!isPreview && (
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
                  )}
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

      <SeniorLivingPartnerBand />

      {/* State / City Dropdown Modal */}
      <Modal
        visible={pickerKind !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerKind(null)}
      >
        <View style={s.modal}>
          <Card>
            <Text style={s.title}>
              {pickerKind === "state" ? "Select State" : "Select City"}
            </Text>
            {pickerKind === "city" && !stateFilter ? (
              <View style={{ gap: 12 }}>
                <Text style={s.muted}>
                  Please select a state first to view its cities.
                </Text>
                <Button
                  label="Select State"
                  onPress={() => setPickerKind("state")}
                />
                <Button secondary label="Cancel" onPress={() => setPickerKind(null)} />
              </View>
            ) : (
              <>
                <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ gap: 6 }}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (pickerKind === "state") {
                        setStateFilter("");
                        setCityFilter("");
                      } else {
                        setCityFilter("");
                      }
                      setPickerKind(null);
                    }}
                    style={[
                      styles.pickerOption,
                      (pickerKind === "state" ? !stateFilter : !cityFilter) &&
                        styles.pickerOptionActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerOptionText,
                        (pickerKind === "state" ? !stateFilter : !cityFilter) &&
                          styles.pickerOptionTextActive,
                      ]}
                    >
                      {pickerKind === "state" ? "All States" : "All Cities"}
                    </Text>
                    {(pickerKind === "state" ? !stateFilter : !cityFilter) && (
                      <Icon name="checkmark" size={18} color={colors.purple} />
                    )}
                  </Pressable>

                  {(pickerKind === "state" ? stateOptions : cityOptions).map((opt) => {
                    const selected =
                      pickerKind === "state" ? stateFilter === opt : cityFilter === opt;
                    return (
                      <Pressable
                        key={opt}
                        accessibilityRole="button"
                        onPress={() => {
                          if (pickerKind === "state") {
                            setStateFilter(opt);
                            setCityFilter("");
                          } else {
                            setCityFilter(opt);
                          }
                          setPickerKind(null);
                        }}
                        style={[styles.pickerOption, selected && styles.pickerOptionActive]}
                      >
                        <Text
                          style={[
                            styles.pickerOptionText,
                            selected && styles.pickerOptionTextActive,
                          ]}
                        >
                          {opt}
                        </Text>
                        {selected && (
                          <Icon name="checkmark" size={18} color={colors.purple} />
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
                <Button secondary label="Cancel" onPress={() => setPickerKind(null)} />
              </>
            )}
          </Card>
        </View>
      </Modal>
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
  chatPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#e9f7f0",
    borderWidth: 1,
    borderColor: "#c8ebd9",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    gap: 5,
  },
  chatPillText: { fontSize: 12, fontWeight: "700", color: "#117a52" },
  statsStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#e5d9ee",
    paddingVertical: 9,
    paddingHorizontal: 14,
    gap: 8,
  },
  statsStripItem: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 4,
    flexShrink: 1,
  },
  statsStripItemWide: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    gap: 4,
    flexShrink: 1,
  },
  statsStripValue: { fontSize: 14.5, fontWeight: "800", color: colors.purple },
  statsStripLabel: { fontSize: 11.5, fontWeight: "600", color: colors.muted, flexShrink: 1 },
  statsStripDivider: { width: 1, height: 15, backgroundColor: "#e5d9ee" },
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
  lockedFakeBody: { padding: 16, paddingBottom: 28, gap: 10, opacity: 0.25 },
  lockOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(255,255,255,0.20)",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 20,
    paddingTop: 28,
    paddingBottom: 22,
    gap: 8,
  },
  lockIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 2,
  },
  lockOrgPill: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: "#fff4ec",
    borderWidth: 1,
    borderColor: "#f6d3bf",
  },
  lockOrgText: { fontSize: 11.5, fontWeight: "700", color: colors.orange },
  lockLoc: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.ink,
    backgroundColor: "rgba(255,255,255,0.82)",
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 999,
    overflow: "hidden",
  },
  lockCopy: {
    fontSize: 12.5,
    fontWeight: "600",
    color: "#111827",
    textAlign: "center",
    maxWidth: 270,
    lineHeight: 18,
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
  dropdownRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  dropdownBox: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    borderRadius: 12,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  dropdownBoxActive: {
    backgroundColor: "#faf6fe",
    borderColor: colors.purple,
  },
  dropdownLabel: {
    fontSize: 8.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    color: "#7c6b8d",
  },
  dropdownValue: { fontSize: 12.5, fontWeight: "700", color: colors.ink },
  pickerOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#faf7fc",
  },
  pickerOptionActive: {
    backgroundColor: colors.lavenderLight,
    borderWidth: 1,
    borderColor: colors.lavender,
  },
  pickerOptionText: { fontSize: 14, color: colors.ink },
  pickerOptionTextActive: { color: colors.purple, fontWeight: "700" },
  resetChip: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#fdecec",
    borderWidth: 1,
    borderColor: "#f5c2c0",
  },
  resetChipText: { fontSize: 12, fontWeight: "700", color: "#b42318" },
  partnerBand: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 9,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "#EADDF6",
    backgroundColor: "#F6EFFC",
    shadowColor: "#692288",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 2,
  },
  partnerArt: {
    width: 44,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  partnerDivider: {
    width: 1,
    alignSelf: "stretch",
    marginVertical: 2,
    backgroundColor: "#CBB8DC",
  },
  partnerBody: { flex: 1, minWidth: 0, gap: 1 },
  partnerEyebrow: {
    fontSize: 8.5,
    lineHeight: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
    color: "#7B1FA2",
  },
  partnerTitle: {
    fontSize: 15.5,
    lineHeight: 18.5,
    fontWeight: "800",
    color: "#1B0638",
  },
  partnerCopy: {
    fontSize: 9.5,
    lineHeight: 12,
    color: "#5B4E6D",
  },
  partnerCta: {
    flexShrink: 0,
    borderRadius: 999,
    overflow: "hidden",
    shadowColor: "#3B0059",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 3,
  },
  partnerCtaGradient: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  partnerCtaText: {
    fontSize: 9.5,
    lineHeight: 11.5,
    fontWeight: "800",
    color: "#FFFFFF",
    textAlign: "center",
  },
});

function PartnerHomeArt() {
  return (
    <Svg width={44} height={36} viewBox="0 0 64 52">
      {/* Ground line */}
      <Line x1="4" y1="45" x2="60" y2="45" stroke="#2D124D" strokeWidth="1.8" strokeLinecap="round" />
      {/* Left tree */}
      <Line x1="10" y1="45" x2="10" y2="34" stroke="#5D4037" strokeWidth="2" />
      <Circle cx="10" cy="30" r="6.5" fill="#7AC943" />
      <Circle cx="8.5" cy="28" r="3" fill="#9CE064" />
      {/* Right tree */}
      <Line x1="54" y1="45" x2="54" y2="36" stroke="#5D4037" strokeWidth="1.8" />
      <Circle cx="54" cy="33" r="5" fill="#7AC943" />
      <Circle cx="52.8" cy="31.5" r="2.2" fill="#9CE064" />
      {/* House body */}
      <Rect x="18" y="22" width="28" height="23" rx="1.5" fill="#F8E7FF" stroke="#8522AC" strokeWidth="1.5" />
      {/* Roof */}
      <Path d="M14 23 L32 8 L50 23" fill="#F3D5FF" stroke="#8522AC" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Heart in gable */}
      <Path
        d="M32 20.5 C32 20.5 28.5 18.2 28.5 16.1 C28.5 14.9 29.4 14.1 30.4 14.1 C31.1 14.1 31.7 14.5 32 15.1 C32.3 14.5 32.9 14.1 33.6 14.1 C34.6 14.1 35.5 14.9 35.5 16.1 C35.5 18.2 32 20.5 32 20.5 Z"
        fill="#FFFFFF"
        stroke="#8522AC"
        strokeWidth="1.2"
      />
      {/* Door */}
      <Rect x="29" y="33" width="6" height="12" rx="1" fill="#8522AC" />
      {/* Windows */}
      <Rect x="21" y="26" width="4.5" height="4.5" rx="0.8" fill="#D5A6F0" />
      <Rect x="38.5" y="26" width="4.5" height="4.5" rx="0.8" fill="#D5A6F0" />
      <Rect x="21" y="34" width="4.5" height="4.5" rx="0.8" fill="#D5A6F0" />
      <Rect x="38.5" y="34" width="4.5" height="4.5" rx="0.8" fill="#D5A6F0" />
    </Svg>
  );
}

export function SeniorLivingPartnerBand() {
  const [partnerOpen, setPartnerOpen] = useState(false);
  return (
    <>
      <View style={styles.partnerBand}>
        <View style={styles.partnerArt}>
          <PartnerHomeArt />
        </View>
        <View style={styles.partnerDivider} />
        <View style={styles.partnerBody}>
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={styles.partnerEyebrow}>
            FOR OLD-AGE HOMES &amp; TRUSTS
          </Text>
          <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.84} style={styles.partnerTitle}>
            Do you run an old-age home?
          </Text>
          <Text numberOfLines={2} style={styles.partnerCopy}>
            List your home on Merabetta and connect with families looking for senior care.
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Partner With Us"
          hitSlop={6}
          onPress={() => setPartnerOpen(true)}
          style={({ pressed }) => [styles.partnerCta, pressed && { opacity: 0.85 }]}
        >
          <LinearGradient
            colors={["#600B84", "#3B0059"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.partnerCtaGradient}
          >
            <Text style={styles.partnerCtaText}>Partner{"\n"}With Us →</Text>
          </LinearGradient>
        </Pressable>
      </View>
      <SeniorLivingPartnerModal
        visible={partnerOpen}
        onClose={() => setPartnerOpen(false)}
      />
    </>
  );
}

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
