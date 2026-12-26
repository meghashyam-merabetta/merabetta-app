import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ApiError } from "../services/customer-api";
import {
  isPreviewHomeId,
  OldAgeHome,
  SeniorLivingEnquiry,
  seniorLivingApi,
} from "../services/senior-living-api";

const PREVIEW_ENQUIRIES_KEY = "merabetta-preview-enquiries-v1";

async function readPreviewEnquiries(): Promise<SeniorLivingEnquiry[]> {
  try {
    const raw = await AsyncStorage.getItem(PREVIEW_ENQUIRIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function savePreviewEnquiry(enquiry: SeniorLivingEnquiry): Promise<void> {
  try {
    const current = await readPreviewEnquiries();
    const next = [enquiry, ...current.filter((item) => item.id !== enquiry.id)].slice(0, 50);
    await AsyncStorage.setItem(PREVIEW_ENQUIRIES_KEY, JSON.stringify(next));
  } catch {
    /* ignore storage errors */
  }
}
import { colors, s } from "../theme";
import { Button, Card, Empty, Icon, Loader } from "./ui";

const RELATION_OPTIONS = [
  "Father",
  "Mother",
  "Spouse",
  "Grandparent",
  "Self",
  "Other",
];

const SERVICE_OPTIONS = [
  "Assisted Living",
  "Independent Living",
  "Dementia Care",
  "Palliative Care",
  "Day Care Services",
  "Home Hospital",
  "Other",
];

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

function toIsoDate(year: number, month: number, day: number): string {
  return `${year}-${pad2(month + 1)}-${pad2(day)}`;
}

export function SeniorLivingEnquiryForm({
  home,
  defaultName = "",
  defaultPhone = "",
  defaultEmail = "",
  onBack,
  onNeedSubscription,
  onSubmitted,
}: {
  home: OldAgeHome;
  defaultName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
  onBack: () => void;
  onNeedSubscription: () => void;
  onSubmitted: () => void;
}) {
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(defaultEmail);
  const [residentRelation, setResidentRelation] = useState("");
  const [serviceInterested, setServiceInterested] = useState("");
  const [preferredVisitDate, setPreferredVisitDate] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [relationOpen, setRelationOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);

  const today = useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      iso: toIsoDate(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const [calYear, setCalYear] = useState(today.year);
  const [calMonth, setCalMonth] = useState(today.month);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [calYear, calMonth]);

  const changeMonth = (delta: number) => {
    const next = new Date(calYear, calMonth + delta, 1);
    setCalYear(next.getFullYear());
    setCalMonth(next.getMonth());
  };

  const submit = async () => {
    if (busy) return;
    setError("");
    const cleanPhone = phone.replace(/\D/g, "");
    if (!name.trim() || !email.trim()) {
      setError("Name and email are required.");
      return;
    }
    if (!/^\d{10,15}$/.test(cleanPhone)) {
      setError("Enter a valid 10-digit mobile number.");
      return;
    }
    if (!residentRelation.trim()) {
      setError("Please enter resident relation (e.g. Father, Mother, Self).");
      return;
    }
    if (!serviceInterested.trim()) {
      setError("Please select a service interested.");
      return;
    }
    setBusy(true);
    try {
      if (isPreviewHomeId(home.id)) {
        const homeLabel = home.homeName || home.name || "Senior Living Home";
        const contactMessage = [
          `Senior Living Home Enquiry: ${homeLabel} (${home.id})`,
          `Enquiring for: ${residentRelation.trim()}`,
          `Service interested: ${serviceInterested.trim()}`,
          preferredVisitDate.trim() ? `Preferred visit date: ${preferredVisitDate.trim()}` : "",
          message.trim() ? `Notes: ${message.trim()}` : "",
        ]
          .filter(Boolean)
          .join("\n");
        const res = await seniorLivingApi.submitContactEnquiry({
          name: name.trim(),
          email: email.trim(),
          phone: cleanPhone,
          message: contactMessage,
        });
        await savePreviewEnquiry({
          id: res.enquiryId || `ENQ-${Date.now()}`,
          homeId: home.id,
          homeName: homeLabel,
          city: home.city,
          state: home.state,
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim(),
          residentRelation: residentRelation.trim(),
          serviceInterested: serviceInterested.trim(),
          preferredVisitDate: preferredVisitDate.trim() || undefined,
          message: message.trim() || undefined,
          status: "Submitted",
          createdAt: new Date().toISOString(),
        });
      } else {
        await seniorLivingApi.submitEnquiry({
          homeId: home.id,
          name: name.trim(),
          phone: cleanPhone,
          email: email.trim(),
          residentRelation: residentRelation.trim(),
          serviceInterested: serviceInterested.trim(),
          preferredVisitDate: preferredVisitDate.trim() || undefined,
          message: message.trim() || undefined,
        });
      }
      onSubmitted();
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        onNeedSubscription();
        return;
      }
      setError(e instanceof Error ? e.message : "Could not submit enquiry.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={s.title}>Enquire: {home.homeName || home.name}</Text>

      <Card>
        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Number</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="Mobile number"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="Email address"
            placeholderTextColor={colors.muted}
            style={s.field}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Resident Relation</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRelationOpen(true)}
            style={styles.selectBox}
          >
            <Text
              style={[
                styles.selectText,
                !residentRelation && { color: colors.muted },
              ]}
            >
              {residentRelation || "Select resident relation"}
            </Text>
            <Icon name="chevron-down" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Service Interested</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setServiceOpen(true)}
            style={styles.selectBox}
          >
            <Text
              style={[
                styles.selectText,
                !serviceInterested && { color: colors.muted },
              ]}
            >
              {serviceInterested || "Select a service"}
            </Text>
            <Icon name="chevron-down" size={18} color={colors.muted} />
          </Pressable>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Preferred Visit Date</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setCalendarOpen(true)}
            style={styles.selectBox}
          >
            <Text
              style={[
                styles.selectText,
                !preferredVisitDate && { color: colors.muted },
              ]}
            >
              {preferredVisitDate || "Select preferred visit date (optional)"}
            </Text>
            <Icon name="calendar-outline" size={18} color={colors.purple} />
          </Pressable>
        </View>

        <View style={styles.fieldGroup}>
          <Text style={styles.label}>Message</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            multiline
            placeholder="Message / care requirements (optional)"
            placeholderTextColor={colors.muted}
            style={[s.field, { minHeight: 84, textAlignVertical: "top" }]}
          />
        </View>

        {error ? (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        ) : null}

        <Button loading={busy} label="Submit Enquiry" onPress={submit} />
      </Card>

      {/* Resident Relation Dropdown Modal */}
      <Modal
        visible={relationOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setRelationOpen(false)}
      >
        <View style={s.modal}>
          <Card>
            <Text style={s.title}>Resident Relation</Text>
            <View style={{ gap: 6 }}>
              {RELATION_OPTIONS.map((opt) => {
                const selected = residentRelation === opt;
                return (
                  <Pressable
                    key={opt}
                    accessibilityRole="button"
                    onPress={() => {
                      setResidentRelation(opt);
                      setRelationOpen(false);
                    }}
                    style={[styles.optionRow, selected && styles.optionRowSelected]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selected && { color: colors.purple, fontWeight: "700" },
                      ]}
                    >
                      {opt}
                    </Text>
                    {selected ? (
                      <Icon name="checkmark" size={18} color={colors.purple} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <Button secondary label="Cancel" onPress={() => setRelationOpen(false)} />
          </Card>
        </View>
      </Modal>

      {/* Service Interested Dropdown Modal */}
      <Modal
        visible={serviceOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setServiceOpen(false)}
      >
        <View style={s.modal}>
          <Card>
            <Text style={s.title}>Service Interested</Text>
            <View style={{ gap: 6 }}>
              {SERVICE_OPTIONS.map((opt) => {
                const selected = serviceInterested === opt;
                return (
                  <Pressable
                    key={opt}
                    accessibilityRole="button"
                    onPress={() => {
                      setServiceInterested(opt);
                      setServiceOpen(false);
                    }}
                    style={[styles.optionRow, selected && styles.optionRowSelected]}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        selected && { color: colors.purple, fontWeight: "700" },
                      ]}
                    >
                      {opt}
                    </Text>
                    {selected ? (
                      <Icon name="checkmark" size={18} color={colors.purple} />
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
            <Button secondary label="Cancel" onPress={() => setServiceOpen(false)} />
          </Card>
        </View>
      </Modal>

      {/* Preferred Visit Date Calendar Modal */}
      <Modal
        visible={calendarOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarOpen(false)}
      >
        <View style={s.modal}>
          <Card>
            <View style={styles.calHeader}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                onPress={() => changeMonth(-1)}
                style={styles.calArrow}
              >
                <Icon name="chevron-back" size={18} color={colors.ink} />
              </Pressable>
              <Text style={s.heading}>
                {MONTHS[calMonth]} {calYear}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Next month"
                onPress={() => changeMonth(1)}
                style={styles.calArrow}
              >
                <Icon name="chevron-forward" size={18} color={colors.ink} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {WEEKDAYS.map((w) => (
                <Text key={w} style={styles.weekLabel}>
                  {w}
                </Text>
              ))}
            </View>

            <View style={styles.calGrid}>
              {calendarCells.map((day, idx) => {
                if (!day) {
                  return <View key={`empty-${idx}`} style={styles.calCell} />;
                }
                const iso = toIsoDate(calYear, calMonth, day);
                const disabled = iso < today.iso;
                const selected = preferredVisitDate === iso;
                return (
                  <Pressable
                    key={iso}
                    disabled={disabled}
                    accessibilityRole="button"
                    onPress={() => {
                      setPreferredVisitDate(iso);
                      setCalendarOpen(false);
                    }}
                    style={[
                      styles.calCell,
                      selected && styles.calCellSelected,
                      disabled && { opacity: 0.3 },
                    ]}
                  >
                    <Text
                      style={[
                        styles.calDayText,
                        selected && { color: "#fff", fontWeight: "700" },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              {preferredVisitDate ? (
                <View style={{ flex: 1 }}>
                  <Button
                    secondary
                    label="Clear"
                    onPress={() => {
                      setPreferredVisitDate("");
                      setCalendarOpen(false);
                    }}
                  />
                </View>
              ) : null}
              <View style={{ flex: 1 }}>
                <Button
                  secondary
                  label="Cancel"
                  onPress={() => setCalendarOpen(false)}
                />
              </View>
            </View>
          </Card>
        </View>
      </Modal>
    </View>
  );
}

export function SeniorLivingEnquiriesList({ onBack }: { onBack: () => void }) {
  const [items, setItems] = useState<SeniorLivingEnquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [res, localPreview] = await Promise.all([
        seniorLivingApi.listEnquiries(),
        readPreviewEnquiries(),
      ]);
      const apiItems = res.data || [];
      const seen = new Set(apiItems.map((item) => item.id));
      const merged = [
        ...localPreview.filter((item) => !seen.has(item.id)),
        ...apiItems,
      ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setItems(merged);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load enquiries.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={{ gap: 14 }}>
      <Text style={s.title}>My Senior Living Enquiries</Text>

      {loading ? (
        <Loader label="Loading enquiries…" />
      ) : error ? (
        <Card>
          <Text style={s.error}>{error}</Text>
          <Button secondary label="Retry" onPress={load} />
        </Card>
      ) : !items.length ? (
        <Empty
          title="No enquiries yet"
          description="Enquiries you send to old-age homes will appear here."
          action="Browse Homes"
          onPress={onBack}
        />
      ) : (
        <View style={{ gap: 12 }}>
          {items.map((item) => (
            <Card key={item.id}>
              <View style={[s.row, { justifyContent: "space-between", alignItems: "center" }]}>
                <Text style={[s.heading, { flex: 1 }]}>
                  {item.homeName || "Senior Living Home"}
                </Text>
                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 8,
                    backgroundColor: colors.lavenderLight,
                  }}
                >
                  <Text style={{ fontSize: 11, fontWeight: "700", color: colors.purple }}>
                    {item.status}
                  </Text>
                </View>
              </View>
              {item.city || item.state ? (
                <Text style={s.muted}>
                  {[item.city, item.state].filter(Boolean).join(", ")}
                </Text>
              ) : null}
              {item.serviceInterested ? (
                <Text style={s.text}>Service: {item.serviceInterested}</Text>
              ) : null}
              {item.preferredVisitDate ? (
                <Text style={s.muted}>Preferred Visit: {item.preferredVisitDate}</Text>
              ) : null}
              {item.message ? <Text style={s.muted}>{item.message}</Text> : null}
            </Card>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { gap: 6 },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.ink,
  },
  selectBox: {
    borderWidth: 1,
    borderColor: "#e9e5f3",
    borderRadius: 14,
    paddingHorizontal: 15,
    minHeight: 48,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  selectText: { fontSize: 14, color: colors.ink, flex: 1 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: "#faf7fc",
  },
  optionRowSelected: {
    backgroundColor: colors.lavenderLight,
    borderWidth: 1,
    borderColor: colors.lavender,
  },
  optionText: { fontSize: 14, color: colors.ink },
  calHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  calArrow: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.lavenderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  weekRow: { flexDirection: "row" },
  weekLabel: {
    flex: 1,
    textAlign: "center",
    fontSize: 11,
    fontWeight: "700",
    color: colors.muted,
  },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: {
    width: "14.285%",
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  calCellSelected: { backgroundColor: colors.orange },
  calDayText: { fontSize: 13.5, color: colors.ink },
});
