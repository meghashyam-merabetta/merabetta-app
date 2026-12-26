import { ResponsiveText as Text } from './ResponsiveText';
import React, { useRef, useState } from "react";
import { Pressable, View } from 'react-native';
import { Button, Search } from "./ui";
import { useStore, type Order } from "../services/store";
import { useCatalog } from "../services/catalog-context";
import { ApiError, request } from "../services/customer-api";
import { colors, s } from "../theme";
export function BookingManage({ order, onChanged }: { order: Order; onChanged: (order: Order) => void }) {
  const { state } = useStore();
  const { tests, labLoading, labError, reloadLabs } = useCatalog();
  const [mode, setMode] = useState<"tests" | "member" | null>(null);
  const [memberId, setMember] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const requestKey = useRef("");
  // Healthians now supports cancellation through the provider-aware backend route.
  // Amendments remain available only for providers that expose the amend API.
  const eligible = order.canManageBooking === true && !!order.providerBookingId && order.labId !== 'healthians';
  if (!eligible) return null;
  const members = state.recipients.filter(m => m.id !== order.recipient?.id && !order.additionalMembers?.some(added => added.id === m.id));
  const choices = tests.filter(t => (mode === "member" || !order.items.some(i => i.id === t.id)) && t.name.toLowerCase().includes(search.toLowerCase()));
  const amount = tests.filter(t => selected.includes(t.id)).reduce((sum,t) => sum+t.price,0);
  const open = (next: "tests" | "member") => { setMode(next); setSelected([]); setMember(""); setSearch(""); setError(""); };
  return <View style={{ padding: 16, gap: 12 }}>
    {!mode ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}><View style={{ flex: 1, minWidth: 120 }}><Button secondary label="Add tests" onPress={() => open("tests")} /></View><View style={{ flex: 1, minWidth: 120 }}><Button secondary label="Add family member" onPress={() => open("member")} /></View></View> : <>
      <Text style={s.heading}>{mode === "member" ? "Add family member and tests" : "Add tests for " + order.recipient?.name}</Text>
      <Text style={s.muted}>Changes are allowed before a collection agent is assigned. Address and collection time stay the same.</Text>
      {mode === "member" && <>{members.map(member => <Button key={member.id} secondary disabled={busy || uncertain} label={(memberId === member.id ? "Selected: " : "") + member.name} onPress={() => setMember(member.id)} />)}{!members.length && <Text style={s.muted}>Add another member in Family & Addresses first.</Text>}</>}
      <Search value={search} onChange={setSearch} placeholder="Search tests to add" />
      {!!labError && <><Text style={s.error}>{labError}</Text><Button secondary label="Retry tests" onPress={reloadLabs} /></>}
      {labLoading && <Text style={s.muted}>Loading tests...</Text>}
      {choices.map(test => <Pressable key={test.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(test.id), disabled: busy || uncertain }} disabled={busy || uncertain} onPress={() => setSelected(ids => ids.includes(test.id) ? ids.filter(id => id !== test.id) : [...ids, test.id])} style={{ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: selected.includes(test.id) ? colors.purple : colors.line }}><Text style={s.text}>{selected.includes(test.id) ? "Selected: " : ""}{test.name}</Text><Text style={s.muted}>Rs. {test.price}</Text></Pressable>)}
      <Text style={s.heading}>Estimated additional amount: Rs. {amount}</Text>
      <Text style={s.muted}>Final charges will be confirmed by Redcliffe.</Text>
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
      <Button loading={busy} disabled={uncertain || !selected.length || (mode === "member" && !memberId)} label="Confirm booking update" onPress={async () => {
        if (busy) return;
        setBusy(true); setError("");
        requestKey.current = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random()*16|0; return (c === 'x' ? r : (r&3|8)).toString(16); });
        try { const updated = await request<Order>(`/lab-bookings/${encodeURIComponent(order.id)}/amend`, "POST", { requestKey: requestKey.current, testIds: selected, ...(mode === "member" ? { memberId } : {}) }); onChanged(updated); setMode(null); }
        catch(e) { setError(e instanceof Error ? e.message : "Update could not be verified."); setUncertain(!(e instanceof ApiError) || e.status >= 500 || /verification|verify|support/i.test(e.message)); }
        finally { setBusy(false); }
      }} />
      <Button secondary disabled={busy} label="Close" onPress={() => setMode(null)} />
    </>}
  </View>;
}
