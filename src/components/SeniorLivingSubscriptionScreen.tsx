import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState, Linking, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import {
  RazorpayConfirmation,
  RazorpayLaunch,
  SeniorLivingPlan,
  SeniorLivingSubscription,
  SeniorLivingSubscriptionPurchase,
  SubscriptionCheckout,
  makeRequestKey,
  seniorLivingApi,
} from "../services/senior-living-api";
import { colors, s } from "../theme";
import { RazorpayCheckoutModal } from "./RazorpayCheckoutModal";
import { SeniorLivingSubscriptionCard } from "./SeniorLivingSubscriptionCard";
import { Button, Card, Icon, Loader, type IconName } from "./ui";

type Props = {
  isSignedIn: boolean;
  userPhone?: string;
  userEmail?: string;
  subscription: SeniorLivingSubscription | null;
  onSubscriptionUpdated: (sub: SeniorLivingSubscription | null) => void;
  onBack: () => void;
  onOpenTerms?: () => void;
};

export function SeniorLivingSubscriptionScreen({
  isSignedIn,
  userPhone,
  userEmail,
  subscription,
  onSubscriptionUpdated,
  onBack,
  onOpenTerms,
}: Props) {
  const [plan, setPlan] = useState<SeniorLivingPlan | null>(null);
  const [purchases, setPurchases] = useState<SeniorLivingSubscriptionPurchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const [area, setArea] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [pinCode, setPinCode] = useState("");

  const [checkout, setCheckout] = useState<SubscriptionCheckout | null>(null);
  const [razorpayLaunch, setRazorpayLaunch] = useState<RazorpayLaunch | null>(null);
  const requestKeyRef = useRef<string>(makeRequestKey());

  const loadPlan = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [planRes, subRes, purchasesRes] = await Promise.all([
        seniorLivingApi.getPlan(),
        isSignedIn
          ? seniorLivingApi.getSubscription().catch(() => ({ data: null }))
          : Promise.resolve({ data: null }),
        isSignedIn
          ? seniorLivingApi.getSubscriptions().catch(() => ({ data: [] }))
          : Promise.resolve({ data: [] }),
      ]);
      setPlan(planRes.data);
      if (isSignedIn) {
        onSubscriptionUpdated(subRes.data);
        setPurchases(Array.isArray(purchasesRes.data) ? purchasesRes.data : []);
      } else {
        setPurchases([]);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load subscription plan.");
    } finally {
      setLoading(false);
    }
  }, [isSignedIn, onSubscriptionUpdated]);

  useEffect(() => {
    void loadPlan();
  }, [loadPlan]);

  // Reset requestKey if the user changes location fields after a failed attempt.
  const resetKey = () => {
    requestKeyRef.current = makeRequestKey();
    setCheckout(null);
  };

  const reconcileCheckout = useCallback(async () => {
    if (!checkout?.checkoutId || checking) return;
    setChecking(true);
    setError("");
    try {
      const res = await seniorLivingApi.getCheckoutStatus(checkout.checkoutId);
      setCheckout(res.data);
      if (
        res.data.paymentStatus === "Paid" &&
        res.data.subscription?.status === "active"
      ) {
        onSubscriptionUpdated(res.data.subscription);
        setInfo("Subscription activated! Unlocked homes are now available.");
        void seniorLivingApi
          .getSubscriptions()
          .then((listRes) =>
            setPurchases(Array.isArray(listRes.data) ? listRes.data : [])
          )
          .catch(() => {});
      } else {
        setInfo(`Payment status: ${res.data.paymentStatus} (${res.data.status})`);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not verify payment status.");
    } finally {
      setChecking(false);
    }
  }, [checkout?.checkoutId, checking, onSubscriptionUpdated]);

  useEffect(() => {
    if (!checkout?.checkoutId) return;
    if (
      checkout.paymentStatus === "Paid" &&
      checkout.subscription?.status === "active"
    ) {
      return;
    }
    const sub = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active") {
        void reconcileCheckout();
      }
    });
    return () => sub.remove();
  }, [checkout?.checkoutId, checkout?.paymentStatus, checkout?.subscription?.status, reconcileCheckout]);

  const startCheckout = async () => {
    if (busy) return;
    setError("");
    setInfo("");

    if (!isSignedIn) {
      setError("Please sign in before subscribing.");
      return;
    }
    if (!userPhone?.trim() || !userEmail?.trim()) {
      setError("Add your mobile number and email in Profile before payment.");
      return;
    }
    if (!area.trim() || !city.trim() || !stateName.trim()) {
      setError("Enter your preferred area, city, and state.");
      return;
    }
    if (!/^[1-9]\d{5}$/.test(pinCode.trim())) {
      setError("Enter a valid 6-digit Indian PIN code.");
      return;
    }

    setBusy(true);
    try {
      const res = await seniorLivingApi.createCheckout({
        requestKey: requestKeyRef.current,
        area: area.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
      });
      setCheckout(res.data);

      if (res.data.paymentProvider === "razorpay" && res.data.razorpay) {
        setRazorpayLaunch(res.data.razorpay);
      } else if (res.data.paymentProvider === "hdfc" && res.data.paymentUrl) {
        await Linking.openURL(res.data.paymentUrl);
      } else if (!res.data.paymentUrl) {
        setError("Payment session was not returned by the server. Please check status.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not start subscription checkout.");
    } finally {
      setBusy(false);
    }
  };

  const handleRazorpaySuccess = async (confirmation: RazorpayConfirmation) => {
    setRazorpayLaunch(null);
    if (!checkout?.checkoutId) return;
    setBusy(true);
    setError("");
    setInfo("Verifying payment...");
    try {
      let res;
      try {
        res = await seniorLivingApi.confirmPayment(checkout.checkoutId, confirmation);
      } catch {
        await new Promise((resolve) => setTimeout(resolve, 750));
        res = await seniorLivingApi.confirmPayment(checkout.checkoutId, confirmation);
      }
      setCheckout(res.data);
      if (res.data.subscription?.status === "active") {
        setInfo("Subscription activated!");
        onSubscriptionUpdated(res.data.subscription);
      } else {
        await reconcileCheckout();
      }
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not verify payment immediately. Checking payment status..."
      );
      await reconcileCheckout();
    } finally {
      setBusy(false);
    }
  };

  const handleRazorpayDismiss = () => {
    setRazorpayLaunch(null);
    if (checkout?.checkoutId) {
      reconcileCheckout();
    }
  };

  const durationMonths = plan?.durationMonths ?? 6;
  const unlockLimit = plan?.unlockLimit ?? 10;
  const radiusKm = plan?.searchRadiusKm ?? 20;
  const priceDisplay = plan ? `₹${plan.priceInr.toLocaleString("en-IN")}` : "…";

  const benefits = useMemo<{ icon: IconName; title: string; copy: string }[]>(
    () => [
      {
        icon: "home-outline",
        title: "Personalised preference list",
        copy: `Discover up to ${unlockLimit} verified Private & Trust/NGO homes within ${radiusKm} km of your preferred area & PIN code.`,
      },
      {
        icon: "checkmark-circle-outline",
        title: `${durationMonths}-month subscription access`,
        copy: "View monthly tariffs, photo galleries, and available medical facilities.",
      },
      {
        icon: "heart-outline",
        title: "Compare and shortlist suitable homes",
        copy: "Save favourites to your wishlist and send enquiries directly to shortlisted homes.",
      },
    ],
    [durationMonths, radiusKm, unlockLimit]
  );

  if (loading) {
    return <Loader label="Loading subscription plan…" />;
  }

  const hasActiveSub =
    subscription?.status === "active" &&
    new Date(subscription.expiresAt).getTime() > Date.now();

  return (
    <View style={{ gap: 16 }}>
      <Pressable accessibilityRole="button" onPress={onBack} style={styles.backGhost}>
        <Icon name="arrow-back" size={16} color={colors.ink} />
        <Text style={styles.backGhostText}>Back</Text>
      </Pressable>

      {/* Active Subscription Banner */}
      {hasActiveSub && subscription ? (
        <View style={styles.activeCard}>
          <View style={styles.signedInPill}>
            <Icon name="checkmark-circle" size={14} color="#117a52" />
            <Text style={styles.signedInPillText}>Active Subscription</Text>
          </View>
          <Text style={s.title}>Your Senior Living Plan is Active</Text>
          <Text style={s.text}>
            Preferred Area: {subscription.area}, {subscription.city}, {subscription.state} -{" "}
            {subscription.pinCode}
          </Text>
          <Text style={s.muted}>
            Unlocked Homes: {subscription.unlockedHomeIds.length} / {subscription.unlockLimit}{" "}
            (within {subscription.searchRadiusKm} km)
          </Text>
          <Text style={s.muted}>
            Valid until: {new Date(subscription.expiresAt).toLocaleDateString("en-IN")}
          </Text>
          <Text style={s.muted}>
            Admission Status: {subscription.admissionStatus} · Refund Status:{" "}
            {subscription.refundStatus}
          </Text>
          <Button label="Explore Unlocked Homes" onPress={onBack} />
        </View>
      ) : null}

      {/* Storefront Plan Card */}
      {plan ? (
        <View style={styles.planCard}>
          <View style={styles.planHead}>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={styles.eyebrowPill}>
                <Text style={styles.eyebrowText}>SENIOR LIVING PLUS</Text>
              </View>
              <Text style={styles.planTitle} numberOfLines={1} adjustsFontSizeToFit>
                {durationMonths}-Month Area Access Plan
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.planPriceBig}>{priceDisplay}</Text>
              <Text style={s.muted}>/ {durationMonths} months</Text>
            </View>
          </View>

          <View style={{ gap: 14, marginTop: 4 }}>
            {benefits.map((item) => (
              <View key={item.title} style={styles.benefitRow}>
                <View style={styles.benefitIcon}>
                  <Icon name={item.icon} size={19} color={colors.purple} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={styles.benefitTitle}>{item.title}</Text>
                  <Text style={s.muted}>{item.copy}</Text>
                </View>
              </View>
            ))}
          </View>

          {!plan.active && (
            <Text style={s.error}>Subscription temporarily unavailable.</Text>
          )}
        </View>
      ) : null}

      {/* Storefront 100% Peace-of-Mind Guarantee Card */}
      <View style={styles.guaranteeCard}>
        <View style={styles.guaranteeHead}>
          <View style={styles.guaranteeIcon}>
            <Icon name="shield-checkmark" size={20} color="#117a52" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.refundTag}>100% PEACE-OF-MIND GUARANTEE</Text>
          </View>
        </View>
        <Text style={s.text}>
          Select a home and complete the admission within {durationMonths} months through your
          Merabetta preference list, and get your entire{" "}
          <Text style={{ fontWeight: "700" }}>{priceDisplay} subscription fee refunded</Text>{" "}
          through the old age home upon admission confirmation.*
        </Text>
        <Text style={s.tiny}>
          Please note: The subscription fee is non-refundable / non-transferable if no senior
          living home is selected or admission is not completed within {durationMonths} months.
        </Text>
        <Text style={s.tiny}>
          All old age homes recommended by merabetta.com are thoroughly verified and approved by
          its team. No refund claims or disputes shall be entertained on the grounds that a
          subscriber has previously visited any suggested facility.
        </Text>
        <Text style={s.tiny}>* Conditions apply</Text>
      </View>

      {/* Checkout Card */}
      {!hasActiveSub && plan ? (
        <Card>
          <Text style={s.title}>Where do you need homes?</Text>
          <Text style={s.muted}>
            Enter your preferred area, city, state, and PIN code. We’ll unlock up to{" "}
            {unlockLimit} closest homes within {radiusKm} km.
          </Text>

          <TextInput
            value={area}
            onChangeText={(v) => {
              setArea(v);
              resetKey();
            }}
            placeholder="Area / Locality (e.g. Wakad)"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
          <TextInput
            value={city}
            onChangeText={(v) => {
              setCity(v);
              resetKey();
            }}
            placeholder="City (e.g. Pune)"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
          <TextInput
            value={stateName}
            onChangeText={(v) => {
              setStateName(v);
              resetKey();
            }}
            placeholder="State (e.g. Maharashtra)"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
          <TextInput
            value={pinCode}
            onChangeText={(v) => {
              setPinCode(v.replace(/\D/g, "").slice(0, 6));
              resetKey();
            }}
            keyboardType="number-pad"
            maxLength={6}
            placeholder="6-digit PIN Code (e.g. 411057)"
            placeholderTextColor={colors.muted}
            style={s.field}
          />

          {error ? (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          ) : null}
          {info ? <Text style={[s.text, { color: "#15803d" }]}>{info}</Text> : null}

          <Button
            disabled={!plan.active || busy}
            loading={busy}
            label={
              !plan.active
                ? "Subscription temporarily unavailable"
                : `Pay ${priceDisplay} & Unlock Homes`
            }
            onPress={startCheckout}
          />

          {checkout?.checkoutId ? (
            <View style={{ gap: 10, paddingTop: 6 }}>
              <Text style={s.muted}>
                Checkout ID: {checkout.checkoutId} · Status: {checkout.paymentStatus}
              </Text>
              {checkout.paymentProvider === "razorpay" && checkout.razorpay ? (
                <Button
                  secondary
                  label="Re-open Razorpay Checkout"
                  onPress={() => setRazorpayLaunch(checkout.razorpay ?? null)}
                />
              ) : checkout.paymentUrl ? (
                <Button
                  secondary
                  label="Re-open Payment Page"
                  onPress={async () => {
                    try {
                      await Linking.openURL(checkout.paymentUrl!);
                    } catch {
                      setError("Could not open payment page.");
                    }
                  }}
                />
              ) : null}
              <Button
                secondary
                loading={checking}
                label="Check Payment Status"
                onPress={reconcileCheckout}
              />
            </View>
          ) : null}
        </Card>
      ) : null}

      {isSignedIn && purchases.length > 0 && (
        <View style={{ gap: 10 }}>
          <Text style={s.heading}>Subscription Purchases &amp; Invoices</Text>
          {purchases.map((purchase) => (
            <SeniorLivingSubscriptionCard
              key={`${purchase.checkoutId || purchase.subscriptionId}-${purchase.purchaseDate}`}
              purchase={purchase}
            />
          ))}
        </View>
      )}

      <Text style={styles.brandSignoff}>
        <Text style={{ fontWeight: "700", color: colors.purple }}>merabetta hai na!..</Text> –
        Because Finding the Right Care Matters!
      </Text>

      <RazorpayCheckoutModal
        visible={Boolean(razorpayLaunch)}
        launch={razorpayLaunch}
        description={`${plan?.planName ?? "Senior Living"} Subscription`}
        prefill={{ contact: userPhone, email: userEmail }}
        onSuccess={handleRazorpaySuccess}
        onDismiss={handleRazorpayDismiss}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  backGhost: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  backGhostText: { fontSize: 13, fontWeight: "600", color: colors.ink },
  activeCard: {
    backgroundColor: "#eefaf4",
    borderWidth: 1,
    borderColor: "#c8ebd9",
    borderRadius: 24,
    padding: 20,
    gap: 10,
  },
  signedInPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#c8ebd9",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  signedInPillText: { fontSize: 12, fontWeight: "700", color: "#117a52" },
  planCard: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  planHead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f0e8f6",
  },
  eyebrowPill: {
    alignSelf: "flex-start",
    backgroundColor: "#fff4ec",
    borderWidth: 1,
    borderColor: "#f6d3bf",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  eyebrowText: { fontSize: 10.5, fontWeight: "700", color: colors.orange, letterSpacing: 0.7 },
  planTitle: { fontSize: 17, fontWeight: "700", color: colors.ink, letterSpacing: -0.3 },
  planPriceBig: { fontSize: 24, fontWeight: "800", color: colors.ink },
  benefitRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  benefitIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#f4edf9",
    alignItems: "center",
    justifyContent: "center",
  },
  benefitTitle: { fontSize: 14, fontWeight: "700", color: colors.ink },
  guaranteeCard: {
    backgroundColor: "#eefaf4",
    borderWidth: 1,
    borderColor: "#c8ebd9",
    borderRadius: 22,
    padding: 18,
    gap: 10,
  },
  guaranteeHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  guaranteeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  refundTag: { fontSize: 13, fontWeight: "800", color: "#117a52", letterSpacing: 0.5 },
  termsBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 6,
  },
  termsLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  termsLinkText: { fontSize: 13, fontWeight: "700", color: colors.purple },
  brandSignoff: { textAlign: "center", fontSize: 12.5, color: colors.muted, paddingVertical: 4 },
});
