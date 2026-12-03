import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { customerApi } from "../services/customer-api";
import { useStore } from "../services/store";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Onboarding } from "./Onboarding";
import { isEmail } from "../services/commerce";
import { normalizePhone } from "../services/recipients";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BrandLogo, Icon } from "./ui";
import { colors, s, inputTypography } from "../theme";
export function Auth() {
  const { account, acceptAccount, storageError, retrySession } = useStore();
  const verified = !!account;
  const [busy, setBusy] = useState(false);
  const [challengeId, setChallengeId] = useState("");
  const [devCode, setDevCode] = useState("");
  const insets = useSafeAreaInsets();
  const viewport = useRef<View>(null);
  const scrollViewport = useRef<View>(null);
  const contactInput = useRef<TextInput>(null);
  const codeInput = useRef<TextInput>(null);
  const scroll = useRef<ScrollView>(null);
  const activeInput = useRef<TextInput | null>(null);
  const keyboardTop = useRef<number | null>(null);
  const scrollOffset = useRef(0);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [focused, setFocused] = useState<string | null>(null);
  const revealInput = useCallback(() => {
    const input = activeInput.current;
    if (!input || keyboardTop.current === null) return;
    scrollViewport.current?.measureInWindow((_x, scrollY, _width, scrollHeight) => {
      input.measureInWindow((_inputX, inputY, _inputWidth, inputHeight) => {
        if (activeInput.current !== input || keyboardTop.current === null) return;
        const visibleBottom = Math.min(scrollY + scrollHeight, keyboardTop.current);
        const overlap = inputY + inputHeight + 24 - visibleBottom;
        const aboveViewport = inputY - scrollY - 16;
        const delta = overlap > 0 ? overlap : Math.min(aboveViewport, 0);
        if (Math.abs(delta) > 1) {
          scroll.current?.scrollTo({ y: Math.max(0, scrollOffset.current + delta), animated: false });
        }
      });
    });
  }, []);
  const updateKeyboardInset = useCallback(() => {
    viewport.current?.measureInWindow((_x, y, _width, height) => {
      // Only reserve the overlap left after Android's adjustResize has run.
      // This also works when edge-to-edge mode leaves the window full height.
      setKeyboardInset(keyboardTop.current === null ? 0 : Math.max(0, y + height - keyboardTop.current));
      revealInput();
    });
  }, [revealInput]);
  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      updateKeyboardInset();
    });
    const change = Keyboard.addListener("keyboardDidChangeFrame", (event) => {
      keyboardTop.current = event.endCoordinates.screenY;
      updateKeyboardInset();
    });
    const hide = Keyboard.addListener("keyboardDidHide", () => {
      keyboardTop.current = null;
      setKeyboardInset(0);
    });
    return () => { show.remove(); change.remove(); hide.remove(); };
  }, [updateKeyboardInset]);
  useEffect(() => {
    if (Platform.OS !== "web" || typeof window === "undefined") return;
    const visualViewport = window.visualViewport;
    if (!visualViewport) return;
    const resize = () => {
      keyboardTop.current = visualViewport.offsetTop + visualViewport.height;
      updateKeyboardInset();
    };
    resize();
    visualViewport.addEventListener("resize", resize);
    visualViewport.addEventListener("scroll", resize);
    window.addEventListener("resize", resize);
    return () => {
      visualViewport.removeEventListener("resize", resize);
      visualViewport.removeEventListener("scroll", resize);
      window.removeEventListener("resize", resize);
    };
  }, [updateKeyboardInset]);
  useEffect(() => {
    if (!focused) return;
    const timer = setTimeout(revealInput, 100);
    return () => clearTimeout(timer);
  }, [focused, keyboardInset, revealInput]);
  const focusInput = (field: "contact" | "code") => {
    activeInput.current = field === "contact" ? contactInput.current : codeInput.current;
    setFocused(field);
  };
  const blurInput = () => {
    activeInput.current = null;
    setFocused(null);
  };
  const [step, setStep] = useState(0);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [method, setMethod] = useState<"phone" | "email">("phone");
  const isPhone = method === "phone";
  const contactLabel = isPhone ? "mobile number" : "email";
  const destination = isPhone ? `+91 ${normalizePhone(phone)}` : email.trim().toLowerCase();
  const [code, setCode] = useState("");
  const [issued, setIssued] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const send = async () => {
    if (busy) return;
    if (isPhone ? !/^[6-9]\d{9}$/.test(normalizePhone(phone)) : !isEmail(email)) { setError("Enter a valid mobile number or email."); return; }
    setBusy(true); setError("");
    try {
      const result = await customerApi.requestOtp(method, isPhone ? normalizePhone(phone) : email.trim().toLowerCase());
      setChallengeId(result.challengeId); setDevCode(result.devCode || ""); setIssued(Date.now()); setNow(Date.now()); setCode(""); setStep(1);
    } catch(e) { setError(e instanceof Error ? e.message : "Could not request OTP."); }
    finally { setBusy(false); }
  };
  const verify = async () => {
    if (busy || !challengeId || code.length !== 6) return;
    setBusy(true); setError("");
    try { const data = await customerApi.verifyOtp(challengeId, code); Keyboard.dismiss(); blurInput(); acceptAccount(data); scroll.current?.scrollTo({y:0,animated:false}); }
    catch(e) { setError(e instanceof Error ? e.message : "Could not verify OTP."); }
    finally { setBusy(false); }
  };
  return (
    <View
      ref={viewport}
      collapsable={false}
      onLayout={updateKeyboardInset}
      style={[styles.screen, { paddingBottom: keyboardInset }]}
    >
      <View ref={scrollViewport} collapsable={false} style={styles.scroll} onLayout={revealInput}>
      <ScrollView
        ref={scroll}
        onLayout={revealInput}
        onContentSizeChange={revealInput}
        onScroll={(event) => { scrollOffset.current = event.nativeEvent.contentOffset.y; }}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
        showsVerticalScrollIndicator={false}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: Math.max(insets.bottom, 20) + 24 }]}
      >
        <View style={styles.brand}>
          <BrandLogo width={120} />
          <View style={styles.badge}>
            <Icon name="heart-outline" size={14} color={colors.purple} />
            <Text style={styles.badgeText}>Care for every day</Text>
          </View>
        </View>
        {!!storageError && <View style={{ gap: 8 }}><Text style={s.error}>{storageError}</Text><Pressable accessibilityRole="button" onPress={retrySession}><Text style={s.link}>Retry connection</Text></Pressable></View>}
        {verified ? (<View style={{ gap: 20 }}>
          <Onboarding
            key={account?.user.id}
            method={account?.identities[0]?.method || method}
            contact={account?.identities[0]?.contact || (isPhone ? normalizePhone(phone) : email.trim().toLowerCase())}
            onFocus={(input, key) => { activeInput.current = input; setFocused(key); }}
            onBlur={blurInput}
            onTabChange={() => { Keyboard.dismiss(); blurInput(); scroll.current?.scrollTo({ y: 0, animated: false }); }}
          />
        </View>) : <>
        <View style={styles.intro}>
          <Text style={styles.eyebrow}>WELCOME TO MERABETTA</Text>
          <Text accessibilityRole="header" style={styles.title}>
            Care for you. Care for family.
          </Text>
          <Text style={styles.description}>
            {step
              ? `Enter the 6-digit verification code for your ${contactLabel}.`
              : "Medicines, everyday care and trusted lab tests. A little closer to you."}
          </Text>
        </View>
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.stepIcon}>
              <Icon name={step ? "key-outline" : "person-outline"} color={colors.purple} size={22} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={s.heading}>{step ? "Verify your OTP" : "Let's get you started"}</Text>
              <Text style={s.muted}>{step ? destination : "Continue with mobile or email."}</Text>
            </View>
          </View>
              <View style={styles.methodPicker}>
                {(["phone", "email"] as const).map((option) => (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    accessibilityState={{ selected: method === option }}
                    onPress={() => {
                      if (busy || method === option) return;
                      Keyboard.dismiss();
                      blurInput();
                      setMethod(option);
                      setError("");
                      setCode("");
                      setStep(0);
                      setIssued(0);
                    }}
                    style={({ pressed }) => [styles.methodOption, method === option && styles.methodSelected, pressed && { opacity: 0.7 }]}
                  >
                    <Icon name={option === "phone" ? "phone-portrait-outline" : "mail-outline"} size={18} color={method === option ? colors.ink : colors.muted} />
                    <Text style={[styles.methodText, method === option && { color: colors.ink }]}>
                      {option === "phone" ? "Mobile" : "Email"}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.label}>{isPhone ? "Mobile number (+91)" : "Email address"}</Text>
              <TextInput
                key={method}
                editable={!step && !busy}
                ref={contactInput}
                style={[styles.field, focused === "contact" && styles.focusedField]}
                accessibilityLabel={isPhone ? "Indian mobile number, country code +91" : "Email address"}
                placeholder={isPhone ? "Enter mobile number" : "Enter email address"}
                autoCapitalize="none"
                keyboardType={isPhone ? "phone-pad" : "email-address"}
                maxLength={isPhone ? 10 : undefined}
                autoComplete={isPhone ? "tel-national" : "email"}
                textContentType={isPhone ? "telephoneNumber" : "emailAddress"}
                autoCorrect={false}
                placeholderTextColor="#777380"
                returnKeyType="done"
                onSubmitEditing={send}
                onFocus={() => focusInput("contact")}
                onBlur={blurInput}
                value={isPhone ? phone : email}
                onChangeText={(value) => isPhone ? setPhone(normalizePhone(value)) : setEmail(value)}
              />
          {!!step && (
            <>
              <Text style={styles.label}>Enter OTP</Text>
              <TextInput
                ref={codeInput}
                key="verification-code"
                style={[
                  styles.field,
                  code.length > 0 && styles.codeField,
                  focused === "code" && styles.focusedField,
                ]}
                accessibilityLabel="Six digit verification code"
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                placeholderTextColor="#777380"
                onFocus={() => focusInput("code")}
                onBlur={blurInput}
                value={code}
                onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
              />
              <Text style={s.muted}>
                · Valid for 10 minutes
              </Text>
            </>
          )}
          {!!devCode && !!step && <Text style={s.muted}>Development OTP: {devCode} (no SMS/email sent)</Text>}
          {error.length > 0 && (
            <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={[s.error, styles.error]}>
              {error}
            </Text>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !!step && code.length !== 6 }}
            onPress={step ? verify : send}
            disabled={busy || (!!step && code.length !== 6)}
            style={({ pressed }) => [styles.primaryButton, (!!step && code.length !== 6) && { opacity: 0.45 }, pressed && { opacity: 0.8 }]}
          >
            {busy && <ActivityIndicator color={colors.onOrange} />}
            <Text style={styles.primaryText}>{busy ? "Please wait..." : step ? "Verify & continue" : "Get OTP"}</Text>
            <Icon name="arrow-forward" color={colors.onOrange} size={19} />
          </Pressable>
          {!!step && (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: now - issued < 30000 }}
                disabled={busy || now - issued < 30000}
                onPress={send}
                style={styles.textButton}
              >
                <Text style={[styles.linkText, now - issued < 30000 && { color: colors.muted }]}>
                  {now - issued < 30000 ? `Resend code in ${Math.ceil((30000 - now + issued) / 1000)}s` : "Resend code"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setStep(0);
                  setError("");
                  setCode("");
                  setIssued(0);
                }}
                style={styles.textButton}
              >
                <Text style={styles.linkText}>{`Change ${contactLabel}`}</Text>
              </Pressable>
            </>
          )}
          {/* <Text style={[s.tiny, { textAlign: "center" }]}>
            Demo registration · No SMS is sent. No real payment is collected.
          </Text> */}
        </View>
        </>}
        <View style={styles.footer}>
          <Icon name="heart-outline" size={15} color={colors.accent} />
          <Text style={styles.footerText}>Your everyday wellness, in one place.</Text>
        </View>
      </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { flexGrow: 1, paddingHorizontal: 22, paddingTop: 16, gap: 14, width: "100%", maxWidth: 500, alignSelf: "center" },
  brand: { alignItems: "center", gap: 4 },
  badge: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "#eee3f5", borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { fontSize: 13, fontWeight: "600", color: colors.purple },
  eyebrow: { fontSize: 12, fontWeight: "700", letterSpacing: 1.6, color: colors.purple },
  intro: { gap: 12 },
  title: { fontSize: 29, fontWeight: "800", letterSpacing: -0.8, color: colors.ink },
  description: { fontSize: 14, lineHeight: 22, color: colors.muted },
  card: { gap: 12, padding: 18, backgroundColor: colors.surface, borderRadius: 20, borderWidth: 1, borderColor: colors.line },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 4 },
  stepIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: colors.lavenderLight, alignItems: "center", justifyContent: "center" },
  methodPicker: { flexDirection: "row", gap: 4, padding: 4, backgroundColor: colors.lavenderLight, borderRadius: 15, marginBottom: 6 },
  methodOption: { flex: 1, minHeight: 44, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 12, borderWidth: 1, borderColor: "transparent" },
  methodSelected: { backgroundColor: "#fff", borderColor: colors.purple },
  methodText: { fontSize: 13, fontWeight: "600", color: colors.muted },
  label: { fontSize: 13, fontWeight: "600", color: colors.ink, marginBottom: -6 },
  field: { ...inputTypography, minHeight: 56, paddingVertical: 16, paddingHorizontal: 16, fontSize: 16, fontWeight: "400", letterSpacing: 0, color: colors.ink, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14 },
  focusedField: { borderColor: colors.purple, backgroundColor: "#fff" },
  codeField: { letterSpacing: 4, textAlign: "center" },
  primaryButton: { minHeight: 52, paddingHorizontal: 22, paddingVertical: 14, borderRadius: 16, backgroundColor: colors.orange, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 12, marginTop: 6 },
  primaryText: { fontSize: 16, fontWeight: "700", color: colors.onOrange },
  textButton: { minHeight: 44, alignItems: "center", justifyContent: "center", padding: 8 },
  linkText: { fontSize: 13, fontWeight: "600", color: colors.purple, textAlign: "center" },
  error: { backgroundColor: "#fff2f3", padding: 12, borderRadius: 12 },
  footer: { flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 7, flexWrap: "wrap", marginTop: "auto", paddingTop: 8 },
  footerText: { fontSize: 13, lineHeight: 18, color: colors.muted },
});
