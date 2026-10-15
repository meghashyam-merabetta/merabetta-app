# Catalogue data and API contract

UI screens read `useCatalog()`. They never import listing fixtures directly. `src/services/catalog-service.ts` is the only data source adapter; `catalog-model.ts` validates and joins records. `CatalogProvider` owns loading, error and retry states.

| JSON file | API GET endpoint | Purpose |
| --- | --- | --- |
| categories.json | /categories | IDs, labels, category icons and colours |
| products.json | /products | Product details, categoryId and prices |
| labs.json | /labs | Six lab profiles, availability and collection support |
| tests.json | /tests | Shared test definitions, parameter counts and included groups |
| lab-offerings.json | /lab-offerings | Lab-specific price, MRP, report time, preparation and availability |

Every endpoint returns `{ "data": [...] }`, where the array matches its JSON fixture. Empty arrays are allowed. Endpoints currently return the complete collection; if your API is paginated, aggregate pages in the adapter before returning. Keep API credentials on the server; `EXPO_PUBLIC_*` values are public.

## Switch to an API

Set `EXPO_PUBLIC_API_BASE_URL=https://your-api.example/v1` in `.env` and restart Expo with a cleared cache. With no API base URL, the same adapter returns bundled JSON fixtures. The API mode fetches all five endpoints, validates IDs, joins relationships and rejects failed/invalid responses with retry UI. It never silently substitutes dummy prices on an API failure. Requests time out after 15 seconds. Use a reachable HTTPS server for physical-device testing; localhost on the phone is the phone itself.

If your URLs or envelopes differ, edit only `catalog-service.ts`. The view model is built in `catalog-model.ts`. `image` accepts either a filename from `assets/images` (optionally routed through the CDN base URL) or an absolute HTTP(S) URL.

## Identity and prices

- `products.categoryId` references `categories.id`. Product filters use IDs rather than visible names.
- `offerings.labId` references `labs.id`; `offerings.testId` references `tests.id`.
- An offering has its own globally unique ID, distinct from every product ID. The same test in Redcliffe and Orange must have different offering IDs.
- Cart and wishlist store the **offering ID**, preserving the chosen lab when you switch labs. Checkout snapshots the item, lab and current displayed price into the local order so catalogue changes do not rewrite completed orders.
- Inactive labs and unavailable offerings are not listed. Items no longer available in a saved cart must be removed before checkout.
- Amounts are numeric INR values in this demo. Production checkout must revalidate pricing, stock, collection slots and provider availability on the server.

Redcliffe and Orange names are supplied by the user; the other four profiles are placeholders. All prices, availability, ratings and lab information are fictional demonstration data and should be replaced with authorised provider data.
