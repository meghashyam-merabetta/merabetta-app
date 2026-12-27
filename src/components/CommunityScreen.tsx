import React, { useRef, useState } from "react";
import {
  Image,
  type ImageSourcePropType,
  Linking,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { request } from "../services/customer-api";
import { colors, s } from "../theme";
import { Button, Icon, type IconName } from "./ui";

const PILLARS: {
  icon: IconName;
  image: ImageSourcePropType;
  accentBg: string;
  accentColor: string;
  title: string;
  copy: string;
  points: string[];
}[] = [
  {
    icon: "pulse-outline",
    image: require("../../assets/images/community/learn-with-doctors.jpg"),
    accentBg: "#f4edf9",
    accentColor: colors.purple,
    title: "Learn with Doctors",
    copy: "Short, easy-to-follow 5–10 minute video talks by doctors and specialists—no heavy reading—in English, Hindi, and regional languages.",
    points: [
      "Diabetes, BP, arthritis & medication safety",
      "Fall prevention, balance & memory health",
      "Live Q&A talks with WhatsApp reminders",
    ],
  },
  {
    icon: "people-outline",
    image: require("../../assets/images/community/daily-circles.jpg"),
    accentBg: "#fff4ec",
    accentColor: colors.orange,
    title: "Community & Daily Circles",
    copy: "Warm, moderated circles where seniors connect every morning and evening with like-minded peers and never feel alone.",
    points: [
      "Morning & Evening Prayer, Music & Readers circles",
      "Health support rooms (Diabetes, Heart, Arthritis)",
      "Retired professionals (CAs, Teachers, Officers)",
    ],
  },
  {
    icon: "heart-outline",
    image: require("../../assets/images/community/celebrations.jpg"),
    accentBg: "#eefaf4",
    accentColor: "#117a52",
    title: "Celebrations & Peer Help",
    copy: "Purpose, joy, and family bonding—from sharing life stories to celebrating milestones together.",
    points: [
      "Family-booked Birthdays & Golden/Diamond Anniversaries",
      "Stories by Grandmother & Grandfather",
      "\"Help Me\" peer Q&A for everyday guidance",
    ],
  },
];

const INTEREST_OPTIONS = [
  "Doctor Videos & Talks",
  "Morning / Evening Circles",
  "Join as Expert / Mentor",
  "Family Celebrations",
];

const FAQS = [
  {
    q: "What is Merabetta Services & Community?",
    a: "Merabetta Services & Community (Learn • Heal • Connect) is our video-first wellness and community space designed specifically for adults 55+ and their families.",
  },
  {
    q: "When will the full Services & Community features launch?",
    a: "The full interactive video library, daily circles, and expert rooms are launching soon. You can register your interest below to get early access and updates.",
  },
  {
    q: "Can doctors, dieticians, or retired professionals join as mentors?",
    a: "Yes. Doctors, specialists, and retired professionals (such as CAs, teachers, and officers) can submit an enquiry below to be onboarded for upcoming talks and peer guidance.",
  },
  {
    q: "How can families book celebrations or get support right now?",
    a: "Submit the interest form below or message our care team directly on WhatsApp (+91 89991 88267) and we will assist you personally.",
  },
];

export function CommunityScreen({
  defaultName = "",
  defaultPhone = "",
  defaultEmail = "",
}: {
  defaultName?: string;
  defaultPhone?: string;
  defaultEmail?: string;
}) {
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    "Doctor Videos & Talks",
  ]);
  const [name, setName] = useState(defaultName);
  const [phone, setPhone] = useState(defaultPhone);
  const [email, setEmail] = useState(defaultEmail);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submittedId, setSubmittedId] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const nameInputRef = useRef<TextInput>(null);

  const toggleInterest = (label: string) => {
    setSelectedInterests((curr) =>
      curr.includes(label) ? curr.filter((x) => x !== label) : [...curr, label],
    );
  };

  const submitEnquiry = async () => {
    if (busy) return;
    setError("");
    setSubmittedId("");
    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() && !phone.trim()) {
      setError("Please enter a phone number or email address.");
      return;
    }
    setBusy(true);
    try {
      const interestsText = selectedInterests.length
        ? selectedInterests.join(", ")
        : "General Services & Community Early Access";
      const message = `[Services & Community Interest: ${interestsText}] ${
        notes.trim() || "Interested in joining Merabetta Services & Community."
      }`;
      const res = await request<{ enquiryId: string }>("/contact-enquiries", "POST", {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        message,
      });
      setSubmittedId(res.enquiryId || "submitted");
      setNotes("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not submit your interest.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ gap: 20 }}>
      <View style={styles.bannerFrame}>
        <Image
          source={require("../../assets/images/community-banner.webp")}
          style={styles.banner}
          resizeMode="cover"
        />
      </View>

      {/* Gradient Hero Card */}
      <LinearGradient
        colors={["#f2e6fa", "#faf6fe", "#fff2e9"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.heroCard}
      >
        <View style={styles.pill}>
          <Text style={styles.pillText}>EARLY ACCESS · COMMUNITY</Text>
        </View>
        <Text style={styles.heroTitle}>
          Services &amp; Community —{" "}
          <Text style={{ color: colors.purple }}>Learn • Heal • Connect</Text>
        </Text>
        <Text style={styles.heroCopy}>
          A warm, senior-friendly space built for adults 55+ with short doctor-led health videos,
          daily companionship circles, and peer support—all simple, calm, and easy to follow.
        </Text>
        <View style={styles.heroActions}>
          <Pressable
            accessibilityRole="button"
            onPress={() => nameInputRef.current?.focus()}
            style={styles.primaryBtn}
          >
            <Text style={styles.primaryBtnText}>Join Early Access</Text>
            <Icon name="arrow-forward" size={16} color="#fff" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              void Linking.openURL("https://wa.me/918999188267").catch(() => {})
            }
            style={styles.secondaryBtn}
          >
            <Icon name="logo-whatsapp" size={16} color="#117a52" />
            <Text style={styles.secondaryBtnText}>WhatsApp</Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* 3 Pillars */}
      <View style={{ gap: 12 }}>
        <View style={{ gap: 3 }}>
          <Text style={styles.sectionEyebrow}>CARE PILLARS</Text>
          <Text style={s.title}>What’s in Merabetta Services &amp; Community</Text>
          <Text style={s.muted}>
            Designed for 55+ comfort—video-first, large text, and zero clutter.
          </Text>
        </View>

        {PILLARS.map((pillar) => (
          <View key={pillar.title} style={styles.pillarCard}>
            <Image
              source={pillar.image}
              style={styles.pillarImg}
              resizeMode="cover"
            />
            <View style={styles.pillarBody}>
              <View style={styles.pillarHeader}>
                <View style={[styles.pillarIcon, { backgroundColor: pillar.accentBg }]}>
                  <Icon name={pillar.icon} size={20} color={pillar.accentColor} />
                </View>
                <Text style={styles.pillarTitle}>{pillar.title}</Text>
              </View>
              <Text style={styles.pillarCopy}>{pillar.copy}</Text>
              <View style={styles.pointsBox}>
                {pillar.points.map((pt) => (
                  <View key={pt} style={styles.pointRow}>
                    <Icon
                      name="checkmark-circle"
                      size={16}
                      color={pillar.accentColor}
                    />
                    <Text style={styles.pointText}>{pt}</Text>
                  </View>
                ))}
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Join Early Access Form */}
      <View style={styles.formCard}>
        <LinearGradient
          colors={["#f4edf9", "#fff4ec"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.formHeaderBand}
        >
          <View style={styles.formHead}>
            <View style={styles.formIcon}>
              <Icon name="sparkles-outline" size={20} color={colors.purple} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.sectionEyebrow}>EARLY ACCESS</Text>
              <Text style={s.title}>Join Early Access</Text>
            </View>
          </View>
          <Text style={s.muted}>
            Pick what interests you and our care team will reach out with early access updates.
          </Text>
        </LinearGradient>

        <View style={styles.formBody}>
          <View style={{ gap: 8 }}>
            <Text style={styles.fieldLabel}>I’m interested in</Text>
            <View style={styles.chipsWrap}>
              {INTEREST_OPTIONS.map((opt) => {
                const active = selectedInterests.includes(opt);
                return (
                  <Pressable
                    key={opt}
                    accessibilityRole="button"
                    onPress={() => toggleInterest(opt)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    {active ? (
                      <Icon name="checkmark" size={14} color="#fff" />
                    ) : null}
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {opt}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={{ gap: 12 }}>
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                ref={nameInputRef}
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                placeholderTextColor={colors.muted}
                style={styles.inputField}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Mobile Number</Text>
              <TextInput
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="Mobile number"
                placeholderTextColor={colors.muted}
                style={styles.inputField}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Email Address</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="Email address"
                placeholderTextColor={colors.muted}
                style={styles.inputField}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Notes (optional)</Text>
              <TextInput
                value={notes}
                onChangeText={setNotes}
                multiline
                placeholder="Any notes or questions? (optional)"
                placeholderTextColor={colors.muted}
                style={[styles.inputField, { minHeight: 82, textAlignVertical: "top" }]}
              />
            </View>
          </View>

          {error ? (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          ) : null}
          {submittedId ? (
            <View style={styles.successBox}>
              <Icon name="checkmark-circle" size={18} color="#117a52" />
              <Text style={styles.successText}>
                Thank you! Your interest is registered and our care team will reach out soon.
              </Text>
            </View>
          ) : null}

          <Button loading={busy} label="Register Interest" onPress={submitEnquiry} />
        </View>
      </View>

      {/* FAQs */}
      <View style={{ gap: 10 }}>
        <View style={{ gap: 3 }}>
          <Text style={styles.sectionEyebrow}>COMMON QUESTIONS</Text>
          <Text style={s.title}>Frequently Asked Questions</Text>
        </View>
        {FAQS.map((faq, idx) => {
          const open = openFaq === idx;
          return (
            <Pressable
              key={faq.q}
              accessibilityRole="button"
              onPress={() => setOpenFaq(open ? null : idx)}
              style={[styles.faqCard, open && styles.faqCardOpen]}
            >
              <View style={styles.faqHead}>
                <Text style={[s.heading, { flex: 1, fontSize: 14.5, lineHeight: 20 }]}>
                  {faq.q}
                </Text>
                <View style={[styles.faqChevron, open && styles.faqChevronOpen]}>
                  <Icon
                    name={open ? "chevron-up" : "chevron-down"}
                    size={16}
                    color={open ? "#fff" : colors.purple}
                  />
                </View>
              </View>
              {open ? <Text style={styles.faqAnswer}>{faq.a}</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerFrame: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5d9ee",
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 3,
  },
  banner: {
    width: "100%",
    height: 155,
    backgroundColor: colors.lavenderLight,
  },
  heroCard: {
    borderWidth: 1,
    borderColor: "#e2d3ee",
    borderRadius: 24,
    padding: 20,
    gap: 12,
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 2,
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#f6d3bf",
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 4,
  },
  pillText: { fontSize: 10.5, fontWeight: "800", color: colors.orange, letterSpacing: 0.7 },
  heroTitle: { fontSize: 23, fontWeight: "800", color: colors.ink, lineHeight: 29 },
  heroCopy: { fontSize: 13.5, color: "#433852", lineHeight: 21 },
  heroActions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 4 },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: colors.orange,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 11,
    shadowColor: colors.orange,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 2,
  },
  primaryBtnText: { fontSize: 13.5, fontWeight: "700", color: "#fff" },
  secondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#b9e4cd",
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 11,
  },
  secondaryBtnText: { fontSize: 13.5, fontWeight: "700", color: "#117a52" },
  sectionEyebrow: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.9,
    color: colors.orange,
  },
  pillarCard: {
    backgroundColor: "#fff",
    borderRadius: 22,
    borderWidth: 1,
    borderColor: "#e8ddf2",
    overflow: "hidden",
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 1,
  },
  pillarImg: {
    width: "100%",
    height: 110,
    backgroundColor: colors.lavenderLight,
  },
  pillarBody: {
    padding: 18,
    gap: 12,
  },
  pillarHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  pillarIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  pillarTitle: { flex: 1, fontSize: 17, fontWeight: "700", color: colors.ink },
  pillarCopy: { fontSize: 13, color: colors.muted, lineHeight: 20 },
  pointsBox: {
    backgroundColor: "#faf8fc",
    borderRadius: 14,
    padding: 12,
    gap: 8,
  },
  pointRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  pointText: { flex: 1, fontSize: 13, color: colors.ink, lineHeight: 18 },
  formCard: {
    backgroundColor: "#fff",
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: "#dfd0ec",
    overflow: "hidden",
    shadowColor: "#8453a7",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 2,
  },
  formHeaderBand: {
    padding: 20,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#ece2f4",
  },
  formBody: {
    padding: 20,
    gap: 16,
  },
  fieldGroup: { gap: 6 },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: colors.ink },
  formHead: { flexDirection: "row", alignItems: "center", gap: 12 },
  formIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#faf7fc",
    borderWidth: 1,
    borderColor: colors.line,
  },
  chipActive: { backgroundColor: colors.purple, borderColor: colors.purple },
  chipText: { fontSize: 12, fontWeight: "600", color: colors.ink },
  chipTextActive: { color: "#fff" },
  inputField: {
    ...s.field,
    backgroundColor: "#faf8fc",
    borderColor: "#e5d9ee",
  },
  successBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#eefaf4",
    borderWidth: 1,
    borderColor: "#c8ebd9",
    borderRadius: 14,
    padding: 12,
  },
  successText: { flex: 1, fontSize: 13, color: "#117a52", fontWeight: "600" },
  faqCard: {
    backgroundColor: "#fff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e8ddf2",
    padding: 16,
    gap: 10,
  },
  faqCardOpen: {
    backgroundColor: "#faf7fc",
    borderColor: "#d5bfe8",
  },
  faqHead: { flexDirection: "row", alignItems: "center", gap: 10 },
  faqChevron: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.lavenderLight,
    alignItems: "center",
    justifyContent: "center",
  },
  faqChevronOpen: { backgroundColor: colors.purple },
  faqAnswer: { fontSize: 13, color: colors.muted, lineHeight: 20 },
});
