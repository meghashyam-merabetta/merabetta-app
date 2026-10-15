import test from "node:test";
import assert from "node:assert/strict";
import { addressFromLocation, mapPoint } from "../src/services/location.ts";
import { emptyRecipient, recipientSnapshot, formatAddress } from "../src/services/recipients.ts";

test("adjusting a location preserves house details and stores provider address and coordinates", () => {
  const address = addressFromLocation({ ...emptyRecipient().address, line1: "Flat / house 12, Garden", houseNumber: "12", buildingName: "Garden", landmark: "Near gate" }, {
    provider: "locationiq", placeId: "123", displayName: "Baner Road, Pune, Maharashtra, 411045, India", latitude: 18.56, longitude: 73.78,
    city: "Pune", state: "Maharashtra", postalCode: "411045", address: { road: "Baner Road", city: "Pune", state: "Maharashtra", postcode: "411045", country_code: "in" },
  });
  const saved = recipientSnapshot({ ...emptyRecipient(), address }).address;
  assert.equal(saved.houseNumber, "12"); assert.equal(saved.buildingName, "Garden");
  assert.equal(saved.landmark, "Near gate"); assert.equal(saved.location?.longitude, 73.78);
  assert.equal(saved.location?.address.country_code, "in"); assert.equal(saved.postalCode, "411045");
  assert.match(formatAddress(saved), /Flat \/ house 12, Garden/);
  assert.match(formatAddress(saved), /Baner Road/);
});
test("map pin coordinates retain center and move in correct directions", () => {
  const point = mapPoint(18.56, 73.78, 16, 0, 0);
  assert.ok(Math.abs(point.latitude - 18.56) < 1e-9);
  assert.ok(Math.abs(point.longitude - 73.78) < 1e-9);
  const moved = mapPoint(18.56, 73.78, 16, 100, 100);
  assert.ok(moved.latitude < point.latitude);
  assert.ok(moved.longitude > point.longitude);
});
