# Verification

Current target: Expo SDK 57 (`expo` 57.0.24, React Native 0.86.3, React 19.2.3). TypeScript, unit tests, platform exports and browser flows were rechecked after the upgrade. `expo-font` is now an explicit native dependency.

Expo Doctor: 20/21 checks passed. Its remaining Git-ignore check cannot verify this workspace because Git is unavailable here; `.gitignore` already includes `.expo/`. Native dependency and SDK checks pass.

- TypeScript: passed (`npm run typecheck`).
- Catalogue, recipients, commerce and OTP unit tests: 17 passed (`npm test`).
- SDK dependency compatibility: passed (`npx expo install --check`).
- Android, iOS and web JavaScript/assets export: passed (`npx expo export --platform all`). These are bundles, not signed APK/IPA builds.
- Headless Chrome: registration, incorrect OTP rejection, product/category browsing, wishlist toggle, lab subpages, coupon totals, checkout with collection slot, persistence across reload, cancellation and FAQ expansion passed. No browser runtime errors.
- Layout screenshots cover 390px, 320px and 1024px widths. Native devices/simulators were not available for testing.

## Lab selection and API refactor

Recipient checkout was also tested in development mode: invalid contact rejection, ordering lab tests/products for a mother, saving details across reload, adding/selecting a father, editing/removing a saved person without changing the old order, and switching to Myself. The extended production smoke test additionally covers not saving a recipient and preserving form input when reselecting the current ordering mode.

The development-mode browser flow also checks Orange versus Redcliffe prices and keeps their identical tests separate in the cart. It listens for React Native text-node console errors as well as uncaught exceptions. The earlier empty-string text-node issue is fixed.

`catalog-api-smoke.cjs` verifies all five API endpoints against a local mock HTTP server, failure/retry handling, changed category/product/lab/test data, lab-specific prices, included groups and empty catalogue responses. Results are saved in `api-smoke-result.json`. No live backend was provided or called.

To repeat the API integration check, export web with `EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:4173/api` and `--dev --output-dir .tools/api-preview`, then run `node scripts/catalog-api-smoke.cjs`. Set the environment variable for that test process only; do not put this localhost test URL into the mobile app's `.env`.

To repeat the browser smoke test after exporting:

```sh
npm install --prefix .tools/browser playwright-core
node scripts/browser-smoke.cjs
```

Google Chrome must be installed. The test serves `dist` temporarily on localhost:4173, uses an isolated browser profile and closes the server/browser afterwards.

## Website theme alignment

Applied the supplied website palette (lavender #e7d8f2, orange #f5803d, white and dark slate), bundled the original Merabetta logo, and matched category accents and hero imagery. The logo is shared by login and home. TypeScript and web export pass; the existing browser smoke flow passes with no runtime errors and screenshots at 320px, 390px and tablet widths. Native device appearance has not been verified.
