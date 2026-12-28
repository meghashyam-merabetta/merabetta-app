import React, { useCallback, useEffect, useState } from "react";
import {
  Image,
  ImageSourcePropType,
  Linking,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { UNSUBSCRIBED_PREVIEW_HOMES } from "../data/seniorLivingPreviews";
import { ApiError } from "../services/customer-api";
import {
  OldAgeHome,
  enabledSeniorLivingKeys,
  isPreviewHomeId,
  seniorLivingApi,
  seniorLivingItemLabel,
} from "../services/senior-living-api";
import { colors, s } from "../theme";
import { Button, Card, Icon, Loader, type IconName } from "./ui";

type Props = {
  homeId: string;
  hasSubscription?: boolean;
  wished: boolean;
  onToggleWish: (homeId: string) => void;
  onBack: () => void;
  onNeedSubscription: () => void;
  onOpenEnquiry: (home: OldAgeHome) => void;
};

function formatLabel(key: string): string {
  if (key === "meals") return "Nutritious Meals";
  return key
    .replace(/([A-Z])/g, " $1")
    .replace(/^./, (c) => c.toUpperCase())
    .trim();
}

function medicalIcon(key: string): IconName {
  const lower = key.toLowerCase();
  if (lower.includes("doctor")) return "person-outline";
  if (lower.includes("nurs")) return "heart-outline";
  if (lower.includes("emerg")) return "medkit-outline";
  if (lower.includes("physio")) return "walk-outline";
  return "checkmark-circle-outline";
}

function safeWebsiteUrl(value?: string | null): string {
  if (!value) return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

export function SeniorLivingHomeDetail({
  homeId,
  hasSubscription = false,
  wished,
  onToggleWish,
  onBack,
  onNeedSubscription,
  onOpenEnquiry,
}: Props) {
  const [home, setHome] = useState<OldAgeHome | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lockedError, setLockedError] = useState(false);
  const [photoIndex, setPhotoIndex] = useState<number | null>(null);

  const load = useCallback(async () => {
    const previewHome = UNSUBSCRIBED_PREVIEW_HOMES.find(
      (item) => item.id === homeId && !item.locked
    );
    if (previewHome) {
      setHome(previewHome);
      setError("");
      setLockedError(false);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError("");
    setLockedError(false);
    try {
      const res = await seniorLivingApi.getHome(homeId);
      setHome(res.data);
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        setLockedError(true);
      } else {
        setError(e instanceof Error ? e.message : "Could not load home details.");
      }
    } finally {
      setLoading(false);
    }
  }, [homeId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <Loader label="Loading home details…" />;
  }

  if (lockedError) {
    return (
      <View style={styles.gateCard}>
        <View style={styles.gateIcon}>
          <Icon name="lock-closed" size={26} color={colors.purple} />
        </View>
        <Text style={s.title}>Subscription Required</Text>
        <Text style={[s.muted, { textAlign: "center" }]}>
          This senior living home is locked. Subscribe to Senior Living Plus to view full details,
          monthly pricing, and send an enquiry.
        </Text>
        <Button label="Subscribe to Unlock" onPress={onNeedSubscription} />
        <Button secondary label="Back to Homes" onPress={onBack} />
      </View>
    );
  }

  if (error || !home) {
    return (
      <Card>
        <Text style={s.error}>{error || "Old age home not found."}</Text>
        <Button secondary label="Retry" onPress={load} />
        <Button secondary label="Back" onPress={onBack} />
      </Card>
    );
  }

  const isPreview = isPreviewHomeId(home.id);
  const remotePhotos = home.images?.length
    ? home.images
    : home.facilityPhotographs?.length
      ? home.facilityPhotographs
      : home.image
        ? [home.image]
        : [];
  const photoSources: ImageSourcePropType[] = home.localImages?.length
    ? home.localImages
    : remotePhotos.map((uri) => ({ uri }));

  const totalBeds = home.totalCapacity ?? 0;
  const availableBeds = home.availableCapacity ?? 0;
  const residentsCount =
    home.currentResidents ?? Math.max(0, totalBeds - availableBeds);

  // Separate priced services (> 0) from unpriced/included services ("ALSO OFFER")
  const pricingEntries = Object.entries(home.facilityPricing || {}).filter(
    ([, range]) => (range?.from ?? 0) > 0 || (range?.to ?? 0) > 0
  );
  const pricedKeys = new Set(pricingEntries.map(([k]) => k));
  const alsoOfferKeys = enabledSeniorLivingKeys(home.servicesOffered).filter(
    (k) => !pricedKeys.has(k)
  );
  const medicalKeys = enabledSeniorLivingKeys(home.medicalFacilities);

  const tariffMin = pricingEntries.length
    ? Math.min(...pricingEntries.map(([, r]) => r.from ?? r.to ?? 0).filter((n) => n > 0))
    : 0;
  const tariffMax = pricingEntries.length
    ? Math.max(...pricingEntries.map(([, r]) => r.to ?? r.from ?? 0).filter((n) => n > 0))
    : 0;

  const shortAddr = [home.city, home.state, home.pinCode]
    .filter(Boolean)
    .join(", ");
  const fullAddr = [home.address, home.city, home.state, home.pinCode]
    .filter(Boolean)
    .join(", ");
  const websiteHref = safeWebsiteUrl(home.website);

  const openMaps = () => {
    const query = isPreview
      ? encodeURIComponent(home.city || "Pune")
      : typeof home.latitude === "number" && typeof home.longitude === "number"
        ? `${home.latitude},${home.longitude}`
        : encodeURIComponent(
            [home.homeName || home.name, fullAddr].filter(Boolean).join(", ")
          );
    void Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${query}`).catch(
      () => {}
    );
  };

  const openWhatsApp = () => {
    const homeTitle = home.homeName || home.name || "this senior living home";
    const loc = [home.city, home.state].filter(Boolean).join(", ");
    const msg = encodeURIComponent(
      `Hi Merabetta, I liked ${homeTitle}${loc ? ` (${loc})` : ""} and would like to know more about availability and admission.`
    );
    void Linking.openURL(`https://wa.me/918999188267?text=${msg}`).catch(() => {});
  };

  return (
    <View style={{ gap: 16 }}>
      {/* Chips, Home Name & Location (distinct from Tariff & Gallery) */}
      <View style={{ gap: 10 }}>
        <View style={styles.chips}>
          {!!home.organizationType && (
            <View style={[styles.chip, styles.chipOrange]}>
              <Text style={styles.chipOrangeText}>{home.organizationType}</Text>
            </View>
          )}
          {home.yearEstablished ? (
            <View style={styles.chip}>
              <Text style={styles.chipText}>Est. {home.yearEstablished}</Text>
            </View>
          ) : null}
          <View style={[styles.chip, styles.chipGreen]}>
            <Text style={styles.chipGreenText}>
              {availableBeds > 0 ? `${availableBeds} beds available` : "Full"}
            </Text>
          </View>
        </View>

        <Text style={styles.homeTitle}>{home.homeName || home.name}</Text>

        {!!shortAddr && (
          <View style={styles.addrRow}>
            <Icon name="location-outline" size={16} color={colors.orange} />
            <Text style={styles.addrText}>{shortAddr}</Text>
          </View>
        )}
      </View>

      {/* Standalone Monthly Tariff Range Card */}
      {tariffMin > 0 && (
        <View style={styles.tariffCard}>
          <Text style={styles.tariffLabel}>MONTHLY CARE CHARGES</Text>
          <View style={styles.ratePrice}>
            <Text style={styles.tariffAmount}>
              ₹{tariffMin.toLocaleString("en-IN")}
              {tariffMax > tariffMin ? ` – ₹${tariffMax.toLocaleString("en-IN")}` : ""}
            </Text>
            <Text style={styles.tariffUnit}>/ month</Text>
          </View>
        </View>
      )}

      {/* Photo Collage Gallery with Overlay Save Button */}
      <View style={styles.collageContainer}>
        {photoSources.length > 0 ? (
          <View style={styles.collageWrap}>
            {photoSources.length === 1 ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setPhotoIndex(0)}
                style={styles.collageSingle}
              >
                <Image source={photoSources[0]} style={styles.collageImg} />
              </Pressable>
            ) : photoSources.length === 2 ? (
              <View style={styles.collageRow}>
                {photoSources.slice(0, 2).map((source, idx) => (
                  <Pressable
                    key={idx}
                    accessibilityRole="button"
                    onPress={() => setPhotoIndex(idx)}
                    style={styles.collageHalf}
                  >
                    <Image source={source} style={styles.collageImg} />
                  </Pressable>
                ))}
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPhotoIndex(0)}
                  style={styles.collageHero}
                >
                  <Image source={photoSources[0]} style={styles.collageImg} />
                </Pressable>
                <View style={styles.collageRow}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPhotoIndex(1)}
                    style={styles.collageHalf}
                  >
                    <Image source={photoSources[1]} style={styles.collageImg} />
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => setPhotoIndex(2)}
                    style={styles.collageHalf}
                  >
                    <Image source={photoSources[2]} style={styles.collageImg} />
                    <View style={styles.viewAllPill}>
                      <Text style={styles.viewAllText}>
                        View all {photoSources.length} photos
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.galleryPlaceholder}>
            <Icon name="business-outline" size={44} color={colors.purple} />
          </View>
        )}

        {!isPreview && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={wished ? "Remove from saved homes" : "Save home"}
            hitSlop={10}
            onPress={() => onToggleWish(home.id)}
            style={[styles.wishOverlayBtn, wished && styles.wishOverlayBtnSaved]}
          >
            <Icon
              name={wished ? "heart" : "heart-outline"}
              size={18}
              color={wished ? "#fff" : colors.ink}
            />
          </Pressable>
        )}
      </View>

      {/* 3-Box Capacity Card: CAPACITY | RESIDENTS | BEDS */}
      <View style={styles.panel}>
        <Text style={styles.eyebrow}>CAPACITY & AVAILABILITY</Text>
        <View style={styles.capRow}>
          <View style={styles.capBox}>
            <Text style={styles.capLabel}>CAPACITY</Text>
            <Text style={styles.capVal}>{home.totalCapacity ?? "--"}</Text>
          </View>
          <View style={styles.capBox}>
            <Text style={styles.capLabel}>RESIDENTS</Text>
            <Text style={styles.capVal}>
              {home.totalCapacity ? residentsCount : "--"}
            </Text>
          </View>
          <View style={[styles.capBox, styles.capGreen]}>
            <Text style={[styles.capLabel, { color: "#117a52" }]}>BEDS</Text>
            <Text style={[styles.capVal, { color: "#117a52" }]}>
              {home.availableCapacity ?? "--"}
            </Text>
          </View>
        </View>
      </View>

      {/* Services Offered Card */}
      {(pricingEntries.length > 0 || alsoOfferKeys.length > 0) && (
        <View style={styles.panel}>
          <View style={{ gap: 4 }}>
            <Text style={styles.cardHeading}>Services Offered</Text>
            <Text style={styles.cardSub}>
              Care programs and monthly fee ranges provided by the facility
            </Text>
          </View>

          {pricingEntries.map(([key, range], idx) => (
            <View
              key={key}
              style={[
                styles.serviceRow,
                idx === pricingEntries.length - 1 &&
                  !alsoOfferKeys.length && { borderBottomWidth: 0 },
              ]}
            >
              <Text style={styles.serviceName}>{formatLabel(key)}</Text>
              <View style={styles.ratePrice}>
                <Text style={styles.rateBold}>
                  ₹{(range.from ?? 0).toLocaleString("en-IN")}
                  {range.to ? ` – ₹${range.to.toLocaleString("en-IN")}` : ""}
                </Text>
                <Text style={styles.rateSmall}>/ month</Text>
              </View>
            </View>
          ))}

          {alsoOfferKeys.length > 0 && (
            <View style={{ marginTop: 4, gap: 10 }}>
              <Text style={styles.alsoOfferLabel}>ALSO OFFER</Text>
              <View style={styles.chips}>
                {alsoOfferKeys.map((key) => (
                  <View key={key} style={styles.includedPill}>
                    <View style={styles.orangeDot} />
                    <Text style={styles.includedText}>
                      {seniorLivingItemLabel(home.servicesOffered, key)}
                    </Text>
                  </View>
                ))}
              </View>
              <Text style={styles.cardSub}>
                Contact the home for pricing on these services.
              </Text>
            </View>
          )}
        </View>
      )}

      {/* Medical facilities Card (2-column grid) */}
      {medicalKeys.length > 0 && (
        <View style={styles.panel}>
          <View style={{ gap: 4 }}>
            <Text style={styles.cardHeading}>Medical facilities</Text>
            <Text style={styles.cardSub}>
              What this home offers for health and emergency care
            </Text>
          </View>

          <View style={styles.medGrid}>
            {medicalKeys.map((key) => (
              <View key={key} style={styles.medItem}>
                <Icon name={medicalIcon(key)} size={20} color={colors.purple} />
                <Text style={styles.medText}>
                  {seniorLivingItemLabel(home.medicalFacilities, key)}
                </Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* FACILITY SUMMARY Card (2-column compact layout + inline Maps link) */}
      <View style={styles.panel}>
        <Text style={styles.eyebrow}>FACILITY SUMMARY</Text>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryCell}>
            <Text style={styles.summaryLabel}>HOME</Text>
            <Text style={styles.summaryVal}>
              {home.homeName || home.name || "Senior Living Residence"}
            </Text>
          </View>

          {!!home.organizationType && (
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>ORGANIZATION TYPE</Text>
              <Text style={styles.summaryVal}>{home.organizationType}</Text>
            </View>
          )}

          {home.yearEstablished ? (
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>YEAR ESTABLISHED</Text>
              <Text style={styles.summaryVal}>{home.yearEstablished}</Text>
            </View>
          ) : null}

          {!!websiteHref && (
            <View style={styles.summaryCell}>
              <Text style={styles.summaryLabel}>WEBSITE</Text>
              <Pressable
                accessibilityRole="link"
                onPress={() => void Linking.openURL(websiteHref).catch(() => {})}
              >
                <Text style={styles.websiteLink} numberOfLines={1}>
                  {home.website}
                </Text>
              </Pressable>
            </View>
          )}
        </View>

        {!!fullAddr && (
          <View style={styles.addressFooter}>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={styles.summaryLabel}>FULL ADDRESS</Text>
              <Text style={styles.summaryVal}>{fullAddr}</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={openMaps}
              style={styles.mapChip}
            >
              <Icon name="location-outline" size={14} color={colors.purple} />
              <Text style={styles.mapChipText}>View Map</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Clean 2-Button Action Row: Secondary WhatsApp + Primary Enquire */}
      <View style={styles.ctaRow}>
        <Pressable
          accessibilityRole="button"
          onPress={openWhatsApp}
          style={styles.waBtnCompact}
        >
          <Icon name="logo-whatsapp" size={18} color="#117a52" />
          <Text style={styles.waBtnCompactText}>WhatsApp</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => onOpenEnquiry(home)}
          style={styles.enquireBtnFlex}
        >
          <Text style={styles.enquireBtnText}>Enquire Now</Text>
          <Icon name="arrow-forward" size={16} color="#fff" />
        </Pressable>
      </View>

      {/* Full-Screen Photo Lightbox Modal */}
      <Modal
        visible={photoIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPhotoIndex(null)}
      >
        <View style={styles.lightboxBackdrop}>
          <View style={styles.lightboxTop}>
            <Text style={styles.lightboxCount}>
              {photoIndex !== null ? `${photoIndex + 1} / ${photoSources.length}` : ""}
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setPhotoIndex(null)}
              style={styles.lightboxClose}
            >
              <Icon name="close" size={18} color={colors.ink} />
              <Text style={styles.lightboxBtnText}>Close</Text>
            </Pressable>
          </View>

          {photoIndex !== null && photoSources[photoIndex] ? (
            <Image
              source={photoSources[photoIndex]}
              style={styles.lightboxImg}
              resizeMode="contain"
            />
          ) : null}

          {photoSources.length > 1 && photoIndex !== null ? (
            <View style={styles.lightboxNav}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setPhotoIndex((photoIndex - 1 + photoSources.length) % photoSources.length)
                }
                style={styles.lightboxNavBtn}
              >
                <Icon name="arrow-back" size={16} color={colors.ink} />
                <Text style={styles.lightboxBtnText}>Previous</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setPhotoIndex((photoIndex + 1) % photoSources.length)}
                style={styles.lightboxNavBtn}
              >
                <Text style={styles.lightboxBtnText}>Next</Text>
                <Icon name="arrow-forward" size={16} color={colors.ink} />
              </Pressable>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  collageContainer: { position: "relative" },
  wishOverlayBtn: {
    position: "absolute",
    top: 16,
    right: 16,
    zIndex: 5,
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 3,
  },
  wishOverlayBtnSaved: { backgroundColor: colors.orange },
  homeTitle: { fontSize: 21, fontWeight: "800", color: colors.ink, lineHeight: 27 },
  addrRow: { flexDirection: "row", alignItems: "flex-start", gap: 6 },
  addrText: { fontSize: 13.5, color: colors.muted, lineHeight: 20, flex: 1 },
  chip: {
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
    backgroundColor: "#f4edf9",
    borderWidth: 1,
    borderColor: "#e5d9ee",
  },
  chipText: { fontSize: 12, fontWeight: "700", color: colors.purple },
  chipOrange: { backgroundColor: "#fff4ec", borderColor: "#f6d3bf" },
  chipOrangeText: { fontSize: 12, fontWeight: "700", color: colors.orange },
  chipGreen: { backgroundColor: "#e9f7f0", borderColor: "#c8ebd9" },
  chipGreenText: { fontSize: 12, fontWeight: "700", color: "#117a52" },
  tariffCard: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 16,
    gap: 4,
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 1,
  },
  tariffLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.9,
    color: "#7c6b8d",
  },
  tariffAmount: { fontSize: 22, fontWeight: "800", color: colors.ink },
  tariffUnit: { fontSize: 13.5, color: colors.muted },
  collageWrap: {
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: "#fff",
    padding: 8,
    borderWidth: 1,
    borderColor: "#e5d9ee",
  },
  collageSingle: { width: "100%", height: 220, borderRadius: 18, overflow: "hidden" },
  collageHero: { width: "100%", height: 195, borderRadius: 16, overflow: "hidden" },
  collageRow: { flexDirection: "row", gap: 8 },
  collageHalf: {
    flex: 1,
    height: 112,
    borderRadius: 14,
    overflow: "hidden",
    position: "relative",
  },
  collageImg: { width: "100%", height: "100%", resizeMode: "cover", backgroundColor: "#f4edf9" },
  viewAllPill: {
    position: "absolute",
    right: 8,
    bottom: 8,
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
    elevation: 3,
  },
  viewAllText: { fontSize: 11.5, fontWeight: "700", color: colors.ink },
  lightboxBackdrop: {
    flex: 1,
    backgroundColor: "rgba(21, 13, 28, 0.92)",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingVertical: 46,
  },
  lightboxTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  lightboxCount: { fontSize: 14, fontWeight: "700", color: "#fff" },
  lightboxClose: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  lightboxImg: { width: "100%", height: "70%" },
  lightboxNav: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lightboxNavBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  lightboxBtnText: { fontSize: 13, fontWeight: "700", color: colors.ink },
  galleryPlaceholder: {
    width: "100%",
    height: 185,
    borderRadius: 20,
    backgroundColor: "#f4edf9",
    alignItems: "center",
    justifyContent: "center",
  },
  panel: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  capRow: { flexDirection: "row", gap: 10 },
  capBox: {
    flex: 1,
    backgroundColor: "#faf7fc",
    borderWidth: 1,
    borderColor: "#efe6f6",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 4,
  },
  capGreen: { backgroundColor: "#e9f7f0", borderColor: "#c8ebd9" },
  capLabel: { fontSize: 10.5, fontWeight: "700", color: "#7c6b8d", letterSpacing: 0.6 },
  capVal: { fontSize: 22, fontWeight: "700", color: colors.ink },
  cardHeading: { fontSize: 19, fontWeight: "700", color: colors.ink },
  cardSub: { fontSize: 13, color: colors.muted, lineHeight: 19 },
  serviceRow: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f0e8f6",
    gap: 4,
  },
  serviceName: { fontSize: 15, fontWeight: "600", color: colors.ink },
  ratePrice: { flexDirection: "row", alignItems: "baseline", gap: 5 },
  rateBold: { fontSize: 16, fontWeight: "700", color: colors.ink },
  rateSmall: { fontSize: 12.5, color: colors.muted },
  alsoOfferLabel: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.8,
    color: "#7c6b8d",
  },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  includedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#f4edf9",
  },
  orangeDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.orange },
  includedText: { fontSize: 12.5, fontWeight: "600", color: colors.purple },
  medGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: 12,
  },
  medItem: {
    width: "47%",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f3ecf8",
  },
  medText: { fontSize: 14, color: colors.ink, fontWeight: "500", flex: 1 },
  eyebrow: {
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 1,
    color: colors.orange,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 14,
  },
  summaryCell: {
    width: "47%",
    gap: 3,
  },
  addressFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f3ecf8",
  },
  mapChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#f4edf9",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
  },
  mapChipText: { fontSize: 12, fontWeight: "700", color: colors.purple },
  summaryLabel: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 0.7,
    color: "#7c6b8d",
  },
  summaryVal: { fontSize: 14, fontWeight: "700", color: colors.ink, lineHeight: 20 },
  websiteLink: { fontSize: 14, fontWeight: "700", color: colors.orange },
  ctaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  waBtnCompact: {
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: "#e9f7f0",
    borderWidth: 1,
    borderColor: "#c8ebd9",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 18,
  },
  waBtnCompactText: { fontSize: 14, fontWeight: "700", color: "#117a52" },
  enquireBtnFlex: {
    flex: 1,
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: colors.orange,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 20,
  },
  enquireBtnText: { fontSize: 14, fontWeight: "700", color: "#fff" },
  gateCard: {
    backgroundColor: "#faf7fc",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    borderRadius: 24,
    padding: 26,
    alignItems: "center",
    gap: 12,
  },
  gateIcon: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    alignItems: "center",
    justifyContent: "center",
  },
});
