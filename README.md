# Merabetta

An Expo / React Native TypeScript healthcare shopping prototype inspired by the supplied pastel reference. Orange actions, mint promotions, lavender surfaces and compact cards. Works with local demo data; no backend credentials required.

## Run

Install Node.js 22 LTS, then run in this directory:

```sh
npm install
npx expo install --fix
npm start
```

Use Expo Go SDK 57, or a development build. For a browser preview, run `npm run web`. On this machine a portable Node runtime is also available in `.tools/node-v22.16.0-win-x64`; `start.ps1` uses it when Node is not on PATH.

```powershell
.\start.ps1
.\start.ps1 -Web
```

For your phone, keep the computer and phone on the same Wi-Fi, run `powershell -ExecutionPolicy Bypass -File .\start.ps1 -Clear`, then scan the terminal QR code in Expo Go (Android) or the Camera app (iPhone). Stop any old SDK 55 server with Ctrl+C first.

Register with any name and valid email. **Demo OTP: 123456.** Codes expire after five minutes; resend cooldown is 30 seconds with five attempts per issuance. No email is sent. This is a demo flow, not secure authentication.

## Included flows

- Home, Categories, Cart, Labs and Profile bottom tabs.
- Choose among six labs, then browse lab-specific tests, preparation details and prices. The same test at different labs stays separate in cart and orders.
- Search and category filters; product and lab detail screens.
- Cart quantities, removal, savings and coupon MERA20 (20%, capped at ₹200).
- Senior-care categories include adult diapers, mobility accessories, furniture, medicines, health devices and wellness essentials.
- Checkout separates the logged-in buyer from the recipient: Myself or a family member, relationship, contact mobile, structured address and optional delivery notes. Save/select/edit/remove people in Profile → Family & Addresses. Each order has one recipient, including its lab tests.
- Wishlist, address, simulated checkout, collection slot selection, order history and cancellation.
- Offers, trust information, preparation instructions, included test groups, report preview and sharing, expert guidance, frequently booked tests, FAQs and demo support chat.
- Notifications, sample policies, sign-out and account/data deletion.
- Locally persisted profile, cart, wishlist, orders and address; storage failure feedback.
- Safe areas, keyboard handling, Android back handling, scrollable content and tablet width cap.

## Images and CDN

All application images are in `assets/images`. See its manifest README. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_CDN_URL` to change all image sources together. Keep filenames unchanged. Images are AI-generated demo illustrations, not actual branded product photography.

## Catalogue API

Listing data lives in `src/data/categories.json`, `products.json`, `labs.json`, `tests.json` and `lab-offerings.json`. Edit these files to change the demo catalogue. Set `EXPO_PUBLIC_API_BASE_URL` to load the same data from your backend. The endpoint contracts, relationships and binding instructions are in [src/data/README.md](src/data/README.md). No live backend URL is configured yet.

Recipient checkout and saved-family behaviour are documented in [docs/ordering-for.md](docs/ordering-for.md), including the future order API payload. Family profiles and orders are local demo data; payment gateway integration remains deferred.

## Validation

```sh
npm run typecheck
npm test
npx expo install --check
npx expo export --platform all
```

Expo SDK 57 supports Android 7+ and iOS 16.4+. Upgrading from SDK 55 raises the iOS minimum from 15.1 to 16.4. Reference: https://docs.expo.dev/versions/v57.0.0/

For native builds use `npx eas-cli build --profile preview --platform android` (APK) or production profiles in `eas.json`. iOS compilation needs macOS/Xcode or EAS Build and Apple signing. Install `expo-dev-client` with `npx expo install expo-dev-client` before using the development profile.

## Production integration

This is a functioning frontend prototype, not a production healthcare backend. Replace demo OTP with server-issued codes, server-side expiry/rate limits and secure session storage. Move orders, inventory, pricing, coupons and payments to server-authoritative APIs. Add real email delivery, payment webhooks, lab integrations, actual PDF report generation, reviewed legal content and verified clinical/product data. AsyncStorage currently holds demo data unencrypted; do not enter real sensitive health information. Real-device accessibility, performance and OS testing remain necessary before release.

The SDK 57 installation reports 10 moderate dependency advisories. Re-run `npm audit` before a production release; do not apply incompatible forced SDK downgrades.

## Structure

`App.tsx` composes screens and navigation. `src/components` contains shared UI, registration and lab selection. `src/data/*.json` contains the API-shaped sample catalogue. `src/services/catalog-service.ts` adapts the data source, `catalog-model.ts` validates and joins data, and `catalog-context.tsx` handles loading and retry. Other services handle images, state persistence and commerce. `src/theme.ts` centralizes visual tokens. Tests cover pricing, OTP and provider/catalogue relationships.

## Customer OTP API
Authentication, onboarding, family members and addresses now use the customer API. See [customer API setup](../API/CUSTOMER-API.md). Configure EXPO_PUBLIC_CUSTOMER_API_URL in .env and restart Expo. Development OTP appears on the login screen. Rebuild existing custom native builds after adding Expo SecureStore.

