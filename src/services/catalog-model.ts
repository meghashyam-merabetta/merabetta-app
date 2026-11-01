import type { CatalogData, Product } from "../data/types";

export function validateCatalog(value: unknown): CatalogData {
  const d = value as CatalogData;
  const strings = (v: Record<string, unknown>, keys: string[]) =>
    keys.every(
      (k) => typeof v[k] === "string" && (v[k] as string).trim().length > 0,
    );
  const rows = (v: unknown, keys: string[]) =>
    Array.isArray(v) &&
    v.every((r) => r && typeof r === "object" && strings(r, keys)) &&
    new Set(v.map((r) => r.id)).size === v.length;
  const money = (v: { price: number; mrp: number }) =>
    Number.isFinite(v.price) &&
    v.price >= 0 &&
    Number.isFinite(v.mrp) &&
    v.mrp >= v.price;
  if (
    !d ||
    !rows(d.categories, ["id", "name", "icon", "color", "bg"]) ||
    !rows(d.products, [
      "id",
      "name",
      "subtitle",
      "categoryId",
      "image",
      "rating",
    ]) ||
    !rows(d.labs, [
      "id",
      "name",
      "description",
      "rating",
      "image",
      "color",
      "bg",
      "city",
    ]) ||
    !rows(d.tests, ["id", "name", "subtitle", "category", "image", "rating"]) ||
    !rows(d.offerings, ["id", "labId", "testId", "sampleType", "fasting"])
  )
    throw new Error("The catalogue response is invalid. Please try again.");
  if (
    !d.products.every(
      (p) => money(p) && d.categories.some((c) => c.id === p.categoryId) &&
        (p.images === undefined || (Array.isArray(p.images) &&
          p.images.every(image => typeof image === 'string' && image.trim().length > 0))),
    ) ||
    !d.labs.every(
      (l) =>
        typeof l.active === "boolean" && typeof l.homeCollection === "boolean",
    ) ||
    !d.tests.every(
      (t) =>
        Number.isInteger(t.parameters) &&
        t.parameters > 0 &&
        Array.isArray(t.groups) &&
        t.groups.every((g) => typeof g === "string"),
    ) ||
    !d.offerings.every(
      (o) =>
        money(o) &&
        (o.couponEligible === undefined || typeof o.couponEligible === "boolean") &&
        typeof o.available === "boolean" &&
        Number.isFinite(o.reportHours) &&
        o.reportHours > 0 &&
        d.labs.some((l) => l.id === o.labId) &&
        d.tests.some((t) => t.id === o.testId),
    ) ||
    new Set([...d.products, ...d.offerings].map((p) => p.id)).size !==
      d.products.length + d.offerings.length
  )
    throw new Error(
      "The catalogue contains invalid prices or references. Please try again.",
    );
  return d;
}
export function buildCatalog(data: CatalogData) {
  const products: Product[] = data.products.map((p) => ({
    ...p,
    category: data.categories.find((c) => c.id === p.categoryId)!.name,
  }));
  const labs = data.labs.filter((l) => l.active);
  const tests: Product[] = data.offerings
    .filter((o) => o.available && labs.some((l) => l.id === o.labId))
    .map((o) => {
      const test = data.tests.find((t) => t.id === o.testId)!;
      const lab = labs.find((l) => l.id === o.labId)!;
      return {
        ...test,
        ...o,
        lab: true,
        image: data.tests.find(t => t.category === "Thyroid")?.image || "lab.png",
        labName: lab.name,
        subtitle: `${lab.name} · ${test.parameters} parameters`,
      };
    });
  return {
    categories: data.categories,
    labDirectory: data.labs,
    products,
    labs,
    tests,
    catalog: [...products, ...tests],
  };
}
