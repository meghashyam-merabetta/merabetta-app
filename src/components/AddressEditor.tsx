import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Image, Linking, Pressable, Text, TextInput, View } from "react-native";
import { request } from "../services/customer-api";
import type { CareAddress } from "../services/recipients";
import { addressFromLocation, LocationResult, mapPoint } from "../services/location";
import { colors, s } from "../theme";
import { Button, Icon, Loader } from "./ui";

export function AddressEditor({ value, onChange, onBusyChange }: { value: CareAddress; onChange: (address: CareAddress) => void; onBusyChange: (busy: boolean) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<LocationResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [error, setError] = useState("");
  const [mapError, setMapError] = useState("");
  const [mapUri, setMapUri] = useState("");
  const [zoom, setZoom] = useState(16);
  const [reload, setReload] = useState(0);
  const [mapWidth, setMapWidth] = useState(300);
  const [pin, setPin] = useState<{ x: number; y: number } | null>(null);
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
  useEffect(() => {
    let active = true;
    setMapUri(""); setMapError(""); setPin(null);
    if (!location) return;
    request<{ uri: string }>(`/locations/map?lat=${location.latitude}&lon=${location.longitude}&zoom=${zoom}`)
      .then(data => { if (active) setMapUri(data.uri); })
      .catch(e => { if (active) setMapError(e.message); });
    return () => { active = false; };
  }, [location?.latitude, location?.longitude, zoom, reload]);
  const resolve = async (latitude: number, longitude: number) => {
    const id = ++sequence.current;
    setResolving(true); onBusyChange(true); setError("");
    try {
      const result = await request<LocationResult>(`/locations/reverse?lat=${latitude}&lon=${longitude}`);
      if (sequence.current !== id) return;
      onChange(addressFromLocation(latest.current, result));
      setQuery(""); setResults([]);
    } catch (e) { if (sequence.current === id) setError(e instanceof Error ? e.message : "Could not locate this address."); }
    finally { if (sequence.current === id) { setResolving(false); onBusyChange(false); setPin(null); } }
  };
  const field = (label: string, text: string, change: (text: string) => void, numeric = false, maxLength = 200) => <View style={{ gap: 6 }}>
    <Text style={s.text}>{label}</Text>
    <TextInput accessibilityLabel={label} value={text} onChangeText={change} placeholder={label} placeholderTextColor={colors.muted} style={s.field} keyboardType={numeric ? "number-pad" : "default"} maxLength={maxLength} />
  </View>;
  const detail = (houseNumber: string, buildingName: string) => onChange({ ...value, houseNumber, buildingName, line1: [houseNumber ? `Flat / house ${houseNumber}` : "", buildingName].filter(Boolean).join(", ") });
  return <View style={{ gap: 14 }}>
    <Text style={s.heading}>{value.location ? "Change or adjust your location" : "Find your address"}</Text>
    <Text style={s.muted}>Search your area, road or building, then select a suggestion.</Text>
    <TextInput accessibilityLabel="Search address" placeholder="Search area, road or building" placeholderTextColor={colors.muted} value={query} onChangeText={text => { setQuery(text); setError(""); }} style={s.field} autoCorrect={false} maxLength={200} editable={!resolving} />
    {searching && <Loader label="Searching addresses?" />}
    {resolving && <Loader label="Finding address details?" />}
    {results.map((result, index) => <Pressable key={`${result.placeId}-${index}`} accessibilityRole="button" disabled={resolving} onPress={() => resolve(result.latitude, result.longitude)} style={{ padding: 12, borderRadius: 12, backgroundColor: colors.lavenderLight, flexDirection: "row", gap: 10 }}>
      <Icon name="location-outline" color={colors.purple} /><Text style={[s.text, { flex: 1 }]}>{result.displayName}</Text>
    </Pressable>)}
    {location && <>
      <Text style={s.heading}>Adjust collection / delivery pin</Text>
      <Text style={s.muted}>Tap the map or drag the pin to your entrance.</Text>
      <View onLayout={event => setMapWidth(event.nativeEvent.layout.width)} style={{ width: "100%", aspectRatio: 1.5, overflow: "hidden", borderRadius: 16, backgroundColor: colors.lavenderLight }}>
        {!!mapUri && <Image source={{ uri: mapUri }} style={{ width: "100%", height: "100%" }} resizeMode="stretch" />}
        {!mapUri && !mapError && <ActivityIndicator style={{ position: "absolute", top: "45%", left: "45%" }} color={colors.purple} />}
        {!!mapUri && <View accessibilityLabel="Map: tap or drag to adjust pin" style={{ position: "absolute", inset: 0 }}
          onStartShouldSetResponder={() => !resolving}
          onMoveShouldSetResponder={() => !resolving}
          onResponderGrant={event => setPin({ x: event.nativeEvent.locationX, y: event.nativeEvent.locationY })}
          onResponderMove={event => setPin({ x: event.nativeEvent.locationX, y: event.nativeEvent.locationY })}
          onResponderTerminationRequest={() => false}
          onResponderTerminate={() => setPin(null)}
          onResponderRelease={event => {
            const x = Math.max(0, Math.min(mapWidth, event.nativeEvent.locationX));
            const y = Math.max(0, Math.min(mapWidth / 1.5, event.nativeEvent.locationY));
            const point = mapPoint(location.latitude, location.longitude, zoom, (x / mapWidth - 0.5) * 600, (y / (mapWidth / 1.5) - 0.5) * 400);
            resolve(point.latitude, point.longitude);
          }}>
          <View pointerEvents="none" style={{ position: "absolute", left: (pin?.x ?? mapWidth / 2) - 18, top: (pin?.y ?? mapWidth / 3) - 36 }}><Icon name="location" size={36} color={colors.purple} /></View>
        </View>}
      </View>
      {!!mapError && <><Text style={s.error}>{mapError}</Text><Button secondary label="Retry map" onPress={() => setReload(value => value + 1)} /></>}
      <View style={s.row}>
        <Button secondary label="− Zoom out" disabled={zoom <= 10 || resolving} onPress={() => setZoom(z => z - 1)} />
        <Button secondary label="+ Zoom in" disabled={zoom >= 18 || resolving} onPress={() => setZoom(z => z + 1)} />
      </View>
      <View style={{ padding: 14, borderRadius: 14, backgroundColor: colors.lavenderLight, gap: 6 }}>
        <Text style={s.heading}>Selected location</Text><Text style={s.text}>{location.displayName}</Text>
      </View>
    </>}
    {resolving && <Text accessibilityLiveRegion="polite" style={s.muted}>Finding the full address…</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    {field("House / flat number *", value.houseNumber || "", text => detail(text, value.buildingName || ""), false, 40)}
    {field("Apartment / building name", value.buildingName || "", text => detail(value.houseNumber || "", text), false, 140)}
    {field("Landmark (optional)", value.landmark || "", landmark => onChange({ ...value, landmark }))}
    {location && <>
      <Text style={s.muted}>Check the city, state and PIN returned for your location. Fill any missing details.</Text>
      {field("City *", value.city, city => onChange({ ...value, city }), false, 100)}
      {field("State *", value.state, state => onChange({ ...value, state }), false, 100)}
      {field("PIN code *", value.postalCode, text => onChange({ ...value, postalCode: text.replace(/\D/g, "") }), true, 6)}
    </>}
    <Pressable accessibilityRole="link" onPress={() => Linking.openURL("https://locationiq.com/attribution")}><Text style={s.tiny}>Search and maps by LocationIQ · © OpenStreetMap contributors</Text></Pressable>
  </View>;
}
