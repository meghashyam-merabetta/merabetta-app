export function ageFromBirthdate(value: string, today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date())) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value || value > today) return null;
  const age = Number(today.slice(0, 4)) - Number(value.slice(0, 4)) - (today.slice(5) < value.slice(5) ? 1 : 0);
  return age >= 0 && age <= 120 ? age : null;
}

export const relationships = [
  "Self",
  "Mother",
  "Father",
  "Spouse",
  "Grandparent",
  "Other",
] as const;
export const genders = ["Female", "Male", "Other", "Prefer not to say"] as const;
export type Gender = (typeof genders)[number];
export type Relationship = (typeof relationships)[number];
export type CareAddress = {
  houseNumber?: string;
  buildingName?: string;
  location?: {
    provider: "locationiq";
    placeId: string;
    displayName: string;
    latitude: number;
    longitude: number;
    address: Record<string, string>;
  } | null;
  line1: string;
  line2: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
};
export type Recipient = {
  id: string;
  name: string;
  relationship: Relationship;
  phone: string;
  age?: number | null;
  dateOfBirth?: string | null;
  gender?: Gender | null;
  address: CareAddress;
  notes: string;
};
export type SavedAddress = CareAddress & { id: string; ownerId?: string; latitude?: number | null; longitude?: number | null };
export function accountId(user: { id?: string; phone?: string; email?: string } | null) {
  return user?.id || (user?.phone ? `phone:${normalizePhone(user.phone)}` : user?.email ? `email:${user.email.trim().toLowerCase()}` : "");
}
export function personError(r: Pick<Recipient, "name" | "relationship" | "phone" | "age" | "gender" | "dateOfBirth">, requireDetails = true): string {
  if (r.name.trim().length < 2) return "Enter the family member's name.";
  if (!relationships.includes(r.relationship)) return "Select a relationship.";
  if (requireDetails && !r.dateOfBirth) return "Enter the family member's birthdate as DD/MM/YYYY.";
  if (r.dateOfBirth && ageFromBirthdate(r.dateOfBirth) == null) return "Enter a valid birthdate (age 0 to 120 years, not in the future).";
  if (requireDetails && r.gender == null) return "Select a gender.";
  if (r.age != null && (!Number.isInteger(r.age) || r.age < 0 || r.age > 120)) return "Enter an age between 0 and 120 years.";
  if (r.gender != null && !genders.includes(r.gender)) return "Select a valid gender.";
  if (r.phone.trim() && !/^[6-9]\d{9}$/.test(normalizePhone(r.phone))) return "Enter a valid 10-digit mobile number or leave it blank.";
  return "";
}
export function addressError(a: CareAddress): string {
  if (a.location && !a.houseNumber?.trim()) return "Enter your house / flat number.";
  if (a.line1.trim().length < 5) return "Enter the house / flat number and street.";
  if (a.city.trim().length < 2 || a.state.trim().length < 2) return "Select state and city.";
  if (!/^[1-9]\d{5}$/.test(a.postalCode.trim())) return "Enter a valid 6-digit PIN code.";
  return "";
}
export function restoreAddresses(value: unknown, legacy: Recipient[] = []): SavedAddress[] {
  const source = Array.isArray(value) ? value : legacy.map(r => ({ ...r.address, id: `address-${r.id}` }));
  const result: SavedAddress[] = [];
  for (const a of source) {
    try {
      if (typeof a.id === "string" && a.id && !addressError(a) && !result.some(x => x.id === a.id || (x.ownerId === a.ownerId && formatAddress(x) === formatAddress(a))))
        result.push({ id: a.id, ...(typeof a.ownerId === "string" ? { ownerId: a.ownerId } : {}), ...recipientSnapshot({ ...emptyRecipient(), address: a }).address });
    } catch { /* Ignore malformed stored addresses. */ }
  }
  return result;
}
export function emptyRecipient(name = "", legacyAddress = ""): Recipient {
  return {
    id: "",
    name,
    relationship: name ? "Self" : "Mother",
    phone: "",
    address: {
      line1: legacyAddress,
      line2: "",
      city: "",
      state: "",
      postalCode: "",
    },
    notes: "",
  };
}
export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length === 12 && digits.startsWith("91")
    ? digits.slice(2)
    : digits;
}
export function recipientError(r: Recipient): string {
  if (r.name.trim().length < 2)
    return "Enter the name of the person receiving this order.";
  if (!relationships.includes(r.relationship))
    return "Choose your relationship with this person.";
  if (!/^[6-9]\d{9}$/.test(normalizePhone(r.phone)))
    return "Enter a valid 10-digit Indian contact mobile number.";
  if (r.address.line1.trim().length < 5)
    return "Enter their house / flat number and street address.";
  if (r.address.city.trim().length < 2 || r.address.state.trim().length < 2)
    return "Enter their city and state.";
  if (!/^[1-9]\d{5}$/.test(r.address.postalCode.trim()))
    return "Enter a valid 6-digit PIN code.";
  return "";
}
export function recipientSnapshot(r: Recipient, id = r.id): Recipient {
  return {
    id,
    name: r.name.trim(),
    relationship: r.relationship,
    phone: normalizePhone(r.phone),
    dateOfBirth: r.dateOfBirth || null,
    age: r.dateOfBirth ? ageFromBirthdate(r.dateOfBirth) : r.age ?? null,
    gender: r.gender ?? null,
    address: {
      ...(r.address.houseNumber !== undefined ? { houseNumber: r.address.houseNumber.trim() } : {}),
      ...(r.address.buildingName !== undefined ? { buildingName: r.address.buildingName.trim() } : {}),
      ...(r.address.location ? { location: { ...r.address.location, address: { ...r.address.location.address } } } : {}),
      line1: r.address.line1.trim(),
      line2: r.address.line2.trim(),
      ...(r.address.landmark?.trim() ? { landmark: r.address.landmark.trim() } : {}),
      city: r.address.city.trim(),
      state: r.address.state.trim(),
      postalCode: r.address.postalCode.trim(),
    },
    notes: r.notes.trim(),
  };
}
export function formatAddress(a: CareAddress) {
  if (a.location) return [a.line1, a.landmark, a.location.displayName, a.city, a.state, a.postalCode].filter(Boolean).filter((part, index, all) => index < 3 || !all.slice(0, 3).some(text => text?.toLowerCase().includes(part!.toLowerCase()))).join(", ");
  return [a.line1, a.line2, a.landmark, a.city, a.state, a.postalCode]
    .filter(Boolean)
    .join(", ");
}
export function upsertRecipient(list: Recipient[], r: Recipient) {
  return list.some((p) => p.id === r.id)
    ? list.map((p) => (p.id === r.id ? recipientSnapshot(r) : p))
    : [...list, recipientSnapshot(r)];
}
export function restoreRecipients(value: unknown): Recipient[] {
  if (!Array.isArray(value)) return [];
  const result: Recipient[] = [];
  for (const item of value) {
    try {
      if (
        typeof item?.id === "string" &&
        item.id &&
        typeof item.notes === "string" &&
        !personError(item, false) &&
        !result.some((r) => r.id === item.id)
      )
        result.push(recipientSnapshot(item));
    } catch {
      /* Skip malformed old local entries. */
    }
  }
  return result;
}
