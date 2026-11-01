import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useEffect, useState } from "react";
import { View } from 'react-native';
import { useStore } from "../services/store";
import {
  request,
  saveAccountSession,
  type Account,
} from "../services/customer-api";
import { Button, Card, Icon } from "./ui";
import { colors, s } from "../theme";

export function EmailVerification() {
  const { account, acceptAccount } = useStore();
  const [email, setEmail] = useState(account?.user.email || "");
  const [challenge, setChallenge] = useState<{
    challengeId: string;
    devCode?: string;
    email: string;
  } | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(0);
  const verified = account?.identities.find(
    (identity) =>
      identity.method === "email" && identity.contact === account.user.email,
  );
  useEffect(() => {
    setEmail(account?.user.email || "");
    setChallenge(null);
    setCode("");
    setError("");
  }, [account?.user.id, account?.user.email]);
  useEffect(() => {
    if (!seconds) return;
    const timer = setTimeout(() => setSeconds((n) => Math.max(0, n - 1)), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);
  const send = async () => {
    setBusy(true);
    setError("");
    try {
      const result = await request<{
        challengeId: string;
        devCode?: string;
        resendAfter: number;
      }>("/customers/me/email/request", "POST", {
        email: email.trim().toLowerCase(),
      });
      setChallenge({ ...result, email: email.trim().toLowerCase() });
      setCode("");
      setSeconds(result.resendAfter);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not send code.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Card>
      <View style={s.row}>
        <Icon
          name={verified ? "checkmark-circle" : "mail-outline"}
          color={colors.purple}
        />
        <Text style={s.heading}>
          {verified ? "Email verified" : "Verify email"}
        </Text>
      </View>
      {verified ? (
        <>
          <Text style={s.text}>{verified.contact}</Text>
          <Text style={s.tiny}>
            Use mobile or email OTP to log in to this same account.
          </Text>
        </>
      ) : (
        <>
          <Text style={s.tiny}>
            Verify your email to continue. Use either mobile or email OTP to
            access this same account.
          </Text>
          <TextInput
            accessibilityLabel="Email to verify"
            style={s.field}
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setChallenge(null);
              setCode("");
              setError("");
            }}
            editable={!busy}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Email address"
          />
          {!!challenge && (
            <>
              <Text style={s.tiny}>
                Enter the code sent to {challenge.email}
              </Text>
              {!!challenge.devCode && (
                <Text style={s.tiny}>
                  Development code: {challenge.devCode}
                </Text>
              )}
              <TextInput
                accessibilityLabel="Email verification code"
                style={s.field}
                value={code}
                onChangeText={(text) => setCode(text.replace(/\D/g, ""))}
                editable={!busy}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="6-digit code"
              />
              <Button
                label="Verify email"
                loading={busy}
                disabled={busy || code.length !== 6}
                onPress={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    acceptAccount(
                      await saveAccountSession(
                        await request<Account>(
                          "/customers/me/email/verify",
                          "POST",
                          { challengeId: challenge.challengeId, code },
                        ),
                      ),
                    );
                    setChallenge(null);
                    setCode("");
                  } catch (e) {
                    setError(
                      e instanceof Error
                        ? e.message
                        : "Could not verify email.",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </>
          )}
          <Button
            secondary={!!challenge}
            label={
              seconds
                ? `Resend in ${seconds}s`
                : challenge
                  ? "Resend code"
                  : "Send verification code"
            }
            disabled={busy || seconds > 0 || !email.trim()}
            onPress={() => void send()}
          />
        </>
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
    </Card>
  );
}
