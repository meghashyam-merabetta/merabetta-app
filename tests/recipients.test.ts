import { ageFromBirthdate } from "../src/services/recipients.ts";
import test from "node:test";
import assert from "node:assert/strict";
import {
  emptyRecipient,
  recipientError,
  recipientSnapshot,
  upsertRecipient,
  restoreRecipients,
  formatAddress,
  personError,
  addressError,
  restoreAddresses,
} from "../src/services/recipients.ts";
test("family members need no address or mobile", () => {
  const member = { ...emptyRecipient(), id: "family-1", name: "Asha", dateOfBirth: "1961-01-01", age: 65, gender: "Female" as const };
  assert.equal(personError(member), "");
  assert.equal(restoreRecipients([member]).length, 1);
  assert.notEqual(personError({ ...member, phone: "123" }), "");
});
test("legacy addresses migrate independently and duplicate addresses are merged", () => {
  const first = person();
  const second = { ...person(), id: "father-1", name: "Arun" };
  const addresses = restoreAddresses(undefined, [first, second]);
  assert.equal(addresses.length, 1);
  assert.equal(addressError(addresses[0]), "");
  assert.deepEqual(restoreAddresses([], [first]), []);
  assert.deepEqual(restoreAddresses([null, { id: "bad" }]), []);
});
const person = () => ({
  ...emptyRecipient(),
  id: "mother-1",
  name: "Asha Patil",
  phone: "9876543210",
  address: {
    line1: "12 Garden Road",
    line2: "Near the park",
    city: "Pune",
    state: "Maharashtra",
    postalCode: "411001",
  },
});
test("onboarding landmark survives saving and restoring and appears in the address", () => {
  const recipient = person();
  const saved = recipientSnapshot({ ...recipient, address: { ...recipient.address, landmark: "  Near City Hospital  " } });
  assert.equal(saved.address.landmark, "Near City Hospital");
  assert.equal(restoreRecipients([saved])[0].address.landmark, "Near City Hospital");
  assert.ok(formatAddress(saved.address).includes("Near City Hospital"));
});
test("recipient requires a name, mobile and complete postal address", () => {
  assert.equal(recipientError(person()), "");
  for (const field of ["name", "phone"] as const) {
    assert.notEqual(recipientError({ ...person(), [field]: "" }), "");
  }
  for (const field of ["line1", "city", "state", "postalCode"] as const) {
    const p = person();
    p.address[field] = "";
    assert.notEqual(recipientError(p), "");
  }
});
test("supports caregiver +91 phone and trims recipient fields", () => {
  const p = person();
  p.name = " Asha Patil ";
  p.phone = "+91 98765 43210";
  assert.equal(recipientError(p), "");
  assert.equal(recipientSnapshot(p).phone, "9876543210");
  assert.equal(recipientSnapshot(p).name, "Asha Patil");
});
test("PIN code and mobile reject malformed values", () => {
  for (const phone of ["123", "1234567890", "98765432100"])
    assert.notEqual(recipientError({ ...person(), phone }), "");
  for (const postalCode of ["000000", "41100", "abc123"]) {
    const p = person();
    p.address.postalCode = postalCode;
    assert.notEqual(recipientError(p), "");
  }
});
test("order snapshots are not changed by later edits or deletion", () => {
  const source = person();
  const order = recipientSnapshot(source);
  let saved = upsertRecipient([], source);
  source.name = "Updated name";
  source.address.line1 = "99 New Street";
  saved = upsertRecipient(saved, source);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].address.line1, "99 New Street");
  assert.equal(order.address.line1, "12 Garden Road");
  assert.equal(order.name, "Asha Patil");
  saved = [];
  assert.equal(order.phone, "9876543210");
});
test("old accounts without saved people and malformed entries restore safely", () => {
  assert.deepEqual(restoreRecipients(undefined), []);
  assert.deepEqual(
    restoreRecipients([null, { id: "bad" }, person(), person()]).map(
      (r) => r.id,
    ),
    ["mother-1"],
  );
});
test("a new person does not inherit another recipient address", () => {
  const p = emptyRecipient();
  assert.equal(p.id, "");
  assert.equal(p.address.line1, "");
  assert.notEqual(recipientError(p), "");
  assert.equal(
    formatAddress(person().address),
    "12 Garden Road, Near the park, Pune, Maharashtra, 411001",
  );
});

test("member age and gender validate and survive saved snapshots", () => {
  const member = { ...person(), dateOfBirth: "1961-01-01", age: 65, gender: "Female" as const };
  assert.equal(personError(member), "");
  const restored = restoreRecipients([recipientSnapshot(member)])[0];
  assert.equal(restored.age, ageFromBirthdate(member.dateOfBirth));
  assert.equal(restored.dateOfBirth, member.dateOfBirth);
  assert.equal(restored.gender, "Female");
  for (const age of [-1, 121, 2.5, NaN]) assert.notEqual(personError({ ...member, age }), "");
  for (const age of [0, 120]) assert.equal(personError({ ...member, age }), "");
});

test("saving members requires birthdate and gender while legacy members still restore", () => {
 const legacy = person();
 assert.notEqual(personError(legacy), "");
 assert.equal(restoreRecipients([legacy]).length, 1);
 const member = { ...legacy, dateOfBirth: "1961-01-01", age: 65, gender: "Female" as const };
 for (const dateOfBirth of [null, undefined, "", "2025-02-29", "2999-01-01"]) assert.notEqual(personError({ ...member, dateOfBirth }), "");
 for (const gender of [null, undefined]) assert.notEqual(personError({ ...member, gender }), "");
});

test("birthdate age handles birthdays, leap dates, invalid and future dates", () => {
 assert.equal(ageFromBirthdate("2000-10-03", "2026-10-02"), 25);
 assert.equal(ageFromBirthdate("2000-10-03", "2026-10-03"), 26);
 assert.equal(ageFromBirthdate("2026-10-03", "2026-10-03"), 0);
 assert.equal(ageFromBirthdate("2000-02-29", "2026-02-28"), 25);
 assert.equal(ageFromBirthdate("2000-02-29", "2026-03-01"), 26);
 for (const date of ["2025-02-29", "2026-04-31", "2026-13-01", "2026-10-04", "1900-01-01", "03/10/2000", ""]) assert.equal(ageFromBirthdate(date, "2026-10-03"), null);
});
