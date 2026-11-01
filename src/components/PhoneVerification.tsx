import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useEffect, useState } from "react";
import { View } from 'react-native';
import { request, saveAccountSession, Account } from "../services/customer-api";
import { useStore } from "../services/store";
import { Button } from "./ui";
import { s } from "../theme";

export function PhoneVerification({ phone }: { phone: string }) {
  const { account, acceptAccount } = useStore();
  const [challenge, setChallenge] = useState<{
    challengeId: string;
    devCode?: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const verified = account?.identities.some(
    (i) => i.method === "phone" && i.contact === phone,
  );
  useEffect(() => {
    setChallenge(null);
    setCode("");
    setError("");
  }, [phone]);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds((n) => n - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  async function send() {
    setBusy(true);
    setError("");
    try {
      const result = await request<{
        challengeId: string;
        devCode?: string;
        resendAfter: number;
      }>("/customers/me/phone/request", "POST", { phone });
      setChallenge(result);
      setSeconds(result.resendAfter);
      setCode("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send OTP");
    } finally {
      setBusy(false);
    }
  }
  async function verify() {
    if (!challenge) return;
    setBusy(true);
    setError("");
    try {
      acceptAccount(
        await saveAccountSession(
          await request<Account>("/customers/me/phone/verify", "POST", {
            challengeId: challenge.challengeId,
            code,
          }),
        ),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not verify mobile");
    } finally {
      setBusy(false);
    }
  }
  if (verified) return <Text style={s.tiny}>Mobile verified</Text>;
  return (
    <View style={{ gap: 10 }}>
      <Text style={s.tiny}>
        Verify your mobile number to complete email signup.
      </Text>
      {!!challenge && (
        <>
          <TextInput
            style={s.field}
            accessibilityLabel="Mobile verification OTP"
            value={code}
            onChangeText={(v) => setCode(v.replace(/\D/g, ""))}
            maxLength={6}
            keyboardType="number-pad"
            placeholder="6-digit mobile OTP"
          />
          {!!challenge.devCode && (
            <Text style={s.tiny}>Development code: {challenge.devCode}</Text>
          )}
          <Button
            label="Verify mobile"
            disabled={busy || code.length !== 6}
            loading={busy}
            onPress={() => void verify()}
          />
        </>
      )}
      <Button
        secondary
        label={
          seconds
            ? `Resend in ${seconds}s`
            : challenge
              ? "Resend mobile OTP"
              : "Send mobile OTP"
        }
        disabled={busy || seconds > 0 || !/^[6-9]\d{9}$/.test(phone)}
        onPress={() => void send()}
      />
      {!!error && <Text style={s.error}>{error}</Text>}
    </View>
  );
}
