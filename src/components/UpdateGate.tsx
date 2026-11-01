import { ResponsiveText as Text } from './ResponsiveText';
import React, { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, AppState, Linking, Platform, View } from 'react-native';
import Constants from "expo-constants";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { request } from "../services/customer-api";
import { BrandLogo, Button } from "./ui";
import { colors, s } from "../theme";

type Policy = { minimumBuild: number; storeUrl: string };
const cacheKey = "merabetta-version-policy-v1";
const nativeBuild = Number(Platform.OS === "android" ? Constants.platform?.android?.versionCode : Constants.platform?.ios?.buildNumber);
const enabled = Platform.OS !== "web" && Constants.executionEnvironment !== "storeClient" && Number.isFinite(nativeBuild) && nativeBuild > 0;
function validPolicy(value: Policy | undefined): value is Policy {
  if (!value || !Number.isSafeInteger(value.minimumBuild) || value.minimumBuild < 0) return false;
  if (value.minimumBuild === 0) return true;
  try { const url = new URL(value.storeUrl); return url.protocol === "https:" && url.hostname === (Platform.OS === "android" ? "play.google.com" : "apps.apple.com"); } catch { return false; }
}
export function UpdateGate({ children }: { children: React.ReactNode }) {
  const [policy, setPolicy] = useState<Policy>();
  const [ready, setReady] = useState(!enabled);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const check = useCallback(async () => {
    setChecking(true);
    try {
      const data = await request<{ android: Policy; ios: Policy }>("/version-policy");
      const next = Platform.OS === "android" ? data.android : data.ios;
      if (validPolicy(next)) { setPolicy(next); await AsyncStorage.setItem(cacheKey, JSON.stringify(next)); }
    } catch { /* Keep the last valid policy when offline. */ }
    finally { setReady(true); setChecking(false); }
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    (async () => {
      try { const raw = await AsyncStorage.getItem(cacheKey); const cached = raw ? JSON.parse(raw) : undefined; if (active && validPolicy(cached)) setPolicy(cached); } catch { /* First launch. */ }
      if (active) await check();
    })();
    const listener = AppState.addEventListener("change", state => { if (state === "active") void check(); });
    return () => { active = false; listener.remove(); };
  }, [check]);
  if (!enabled) return <>{children}</>;
  if (!ready) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", gap: 20 }}><BrandLogo /><ActivityIndicator color={colors.purple} /></View>;
  if (!policy || nativeBuild >= policy.minimumBuild) return <>{children}</>;
  return <View style={{ flex: 1, justifyContent: "center", padding: 28, backgroundColor: "#fff", gap: 20 }}>
    <View style={{ alignItems: "center" }}><BrandLogo width={160} /></View>
    <Text style={[s.title, { textAlign: "center" }]}>Update Merabetta</Text>
    <Text style={[s.muted, { textAlign: "center" }]}>A newer version is required to continue. Please update Merabetta from the store.</Text>
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    <Button label={Platform.OS === "android" ? "Update on Play Store" : "Update on App Store"} onPress={async () => { setError(""); try { await Linking.openURL(policy.storeUrl); } catch { setError("Could not open the store. Please try again."); } }} />
    <Button secondary loading={checking} label="Check again" onPress={check} />
  </View>;
}
