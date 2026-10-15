import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const locations: { name: string; cities: string[] }[] = JSON.parse(readFileSync(new URL("../src/data/india-locations.json", import.meta.url), "utf8"));

test("India has 36 distinct populated state/UT selections", () => {
  assert.equal(locations.length, 36);
  assert.equal(new Set(locations.map(s => s.name)).size, 36);
  for (const state of locations) {
    assert.ok(state.cities.length > 0, state.name);
    assert.equal(new Set(state.cities).size, state.cities.length);
    assert.ok(state.cities.every(city => city.trim().length > 0));
  }
});
test("major cities are assigned to the correct states", () => {
  const cities = (state: string) => locations.find(s => s.name === state)!.cities;
  assert.ok(cities("Maharashtra").includes("Pune"));
  assert.ok(cities("Maharashtra").includes("Mumbai"));
  assert.ok(!cities("Gujarat").includes("Pune"));
  assert.ok(cities("Ladakh").includes("Leh"));
  assert.ok(locations.some(s => s.name === "Dadra and Nagar Haveli and Daman and Diu"));
});
