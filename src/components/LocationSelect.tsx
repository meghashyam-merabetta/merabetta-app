import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import React, { useMemo, useState } from "react";
import { FlatList, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { useMasterData, type MasterOption } from "../services/master-api";
import { colors, inputTypography } from "../theme";
import { Icon, Loader } from "./ui";

const searchKey = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function Select({ label, value, options, disabled = false, onSelect }: {
  label: string; value: string; options: string[]; disabled?: boolean; onSelect: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => options.filter(option => searchKey(option).includes(searchKey(query.trim()))), [options, query]);
  const close = () => { Keyboard.dismiss(); setOpen(false); setQuery(""); };
  return <View style={styles.group}>
    <Text style={styles.label}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${value || (disabled ? "Select state first" : "Select " + label.toLowerCase())}`} accessibilityState={{ disabled, expanded: open }} disabled={disabled}
      onPress={() => { Keyboard.dismiss(); setQuery(""); setOpen(true); }} style={[styles.field, disabled && styles.disabled]}>
      <Text style={[styles.value, !value && styles.placeholder]}>{value || (disabled ? "Select state first" : `Select ${label.toLowerCase()}`)}</Text>
      <Icon name="chevron-down" size={18} color={colors.muted} />
    </Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={close} presentationStyle="fullScreen" statusBarTranslucent navigationBarTranslucent>
      {/* A native modal has its own window; measure its safe area locally. */}
      <SafeAreaProvider style={styles.screen}>
      <SafeAreaView edges={["top", "bottom", "left", "right"]} style={styles.screen}>
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : "height"}>
          <View style={styles.header}>
            <Text accessibilityRole="header" style={styles.title}>Select {label.toLowerCase()}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Close selection" onPress={close} style={styles.close}><Icon name="close" /></Pressable>
          </View>
          <TextInput accessibilityLabel={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`} placeholderTextColor="#777380" value={query} onChangeText={setQuery} autoCorrect={false} autoCapitalize="none" style={styles.search} />
          <FlatList data={filtered} keyExtractor={item => item} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag" style={styles.flex}
            initialNumToRender={20} contentContainerStyle={styles.list}
            ListEmptyComponent={<Text style={styles.empty}>No matches found. Try another spelling.</Text>}
            renderItem={({ item }) => <Pressable accessibilityRole="button" accessibilityState={{ selected: value === item }} onPress={() => { onSelect(item); close(); }} style={[styles.option, value === item && styles.selected]}>
              <Text style={styles.value}>{item}</Text>{value === item && <Icon name="checkmark" color={colors.purple} />}
            </Pressable>} />
          <Text style={styles.attribution}>Location data: Countries States Cities Database · ODbL 1.0</Text>
        </KeyboardAvoidingView>
      </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  </View>;
}

export function LocationSelect({ state, city, onChange }: { state: string; city: string; onChange: (state: string, city: string) => void }) {
  const states = useMasterData<MasterOption>("/states");
  const selectedState = states.data.find(item => item.name === state);
  const cityOptions = useMasterData<MasterOption>(selectedState ? `/states/${selectedState.id}/cities` : null);
  const stateNames = states.data.map(item => item.name);
  const cities = cityOptions.data.map(item => item.name);
  return <>
    <Select label="State / Union territory" value={state} options={stateNames} disabled={states.loading || !stateNames.length} onSelect={next => onChange(next, next === state ? city : "")} />
    <Select label="City" value={city} options={cities} disabled={!state || cityOptions.loading || !cities.length} onSelect={next => onChange(state, next)} />
    {(states.loading || cityOptions.loading) && <Loader label="Loading locations..." />}
    {!!states.error && <Pressable onPress={states.retry} accessibilityRole="button"><Text style={styles.attribution}>{states.error} Tap to retry states.</Text></Pressable>}
    {!!cityOptions.error && <Pressable onPress={cityOptions.retry} accessibilityRole="button"><Text style={styles.attribution}>{cityOptions.error} Tap to retry cities.</Text></Pressable>}
  </>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, screen: { flex: 1, backgroundColor: colors.lavenderLight },
  group: { gap: 8 }, label: { fontSize: 13, fontWeight: "600", color: colors.ink },
  field: { minHeight: 54, flexDirection: "row", alignItems: "center", gap: 8, padding: 14, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: colors.surface },
  disabled: { opacity: 0.55 }, value: { ...inputTypography, flex: 1, fontSize: 16, color: colors.ink }, placeholder: { color: "#777380" },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 20, paddingVertical: 12 },
  title: { flex: 1, fontSize: 22, fontWeight: "700", color: colors.ink }, close: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  search: { ...inputTypography, marginHorizontal: 20, marginBottom: 12, padding: 14, minHeight: 54, fontSize: 16, color: colors.ink, borderWidth: 1, borderColor: colors.line, borderRadius: 14, backgroundColor: "#fff" },
  list: { paddingHorizontal: 20, paddingBottom: 24 }, option: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderBottomWidth: 1, borderColor: colors.line, backgroundColor: "#fff" },
  selected: { backgroundColor: colors.lavender }, empty: { padding: 24, color: colors.muted, textAlign: "center" },
  attribution: { fontSize: 10, lineHeight: 15, textAlign: "center", color: colors.muted, paddingHorizontal: 20, paddingVertical: 8 },
});
