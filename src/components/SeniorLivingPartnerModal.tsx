import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ApiError } from "../services/customer-api";
import {
  OwnerEnquiryPayload,
  seniorLivingApi,
} from "../services/senior-living-api";
import { colors, s } from "../theme";
import { Button, Icon } from "./ui";

const ORG_TYPES: Array<"Private" | "Trust/NGO" | "Government" | "Other"> = [
  "Private",
  "Trust/NGO",
  "Government",
  "Other",
];

type Props = {
  visible: boolean;
  onClose: () => void;
};

/** Modal form for old-age home owners/trusts to submit a partner onboarding enquiry. */
export function SeniorLivingPartnerModal({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 20) + 16;
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [homeName, setHomeName] = useState("");
  const [organizationType, setOrganizationType] =
    useState<OwnerEnquiryPayload["organizationType"]>("Private");
  const [totalCapacity, setTotalCapacity] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const reset = () => {
    setOwnerName("");
    setPhone("");
    setEmail("");
    setHomeName("");
    setOrganizationType("Private");
    setTotalCapacity("");
    setCity("");
    setStateName("");
    setMessage("");
    setError("");
    setSuccessMsg("");
  };

  const handleClose = () => {
    if (busy) return;
    if (successMsg) reset();
    onClose();
  };

  const submit = async () => {
    if (busy) return;
    const digits = phone.replace(/\D/g, "");
    if (!ownerName.trim()) return setError("Please enter owner or contact person name.");
    if (digits.length < 10 || digits.length > 15) {
      return setError("Please enter a valid 10 to 15 digit phone number.");
    }
    if (!email.trim() || !email.includes("@")) {
      return setError("Please enter a valid email address.");
    }
    if (!homeName.trim()) return setError("Please enter your old-age home name.");

    const capTrim = totalCapacity.trim();
    const parsedCap = capTrim ? Number(capTrim) : null;
    if (capTrim && (!Number.isInteger(parsedCap) || (parsedCap ?? -1) < 0)) {
      return setError("Total capacity must be a valid whole number.");
    }

    setBusy(true);
    setError("");
    try {
      const res = await seniorLivingApi.submitOwnerEnquiry({
        ownerName: ownerName.trim(),
        phone: digits,
        email: email.trim(),
        homeName: homeName.trim(),
        organizationType: organizationType || null,
        totalCapacity: parsedCap,
        city: city.trim() || null,
        state: stateName.trim() || null,
        message: message.trim() || null,
      });
      setSuccessMsg(
        res.message ||
          "Your inquiry has been received. Our onboarding team will contact you shortly."
      );
    } catch (e) {
      setError(
        e instanceof ApiError || e instanceof Error
          ? e.message
          : "Could not submit partner enquiry. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { paddingBottom: bottomPadding }]}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.eyebrow}>FOR OLD-AGE HOMES &amp; TRUSTS</Text>
              <Text style={s.title}>Partner With Us</Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close partner form"
              onPress={handleClose}
              style={styles.closeBtn}
            >
              <Icon name="close" size={20} color={colors.ink} />
            </Pressable>
          </View>

          {successMsg ? (
            <View style={styles.successBox}>
              <Icon name="checkmark-circle" size={44} color="#117a52" />
              <Text style={[s.heading, { textAlign: "center" }]}>Enquiry Submitted</Text>
              <Text style={[s.muted, { textAlign: "center", lineHeight: 20 }]}>
                {successMsg}
              </Text>
              <Button label="Done" onPress={handleClose} />
            </View>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: 12, paddingBottom: 20 }}
            >
              <Text style={s.muted}>
                List your home on Merabetta and connect with families looking for verified senior care.
              </Text>

              <Field label="Owner / Contact Name *">
                <TextInput
                  style={styles.input}
                  value={ownerName}
                  onChangeText={setOwnerName}
                  placeholder="Full name"
                  placeholderTextColor={colors.muted}
                />
              </Field>

              <Field label="Phone Number *">
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  placeholder="10-digit mobile number"
                  placeholderTextColor={colors.muted}
                />
              </Field>

              <Field label="Email Address *">
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  placeholder="name@example.com"
                  placeholderTextColor={colors.muted}
                />
              </Field>

              <Field label="Old-Age Home Name *">
                <TextInput
                  style={styles.input}
                  value={homeName}
                  onChangeText={setHomeName}
                  placeholder="Name of your senior living home"
                  placeholderTextColor={colors.muted}
                />
              </Field>

              <View style={{ gap: 6 }}>
                <Text style={styles.label}>Organization Type</Text>
                <View style={styles.chipsWrap}>
                  {ORG_TYPES.map((org) => {
                    const active = organizationType === org;
                    return (
                      <Pressable
                        key={org}
                        accessibilityRole="button"
                        onPress={() => setOrganizationType(org)}
                        style={[styles.chip, active && styles.chipActive]}
                      >
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {org}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={{ flexDirection: "row", gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Field label="City">
                    <TextInput
                      style={styles.input}
                      value={city}
                      onChangeText={setCity}
                      placeholder="e.g. Pune"
                      placeholderTextColor={colors.muted}
                    />
                  </Field>
                </View>
                <View style={{ flex: 1 }}>
                  <Field label="State">
                    <TextInput
                      style={styles.input}
                      value={stateName}
                      onChangeText={setStateName}
                      placeholder="e.g. Maharashtra"
                      placeholderTextColor={colors.muted}
                    />
                  </Field>
                </View>
              </View>

              <Field label="Total Bed Capacity">
                <TextInput
                  style={styles.input}
                  value={totalCapacity}
                  onChangeText={setTotalCapacity}
                  keyboardType="number-pad"
                  placeholder="e.g. 40"
                  placeholderTextColor={colors.muted}
                />
              </Field>

              <Field label="Message (optional)">
                <TextInput
                  style={[styles.input, { minHeight: 76, textAlignVertical: "top" }]}
                  value={message}
                  onChangeText={setMessage}
                  multiline
                  placeholder="Tell us about your facility, services, or onboarding questions"
                  placeholderTextColor={colors.muted}
                />
              </Field>

              {!!error && <Text style={s.error}>{error}</Text>}

              <Button
                label={busy ? "Submitting…" : "Submit Partner Enquiry"}
                onPress={submit}
                disabled={busy}
              />
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 5 }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(21, 14, 34, 0.52)",
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "90%",
    backgroundColor: colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  eyebrow: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.7,
    color: colors.purple,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.lavenderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: colors.ink,
    backgroundColor: "#fff",
  },
  chipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "#fff",
  },
  chipActive: {
    backgroundColor: colors.purple,
    borderColor: colors.purple,
  },
  chipText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.ink,
  },
  chipTextActive: {
    color: "#fff",
  },
  successBox: {
    paddingVertical: 24,
    alignItems: "center",
    gap: 12,
  },
});
