import { ResponsiveText as Text, ResponsiveTextInput as TextInput } from './ResponsiveText';
import { ageFromBirthdate } from "../services/recipients";
import { customerApi } from "../services/customer-api";
import React, { useState } from "react";
import { Pressable, View } from 'react-native';
import { Card, Button, Icon } from "./ui";
import { AddressEditor } from "./AddressEditor";
import { colors, s } from "../theme";
import { useStore } from "../services/store";
import { accountId, emptyRecipient, formatAddress, relationships, genders, Recipient, personError, addressError, recipientSnapshot } from "../services/recipients";
type Props = { value: Recipient; onChange: (r: Recipient) => void; saved: Recipient[]; accountName: string; error: string; isCheckout?: boolean; hasTests?: boolean; section?: "people" | "addresses" | "both"; saveForLater?: boolean; onSaveForLater?: (v: boolean) => void };
export function RecipientForm({ value, onChange, saved, error, isCheckout = false, hasTests = false, section = "both" }: Props) {
  const { state, acceptAccount } = useStore();
  const [busy, setBusy] = useState(false);
  const [locationBusy, setLocationBusy] = useState(false);
  const ownerId = accountId(state.user);
  const addresses = state.addresses.filter(a => a.ownerId === ownerId);
  const [birthdateText, setBirthdateText] = useState("");
  const [person, setPerson] = useState(emptyRecipient());
  const [address, setAddress] = useState(emptyRecipient().address);
  const [addingPerson, setAddingPerson] = useState(false);
  const [addingAddress, setAddingAddress] = useState(false);
  const [personMessage, setPersonMessage] = useState("");
  const [addressMessage, setAddressMessage] = useState("");
  const input = (label: string, text: string, change: (v: string) => void, numeric = false, maxLength?: number) => <View style={{ gap: 7 }}><Text style={s.text}>{label}</Text><TextInput accessibilityLabel={label} placeholder={label} placeholderTextColor={colors.muted} value={text} onChangeText={change} style={s.field} keyboardType={numeric ? "number-pad" : "default"} maxLength={maxLength} /></View>;
  const choosePerson = (p: Recipient) => onChange({ ...value, id: p.id, name: p.name, relationship: p.relationship, phone: p.phone, age: p.age, dateOfBirth: p.dateOfBirth, gender: p.gender });
  return <>
    {section !== "addresses" && (!isCheckout || hasTests) && <Card>
      <Text style={s.title}>{isCheckout ? "Test booking for" : "Saved people"}</Text>
      <Text style={s.muted}>{isCheckout ? "Who is this lab test booking for?" : "Your family members, saved separately from addresses."}</Text>
      {!saved.length && <Text style={s.muted}>No family members saved yet.</Text>}
      {saved.map(p => <Pressable key={p.id} accessibilityRole={isCheckout ? "radio" : "button"} accessibilityLabel={isCheckout ? `Book tests for ${p.name}` : `Edit ${p.name}`} aria-checked={isCheckout && value.id === p.id} accessibilityState={{ checked: isCheckout && value.id === p.id }} onPress={() => { if (isCheckout) choosePerson(p); else { setPerson(recipientSnapshot(p)); setBirthdateText(p.dateOfBirth ? p.dateOfBirth.split("-").reverse().join("/") : ""); setAddingPerson(true); setPersonMessage(""); } }} style={[s.row, { padding: 14, borderWidth: 1, borderRadius: 14, borderColor: isCheckout && value.id === p.id ? colors.purple : colors.line }]}>
        <Icon name={isCheckout ? (value.id === p.id ? "radio-button-on" : "radio-button-off") : "person-outline"} color={colors.purple} />
        <View style={{ flex: 1 }}><Text style={s.heading}>{p.name}</Text><Text style={s.muted}>{p.relationship === "Self" ? "Myself" : p.relationship}{p.age != null ? ` · ${p.age} years` : ""}{p.gender ? ` · ${p.gender}` : ""}{p.phone ? ` · ${p.phone}` : ""}</Text></View>
        {!isCheckout && <Icon name="create-outline" size={18} />}
      </Pressable>)}
      <Button secondary label="Add family member" onPress={() => { setPerson(emptyRecipient()); setBirthdateText(""); setAddingPerson(true); setPersonMessage(""); }} />
      {isCheckout && !!value.id && <Button secondary label="Edit selected member" onPress={() => { setPerson(recipientSnapshot(value)); setBirthdateText(value.dateOfBirth ? value.dateOfBirth.split("-").reverse().join("/") : ""); setAddingPerson(true); setPersonMessage(""); }} />}
      {addingPerson && <>
        {input("Full name", person.name, name => setPerson(p => ({ ...p, name })))}
        <Text style={s.text}>Relationship</Text>
        <View style={s.grid}>{relationships.map(r => <Pressable key={r} accessibilityRole="radio" accessibilityState={{ checked: person.relationship === r }} onPress={() => setPerson(p => ({ ...p, relationship: r }))} style={[s.pill, { minHeight: 44, justifyContent: "center", backgroundColor: person.relationship === r ? colors.lavender : colors.lavenderLight }]}><Text style={s.text}>{r === "Self" ? "Myself" : r}</Text></Pressable>)}</View>
        {input("Birthdate (DD/MM/YYYY) *", birthdateText, text => {
          const digits = text.replace(/\D/g, "").slice(0, 8);
          setBirthdateText([digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/"));
          const dateOfBirth = digits.length === 8 ? digits.slice(4) + "-" + digits.slice(2, 4) + "-" + digits.slice(0, 2) : "";
          setPerson(p => ({ ...p, dateOfBirth, age: ageFromBirthdate(dateOfBirth) }));
        }, true, 10)}
        {person.dateOfBirth && ageFromBirthdate(person.dateOfBirth) != null ? <Text style={[s.muted, { fontSize: 12 }]}>Age: {ageFromBirthdate(person.dateOfBirth)} years</Text> : null}
        <Text style={s.text}>Gender *</Text>
        <View style={s.grid}>{genders.map(gender => <Pressable key={gender} accessibilityRole="radio" accessibilityLabel={gender} accessibilityState={{ checked: person.gender === gender }} onPress={() => setPerson(p => ({ ...p, gender }))} style={[s.pill, { minHeight: 44, justifyContent: "center", backgroundColor: person.gender === gender ? colors.lavender : colors.lavenderLight }]}><Text style={s.text}>{gender}</Text></Pressable>)}</View>
        {input("Mobile number (optional)", person.phone, phone => setPerson(p => ({ ...p, phone: phone.replace(/\D/g, "") })), true, 10)}
        {!!personMessage && <Text accessibilityRole="alert" style={s.error}>{personMessage}</Text>}
        <Button loading={busy} disabled={busy} label={busy ? "Saving..." : "Save family member"} onPress={async () => {
          if (busy) return;
          const problem = personError(person); if (problem) { setPersonMessage(problem); return; }
          setBusy(true); setPersonMessage("");
          try {
            const data = await customerApi.saveMember({ name: person.name.trim(), relationship: person.relationship, phone: person.phone, dateOfBirth: person.dateOfBirth, gender: person.gender ?? null }, person.id || undefined);
            acceptAccount(data);
            const member = person.id ? data.members.find(m => m.id === person.id) : data.members[data.members.length - 1];
            if (isCheckout && member) choosePerson({ ...emptyRecipient(), ...member });
            setAddingPerson(false);
          } catch(e) { setPersonMessage(e instanceof Error ? e.message : "Could not save family member."); }
          finally { setBusy(false); }
        }} />
        <Button secondary label="Cancel" onPress={() => setAddingPerson(false)} />
      </>}
      {isCheckout && <Text style={s.muted}>All lab tests in this order are for the selected person. Book separately for another person.</Text>}
    </Card>}
    {section !== "people" && <Card>
      <Text style={s.title}>{isCheckout ? (hasTests ? "Sample collection / delivery address" : "Delivery address") : "Saved addresses"}</Text>
      {!isCheckout && <Text style={s.muted}>Addresses saved to your account. Add an address independently of family members.</Text>}
      {!addresses.length && <Text style={s.muted}>Add an address to use for orders.</Text>}
      {addresses.map(a => <Pressable key={a.id} accessibilityRole={isCheckout ? "radio" : "button"} accessibilityLabel={isCheckout ? `Use ${formatAddress(a)}` : `Edit ${formatAddress(a)}`} aria-checked={isCheckout && formatAddress(value.address) === formatAddress(a)} accessibilityState={{ checked: isCheckout && formatAddress(value.address) === formatAddress(a) }} onPress={() => { if (isCheckout) onChange({ ...value, address: { ...a } }); else { setAddress(a); setAddingAddress(true); setAddressMessage(""); } }} style={[s.row, { padding: 14, borderWidth: 1, borderRadius: 14, borderColor: isCheckout && formatAddress(value.address) === formatAddress(a) ? colors.purple : colors.line }]}>
        <Icon name={isCheckout ? (formatAddress(value.address) === formatAddress(a) ? "radio-button-on" : "radio-button-off") : "location-outline"} color={colors.purple} /><Text style={[s.text, { flex: 1 }]}>{formatAddress(a)}</Text>
      </Pressable>)}
      <Button secondary label="Add address" onPress={() => { setAddress(emptyRecipient().address); setAddingAddress(true); setAddressMessage(""); }} />
      {isCheckout && !!value.address.line1 && <Button secondary label="Change selected address details" onPress={() => { setAddress(value.address); setAddingAddress(true); setAddressMessage(""); }} />}
      {addingAddress && <>
        <AddressEditor value={address} onChange={setAddress} onBusyChange={setLocationBusy} />
        {!!addressMessage && <Text accessibilityRole="alert" style={s.error}>{addressMessage}</Text>}
        <Button loading={busy} disabled={busy || locationBusy || !address.location} label={busy ? "Saving..." : "Save address"} onPress={async () => {
          if (busy || locationBusy) return;
          if (!address.location) { setAddressMessage("Choose your address from the location suggestions first."); return; }
          const problem = addressError(address); if (problem) { setAddressMessage(problem); return; }
          const id = (address as { id?: string }).id;
          setBusy(true); setAddressMessage("");
          try {
            const payload = recipientSnapshot({ ...emptyRecipient(), address }).address;
            const data = await customerApi.saveAddress(payload, id);
            acceptAccount(data);
            const savedAddress = id ? data.addresses.find(a => a.id === id) : data.addresses[data.addresses.length - 1];
            if (isCheckout && savedAddress) onChange({ ...value, address: savedAddress });
            setAddingAddress(false);
          } catch(e) { setAddressMessage(e instanceof Error ? e.message : "Could not save address."); }
          finally { setBusy(false); }
        }} />
        <Button secondary label="Cancel" onPress={() => setAddingAddress(false)} />
      </>}
      {isCheckout && input("Delivery notes (optional)", value.notes, notes => onChange({ ...value, notes }))}
      {!!error && <Text accessibilityRole="alert" style={s.error}>{error}</Text>}
    </Card>}
  </>;
}
