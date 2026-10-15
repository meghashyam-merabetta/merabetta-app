import categories from "../data/categories.json";
import products from "../data/products.json";
import labs from "../data/labs.json";
import { validateCatalog } from "./catalog-model";
import type { CatalogData } from "../data/types";

const base = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/$/, "");
async function get(path: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(`${base}${path}`, {
    signal,
    headers: { Accept: "application/json" },
  });
  if (!response.ok)
    throw new Error("Could not load the catalogue. Please try again.");
  const body = await response.json();
  return body.data;
}
/** JSON fixtures and API responses share exactly the same schema. No mock fallback on API failure. */
export async function loadCatalog(signal?: AbortSignal): Promise<CatalogData> {
  if (!base)
    return validateCatalog({ categories, products, labs, tests: [], offerings: [] });
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener("abort", abort);
  if (signal?.aborted) abort();
  const timeout = setTimeout(abort, 15000);
  try {
    const [categories, products] = await Promise.all(
      ["/categories", "/products"].map(
        (path) => get(path, controller.signal),
      ),
    );
    return validateCatalog({ categories, products, labs, tests: [], offerings: [] });
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener("abort", abort);
    controller.abort();
  }
}
