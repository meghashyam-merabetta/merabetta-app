import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { customerApi } from "../services/customer-api";
import { PhoneVerification } from './PhoneVerification';
import { EmailVerification } from './EmailVerification';
import React, { useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, s, inputTypography } from "../theme";
import { Button, Icon } from "./ui";
import { useStore } from "../services/store";
import { normalizePhone } from "../services/recipients";
import { genders, personalDetailsError, PersonalDetails } from "../services/onboarding";

type Props = {
  method: "phone" | "email";
  contact: string;
  onFocus: (input: TextInput | null, key: string) => void;
  onBlur: () => void;
  onTabChange: () => void;
};

export function Onboarding({ method, contact, onFocus, onBlur, onTabChange }: Props) {
  const { acceptAccount, account } = useStore();
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState<PersonalDetails>({ firstName: account?.user.firstName || "", lastName: account?.user.lastName || "", phone: account?.identities.find(i => i.method === 'phone')?.contact || (method === "phone" ? contact : ""), email: account?.user.email || (method === "email" ? contact : ""), dateOfBirth: account?.user.dateOfBirth?.split("-").reverse().join("/") || "", gender: account?.user.gender || "" });
  const [error, setError] = useState("");
  const [focused, setFocused] = useState("");
  const inputs = useRef<Record<string, TextInput | null>>({});
  const submitted = useRef(false);
  const verifiedPhone = account?.identities.find(i => i.method === 'phone')?.contact;
  const mobileVerified = verifiedPhone === normalizePhone(details.phone);
  const verifiedEmail = account?.identities.find(i => i.method === 'email')?.contact;
  const emailVerified = verifiedEmail === details.email.trim().toLowerCase();
  useEffect(() => { if (verifiedEmail) setDetails(previous => ({ ...previous, email: verifiedEmail })); }, [verifiedEmail]);
  useEffect(() => { if (verifiedPhone) setDetails(previous => ({ ...previous, phone: verifiedPhone })); }, [verifiedPhone]);
  const submit = async () => {
    if (submitted.current) return;
    if (!mobileVerified) { setError('Verify your mobile number before continuing.'); return; }
    if (!emailVerified) { setError('Verify your email before continuing.'); return; }
    const message = personalDetailsError(details);
    if (message) { setError(message); onTabChange(); return; }
    submitted.current = true; setBusy(true); setError("");
    const [day, month, year] = details.dateOfBirth.split("/");
    try { acceptAccount(await customerApi.profile({ ...details, firstName: details.firstName.trim(), lastName: details.lastName.trim(), phone: normalizePhone(details.phone), email: details.email.trim().toLowerCase(), dateOfBirth: `${year}-${month}-${day}` })); }
    catch(e) { setError(e instanceof Error ? e.message : "Could not save profile."); submitted.current = false; }
    finally { setBusy(false); }
  };
  const field = (key: string, label: string, value: string, onChangeText: (value: string) => void, props: React.ComponentProps<typeof TextInput> = {}) => (
    <View key={key} style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        ref={(input) => { inputs.current[key] = input; }}
        accessibilityLabel={label}
        placeholderTextColor="#777380"
        value={value}
        onChangeText={onChangeText}
        {...props}
        style={[styles.field, focused === key && styles.focused, props.editable === false && styles.locked]}
        onFocus={() => { setFocused(key); onFocus(inputs.current[key], key); }}
        onBlur={() => { setFocused(""); onBlur(); }}
      />
    </View>
  );
  return (
    <View style={{ gap: 20 }}>
      <View style={{ gap: 8 }}>
        <Text style={styles.title}>Complete your profile</Text>
        <Text style={s.muted}>Just a few details to personalise your care.</Text>
      </View>
      <View style={styles.card}>
        <View style={styles.heading}>
          <Icon name="person-outline" color={colors.purple} />
          <Text style={s.heading}>About you</Text>
        </View>
        <>
          {field("firstName", "First name", details.firstName, firstName => setDetails(p => ({ ...p, firstName })), { placeholder: "Enter first name", autoCapitalize: "words", autoComplete: "given-name" })}
          {field("lastName", "Last name", details.lastName, lastName => setDetails(p => ({ ...p, lastName })), { placeholder: "Enter last name", autoCapitalize: "words", autoComplete: "family-name" })}
          {field("phone", `Mobile number (+91)${mobileVerified ? " · Verified" : ""}`, details.phone, phone => setDetails(p => ({ ...p, phone: normalizePhone(phone) })), { editable: !verifiedPhone, placeholder: "Enter mobile number", keyboardType: "phone-pad", maxLength: 10, autoComplete: "tel-national" })}
          {!!verifiedEmail && field("email", `Email${method === "email" ? " · Verified" : ""}`, details.email, email => setDetails(p => ({ ...p, email })), { editable: false, placeholder: "Enter email address", keyboardType: "email-address", autoCapitalize: "none", autoCorrect: false, autoComplete: "email" })}
          {!verifiedPhone && <PhoneVerification key={normalizePhone(details.phone)} phone={normalizePhone(details.phone)} />}
          {!verifiedEmail && <EmailVerification />}
          {field("dob", "Date of birth", details.dateOfBirth, value => {
            const digits = value.replace(/\D/g, "").slice(0, 8);
            const dateOfBirth = [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
            setDetails(p => ({ ...p, dateOfBirth }));
          }, { placeholder: "DD/MM/YYYY", keyboardType: "number-pad", maxLength: 10 })}
          <Text style={styles.label}>Gender</Text>
          <View style={styles.choices}>
            {genders.map(gender => <Pressable key={gender} accessibilityRole="radio" accessibilityState={{ checked: details.gender === gender }} onPress={() => setDetails(p => ({ ...p, gender }))} style={[styles.choice, details.gender === gender && styles.activeTab]}>
              <Text style={styles.tabText}>{gender}</Text>
            </Pressable>)}
          </View>
        </>
        {!!error && <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{error}</Text>}
        <Button loading={busy} disabled={busy || !mobileVerified || !emailVerified} label={busy ? "Saving..." : "Save & continue"} onPress={submit} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: "800", color: colors.ink },
  tabs: { flexDirection: "row", gap: 8 },
  tab: { flex: 1, minHeight: 48, padding: 10, justifyContent: "center", alignItems: "center", borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.line },
  activeTab: { backgroundColor: colors.lavender, borderColor: colors.purple },
  tabText: { color: colors.ink, fontSize: 13, fontWeight: "600" },
  card: { padding: 20, gap: 18, backgroundColor: "#fff", borderRadius: 24, borderWidth: 1, borderColor: colors.line },
  heading: { flexDirection: "row", alignItems: "center", gap: 10 },
  group: { gap: 8 },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink },
  field: { ...inputTypography, minHeight: 54, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 14, fontSize: 16, fontWeight: "400", letterSpacing: 0, color: colors.ink, backgroundColor: colors.surface },
  focused: { borderColor: colors.purple, backgroundColor: "#fff" },
  locked: { backgroundColor: "#eeeaf3", color: colors.muted },
  choices: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  choice: { minHeight: 44, padding: 12, justifyContent: "center", borderRadius: 12, borderWidth: 1, borderColor: colors.line },
});
