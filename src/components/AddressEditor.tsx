import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useEffect, useRef, useState } from "react";
import { Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { request } from "../services/customer-api";
import type { CareAddress } from "../services/recipients";
import { addressFromLocation, LocationResult } from "../services/location";
import { colors, s } from "../theme";
import { Button, Icon, Loader } from "./ui";

export function AddressEditor({ value, onChange, onBusyChange }: { value: CareAddress; onChange: (address: CareAddress) => void; onBusyChange: (busy: boolean) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState("");
  const [selecting, setSelecting] = useState(false);
  const sequence = useRef(0);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => () => { sequence.current++; onBusyChange(false); }, []);
  useEffect(() => {
    let active = true;
    setResults([]);
    if (query.trim().length < 3) { setSearching(false); return; }
    setSearching(true);
    const timer = setTimeout(() => {
      request<{ data: LocationResult[] }>(`/locations/search?q=${encodeURIComponent(query.trim())}`)
        .then(({ data }) => { if (active) { setResults(data); setError(data.length ? "" : "No matching address. Try a nearby road or locality."); } })
        .catch(e => { if (active) setError(e.message); })
        .finally(() => { if (active) setSearching(false); });
    }, 400);
    return () => { active = false; clearTimeout(timer); };
  }, [query]);
  const location = value.location;
  const resolve = async (latitude: number, longitude: number) => {
    const id = ++sequence.current;
    setResolving(true); onBusyChange(true); setError("");
    try {
      const result = await request<LocationResult>(`/locations/reverse?lat=${latitude}&lon=${longitude}`);
      if (sequence.current !== id) return;
      onChange(addressFromLocation(latest.current, result));
      setQuery(""); setResults([]); setSelecting(false);
    } catch (e) { if (sequence.current === id) setError(e instanceof Error ? e.message : "Could not locate this address."); }
    finally { if (sequence.current === id) { setResolving(false); onBusyChange(false); } }
  };
  const field = (label: string, text: string, change: (text: string) => void, numeric = false, maxLength = 200, disabled = false) => <View style={{ gap: 6 }}>
    <Text style={s.text}>{label}</Text>
    <TextInput accessibilityLabel={label} accessibilityState={{ disabled }} editable={!disabled} value={text} onChangeText={change} placeholder={label} placeholderTextColor={colors.muted} style={[s.field, disabled && { backgroundColor: colors.lavenderLight, color: colors.muted }]} keyboardType={numeric ? "number-pad" : "default"} maxLength={maxLength} />
  </View>;
  const detail = (houseNumber: string, buildingName: string) => onChange({ ...value, houseNumber, buildingName, line1: [houseNumber ? `Flat / house ${houseNumber}` : "", buildingName].filter(Boolean).join(", ") });
  return <View style={{ gap: 14 }}>
    <Text style={s.heading}>Area / locality *</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Select area or locality" onPress={() => { setSelecting(true); setError(""); }} style={{ padding: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 14, flexDirection: "row", gap: 10 }}>
      <Icon name="location-outline" color={colors.purple} /><Text style={[s.text, { flex: 1 }]}>{location?.displayName || "Select area / locality"}</Text><Icon name="chevron-forward" color={colors.purple} />
    </Pressable>
    {!location && <Text style={s.tiny}>Select your area before saving this address.</Text>}
    <Modal visible={selecting} transparent animationType="slide" onRequestClose={() => { if (!resolving) setSelecting(false); }}>
      <View style={s.modal}><View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 18, gap: 12, width: "100%", maxHeight: "85%" }}>
        <Text style={s.title}>Select area / locality</Text>
        <TextInput accessibilityLabel="Search area or locality" placeholder="Search area, road or building" placeholderTextColor={colors.muted} value={query} onChangeText={text => { setQuery(text); setError(""); }} style={s.field} autoCorrect={false} maxLength={200} editable={!resolving} autoFocus />
        {searching && <Loader label="Searching areas..." />}
        {resolving && <Loader label="Loading address details..." />}
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 8 }}>
          {results.map((result, index) => <Pressable key={result.placeId + index} accessibilityRole="button" disabled={resolving} onPress={() => void resolve(result.latitude, result.longitude)} style={{ padding: 12, borderRadius: 12, backgroundColor: colors.lavenderLight, flexDirection: "row", gap: 10 }}>
            <Icon name="location-outline" color={colors.purple} /><Text style={[s.text, { flex: 1 }]}>{result.displayName}</Text>
          </Pressable>)}
        </ScrollView>
        {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
        <Button secondary label="Close" disabled={resolving} onPress={() => setSelecting(false)} />
      </View></View>
    </Modal>
    {field("House / flat number *", value.houseNumber || "", text => detail(text, value.buildingName || ""), false, 40)}
    {field("Apartment / building name", value.buildingName || "", text => detail(value.houseNumber || "", text), false, 140)}
    {field("Landmark (optional)", value.landmark || "", landmark => onChange({ ...value, landmark }))}
    {location && <>
      <Text style={s.muted}>City, state and PIN are filled from your selected location. Change the area / locality to update them.</Text>
      {field("City *", value.city, city => onChange({ ...value, city }), false, 100, true)}
      {field("State *", value.state, state => onChange({ ...value, state }), false, 100, true)}
      {field("PIN code *", value.postalCode, text => onChange({ ...value, postalCode: text.replace(/\D/g, "") }), true, 6, true)}
    </>}
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL("https://locationiq.com/attribution")}><Text style={s.tiny}>Address search by LocationIQ · © OpenStreetMap contributors</Text></Pressable>
  </View>;
}
