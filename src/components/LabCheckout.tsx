import { ResponsiveText as Text } from './ResponsiveText';
import { useCatalog } from '../services/catalog-context';
import React, { useEffect, useRef, useState } from "react";
import { Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Product } from "../data/types";
import { asset } from "../services/assets";
import { request } from "../services/customer-api";
import { addressError, formatAddress, personError, Recipient } from "../services/recipients";
import { colors, s } from "../theme";
import { Button, Card, Icon, Loader } from "./ui";
import { PriceSummary } from "./PriceSummary";
import { RecipientForm } from "./RecipientForm";

import { totals, type Coupon } from "../services/commerce";

export type CollectionSelection = { collectionDate: string; slotId: string };
type Day = { date: string; slots: { id: string; label: string; startTime?: string; available: boolean }[] };
function slotHour(time: Day["slots"][number]) {
  if (time.startTime) return Number(time.startTime.split(":")[0]);
  const match = time.label.match(/^(\d{1,2})(?::\d{2})?\s*(AM|PM)?/i);
  if (!match) return 0;
  const hour = Number(match[1]);
  return match[2] ? hour % 12 + (match[2].toUpperCase() === "PM" ? 12 : 0) : hour;
}
export const collectionDateLabel = (date: string) => new Date(`${date}T00:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });

export function LabCheckout({ coupon, couponPicker, step, onStepChange, items, recipient, onRecipientChange, saved, accountName, selection, onSelectionChange, busy, error, onBook, onCart }: {
  coupon: Coupon | null; couponPicker: React.ReactNode;
  step: number; onStepChange: (step: number) => void; items: (Product & { quantity: number })[];
  recipient: Recipient; onRecipientChange: (recipient: Recipient) => void; saved: Recipient[]; accountName: string;
  selection: CollectionSelection; onSelectionChange: (selection: CollectionSelection) => void;
  busy: boolean; error: string; onBook: () => void; onCart: () => void;
}) {
  const { pricingSettings } = useCatalog();
  const [datesLoading, setDatesLoading] = useState(true);
  const [dates, setDates] = useState<string[]>([]);
  const [slotResult, setSlotResult] = useState<{ key: string; slots: Day["slots"]; serviceable: boolean; message: string } | null>(null);
  const [slotsError, setSlotsError] = useState("");
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [reload, setReload] = useState(0);
  const [validation, setValidation] = useState("");
  const [serviceModal, setServiceModal] = useState(false);
  const notifiedLocation = useRef("");
  const date = selection.collectionDate || dates[0] || "";
  const location = recipient.address.location;
  const provider = items[0]?.labId || 'redcliffe';
  const healthiansDealIds = items.map(item => item.packageCode).filter((code): code is string => !!code);
  const healthiansDealIdsKey = healthiansDealIds.join(',');
  const slotAmount = totals(items, coupon, 'labs', pricingSettings).total;
  const locationKey = location ? location.latitude + ":" + location.longitude : "";
  const requestKey = [date, locationKey, provider, healthiansDealIdsKey, slotAmount].join(":");
  const previousLocation = useRef(locationKey);
  useEffect(() => {
    if (previousLocation.current !== locationKey) {
      previousLocation.current = locationKey;
      notifiedLocation.current = "";
      onSelectionChange({ collectionDate: date, slotId: "" });
    }
  }, [locationKey]);
  useEffect(() => {
    let active = true;
    setDatesLoading(true);
    const loadDates = provider === 'healthians'
      ? Promise.resolve({ dates: Array.from({ length: 8 }, (_, index) => {
          const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());
          const value = new Date(`${today}T00:00:00Z`);
          value.setUTCDate(value.getUTCDate() + index);
          return value.toISOString().slice(0, 10);
        }) })
      : request<{ dates: string[] }>("/redcliffe/dates");
    loadDates.then(data => { if (active) setDates(data.dates); }).catch(e => { if (active) setSlotsError(e.message); }).finally(() => { if (active) setDatesLoading(false); });
    return () => { active = false; };
  }, [reload, provider]);
  useEffect(() => {
    let active = true;
    if (!date || !location || step < 2 || busy) return;
    const load = async () => {
      setSlotsLoading(true); setSlotsError("");
      try {
        const data = provider === 'healthians'
          ? await request<{ slots: Day["slots"]; serviceable: boolean; message?: string }>("/healthians/slots", "POST", {
              date, latitude: location.latitude, longitude: location.longitude,
              postalCode: recipient.address.postalCode,
              amount: slotAmount,
              dealIds: healthiansDealIdsKey.split(',').filter(Boolean),
            })
          : await request<{ slots: Day["slots"]; serviceable: boolean; message: string }>(
              "/redcliffe/slots?collectionDate=" + encodeURIComponent(date) + "&latitude=" + location.latitude + "&longitude=" + location.longitude);
        if (!active) return;
        // Accept both the direct customer API response and deployments that
        // wrap the payload in `data`. Without this, a successful 200 response
        // could still render no slots because `data.slots` was nested.
        const payload = (data as any)?.data && typeof (data as any).data === 'object' ? (data as any).data : data;
        const normalizedSlots = Array.isArray(payload?.slots) ? payload.slots.map((slot: any) => ({
          ...slot,
          id: String(slot.id ?? slot.slot_id ?? slot.stm_id ?? ''),
          label: String(slot.label ?? slot.slot_label ?? `${slot.slot_time ?? ''} – ${slot.end_time ?? ''}`),
          startTime: slot.startTime ?? slot.start_time ?? slot.slot_time,
          available: slot.available !== false && slot.is_available !== false,
        })).filter((slot: any) => slot.id) : [];
        setSlotResult({ serviceable: payload?.serviceable !== false, slots: normalizedSlots, message: payload?.message || '', key: requestKey });
        if (!data.serviceable && notifiedLocation.current !== locationKey) { notifiedLocation.current = locationKey; setServiceModal(true); }
      } catch (e) { if (active) {
        const message = e instanceof Error ? e.message : "Could not check slots.";
        if (/(?:non|not|un)[\s-]*service?able/i.test(message)) {
          setSlotResult({ key: requestKey, slots: [], serviceable: false, message });
          setSlotsError("");
          if (notifiedLocation.current !== locationKey) { notifiedLocation.current = locationKey; setServiceModal(true); }
        } else { setSlotResult(null); setSlotsError(message); }
      } }
      finally { if (active) setSlotsLoading(false); }
    };
    load(); const timer = setInterval(load, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [date, locationKey, reload, step >= 2, busy, provider, recipient.address.postalCode, healthiansDealIdsKey, slotAmount]);
  const days: Day[] = dates.map(value => ({ date: value, slots: slotResult?.key === requestKey && value === date ? slotResult.slots : [] }));
  const day = days.find(day => day.date === date);
  const slot = day?.slots.find(slot => slot.id === selection.slotId && slot.available);
  const bill = totals(items, coupon, "labs", pricingSettings);

  const changeStep = (next: number) => { setValidation(""); onStepChange(next); };
  const next = () => {
    const problem = !items.length ? "Add at least one test to continue." : step === 1
      ? (!saved.some(member => member.id === recipient.id) ? "Select a saved family member." : personError(recipient))
      : step === 2 ? addressError(recipient.address) || (!recipient.address.location ? "Select an area / locality for this address." : "") || (provider === 'redcliffe' && !recipient.address.landmark?.trim() ? "Add a nearby landmark to your collection address." : "") || (!slot ? "Choose an available collection date and time." : "") : "";
    if (problem) { setValidation(problem); return; }
    changeStep(step + 1);
  };
  const tests = <View style={{ gap: 14 }}>{items.map(item => <View key={item.id} style={styles.test}>
    <Image source={asset(item.image)} resizeMode="contain" style={styles.image} />
    <View style={{ flex: 1, gap: 4 }}><Text style={s.heading}>{item.name}</Text><Text style={s.muted}>{item.labName || "Lab test"} · Qty {item.quantity}</Text><Text style={styles.price}>₹{(item.price * item.quantity).toLocaleString("en-IN")}</Text></View>
  </View>)}</View>;
  return <View style={{ gap: 12 }}>
    <Modal visible={serviceModal} transparent animationType="fade" onRequestClose={() => setServiceModal(false)}><View style={s.modal}><Card><View style={{ alignItems: "center" }}><Icon name="location-outline" size={36} color={colors.purple} /></View><Text style={s.title}>Sorry, we cannot collect here yet</Text><Text style={s.muted}>We are sorry, home sample collection is currently unavailable at this location. Please select another address or add a new one to continue.</Text><Button label="Select another address" onPress={() => { setServiceModal(false); onStepChange(2); }} /></Card></View></Modal>
    <View style={styles.progress}>{["Tests", "Member", "Visit", "Review"].map((label, index) => <View key={label} style={styles.progressItem}>
      <View style={[styles.number, index <= step && { backgroundColor: colors.purple }]}>{index < step ? <Icon name="checkmark" size={17} color="#fff" /> : <Text style={{ color: index === step ? "#fff" : colors.muted, fontWeight: "700" }}>{index + 1}</Text>}</View>
      <Text style={[styles.stepLabel, index === step && { color: colors.purple, fontWeight: "700" }]}>{label}</Text>
    </View>)}</View>
    <View style={{ gap: 5 }}><Text style={styles.eyebrow}>STEP {step + 1} OF 4</Text><Text style={s.title}>{["Your selected tests", "Who is this booking for?", "Where and when?", "Review your booking"][step]}</Text><Text style={s.muted}>{["Check your tests before choosing a family member.", "Select or add the family member taking these tests.", "Choose a collection address and a convenient time.", "Check all details, then create your booking."][step]}</Text></View>
    {step === 0 && <Card>{tests}<Button secondary label="Edit tests in cart" onPress={onCart} /></Card>}
    {(step === 1 || step === 2) && <RecipientForm key={step} value={recipient} onChange={value => { setValidation(""); onRecipientChange(value); }} saved={saved} accountName={accountName} error="" isCheckout hasTests section={step === 1 ? "people" : "addresses"} />}
    {step === 2 && <Card>
      <Text style={s.heading}>Choose collection date</Text>
      {datesLoading && <Loader label="Loading collection dates..." />}
      <Text style={s.muted}>{provider === 'healthians' ? 'Today and next 7 days' : 'Today and next 4 days'} · Indian Standard Time</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingVertical: 4 }}>
        {days.map((day, index) => {
          const selected = day.date === date;
          const dayDate = new Date(day.date + "T00:00:00+05:30");
          const part = (options: Intl.DateTimeFormatOptions) => dayDate.toLocaleDateString("en-IN", { ...options, timeZone: "Asia/Kolkata" });
          return <Pressable key={day.date} accessibilityRole="radio" accessibilityLabel={`${index === 0 ? "Today, " : ""}${collectionDateLabel(day.date)}`} aria-checked={selected} accessibilityState={{ checked: selected }} onPress={() => { setValidation(""); onSelectionChange({ collectionDate: day.date, slotId: "" }); }} style={[styles.date, selected && styles.selected]}>
            <Text style={[styles.dateText, selected && styles.white]}>{part({ weekday: "short" })}</Text><Text style={[styles.dateNumber, selected && styles.white]}>{part({ day: "2-digit" })}</Text><Text style={[styles.dateText, selected && styles.white]}>{part({ month: "short" })}</Text>{index === 0 && <Text style={[styles.dateText, selected && styles.white]}>Today</Text>}
          </Pressable>;
        })}
      </ScrollView>
      {!!slotsError && <><Text style={s.error}>{slotsError}</Text><Button secondary label="Retry collection slots" onPress={() => setReload(value => value + 1)} /></>}
      {slotsLoading && <Loader label="Checking collection availability..." />}
      {!location && <Text style={s.muted}>Select an area / locality for your address to see available slots.</Text>}
      {slotResult?.key === requestKey && !!slotResult.message && <Text style={s.muted}>{slotResult.message}</Text>}
      {!!day && !!location && !slotsLoading && !slotsError && slotResult?.key === requestKey && day.slots.length > 0 && <>
        <Text style={s.heading}>Time slots {"\u00B7"} {collectionDateLabel(date)}</Text>
        {[
          { name: "Morning", from: 0, to: 12 },
          { name: "Afternoon", from: 12, to: 17 },
          { name: "Evening", from: 17, to: 24 },
        ].map(group => {
          const times = day.slots.filter(time => slotHour(time) >= group.from && slotHour(time) < group.to);
          return <View key={group.name} style={styles.slotGroup}>
            <Text style={styles.groupTitle}>{group.name}</Text>
            {times.length ? <View style={styles.slots}>{times.map(time => {
              const selected = slot?.id === time.id;
              return <Pressable key={time.id} disabled={!time.available} accessibilityRole="radio" accessibilityLabel={time.label} aria-checked={selected} aria-disabled={!time.available} accessibilityState={{ checked: selected, disabled: !time.available }} onPress={() => { setValidation(""); onSelectionChange({ collectionDate: date, slotId: time.id }); }} style={[styles.slot, selected && styles.selected, !time.available && styles.unavailable]}>
                <Text style={[styles.slotText, selected && styles.white]}>{time.label}</Text>
                {!time.available && <Text style={styles.slotHint}>Unavailable</Text>}
              </Pressable>;
            })}</View> : <Text style={s.tiny}>No slots</Text>}
          </View>;
        })}
        {!slotsLoading && !day.slots.some(slot => slot.available) && <Text style={s.muted}>No collection times are available. Please choose another date or address.</Text>}
      </>}
    </Card>}
    {step === 3 && <>
      <Card><View style={s.between}><Text style={s.heading}>Tests</Text><Button secondary label="Edit tests" disabled={busy} onPress={() => changeStep(0)} /></View>{tests}</Card>
      <Card><View style={s.between}><Text style={s.heading}>Family member</Text><Button secondary label="Change member" disabled={busy} onPress={() => changeStep(1)} /></View><Text style={s.text}>{recipient.name}</Text><Text style={s.muted}>{[recipient.relationship === "Self" ? "Myself" : recipient.relationship, recipient.age != null ? `${recipient.age} years` : "", recipient.gender].filter(Boolean).join(" · ")}</Text></Card>
      <Card><View style={s.between}><Text style={s.heading}>Collection visit</Text><Button secondary label="Change visit" disabled={busy} onPress={() => changeStep(2)} /></View><Text style={s.text}>{formatAddress(recipient.address)}</Text><View style={styles.visit}><Icon name="calendar-outline" color={colors.purple} /><View style={{ flex: 1, gap: 4 }}><Text style={s.heading}>{date ? collectionDateLabel(date) : "Choose a date"}</Text><Text style={s.text}>{slot?.label || "Select a new time slot"}</Text></View></View>{!!recipient.notes && <Text style={s.muted}>{recipient.notes}</Text>}</Card>
      {couponPicker}
      <PriceSummary bill={bill} coupon={coupon} labs />
      <Text style={s.muted}>{provider === 'healthians' ? 'Pay at sample collection.' : 'Payment will be collected by Redcliffe. You will receive a payment link shortly.'}</Text>
      {!slot && <Text style={s.error}>The selected time is no longer available. Change your collection visit.</Text>}
    </>}
    {!!(validation || error) && <Text accessibilityRole="alert" style={s.error}>{validation || error}</Text>}
    <Button loading={busy} label={busy ? "Creating booking…" : step === 3 ? "Create booking" : ["Continue to family member", "Continue to address & slot", "Review booking"][step]} disabled={busy || !items.length || (step >= 2 && slotsLoading) || (step === 3 && !slot)} onPress={step === 3 ? onBook : next} />
    {step > 0 && <Button secondary label="Back" disabled={busy} onPress={() => changeStep(step - 1)} />}
  </View>;
}

const styles = StyleSheet.create({
  progress: { flexDirection: "row", padding: 12, borderRadius: 20, backgroundColor: colors.lavenderLight },
  progressItem: { flex: 1, alignItems: "center", gap: 7 }, number: { width: 30, height: 30, alignItems: "center", justifyContent: "center", borderRadius: 15, backgroundColor: "#fff" }, stepLabel: { fontSize: 13, color: colors.muted },
  eyebrow: { color: colors.purple, fontWeight: "700", fontSize: 12, letterSpacing: 1.5 },
  test: { flexDirection: "row", gap: 12, alignItems: "center" }, image: { width: 58, height: 58, borderRadius: 12, backgroundColor: colors.lavenderLight }, price: { fontSize: 14, fontWeight: "700", color: colors.purple },
  date: { width: 72, minHeight: 88, borderRadius: 17, backgroundColor: colors.lavenderLight, borderWidth: 1, borderColor: colors.line, alignItems: "center", justifyContent: "center", padding: 10, gap: 4 },
  selected: { backgroundColor: colors.purple, borderColor: colors.purple }, dateText: { fontSize: 13, color: colors.muted }, dateNumber: { fontSize: 24, fontWeight: "800", color: colors.ink }, white: { color: "#fff" },
  slotGroup: { gap: 10 }, groupTitle: { fontSize: 13, fontWeight: "700", color: colors.ink },
  slots: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: { width: "48%", minHeight: 48, borderRadius: 12, backgroundColor: colors.lavenderLight, borderWidth: 1, borderColor: colors.line, paddingHorizontal: 6, paddingVertical: 10, alignItems: "center", justifyContent: "center", gap: 3 },
  slotText: { fontSize: 12, fontWeight: "600", color: colors.ink, textAlign: "center" },
  slotHint: { fontSize: 12, color: colors.muted }, unavailable: { opacity: 0.4, backgroundColor: colors.lavenderLight },
  visit: { padding: 14, flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 14, backgroundColor: colors.lavenderLight },
});
