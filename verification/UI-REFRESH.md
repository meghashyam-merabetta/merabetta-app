# App UI refresh

The app uses a shared white, lavender and orange design across navigation, forms, product cards, lab browsing, booking and account screens. Primary actions have 52px minimum height; icon actions have 44px targets. Text remains scalable. Category cards switch to fewer columns at narrow widths or larger system text sizes. Lab category controls stay fixed while cards scroll.

## Banner assets

Generated with the built-in image_gen tool (no external image API credentials). The selected original raster outputs are bundled locally:

- `assets/images/campaign/family-care.png`: photorealistic Indian elderly parents with adult daughter, lavender/purple typography and orange accent. Copy: “Care for them. Peace of mind for you.” / “Health tests for your family”.
- `assets/images/campaign/home-testing.png`: elderly Indian woman and healthcare professional at home, matching palette. Copy: “Health checks. Closer to home.” / “Explore tests and packages”.
- `assets/images/campaign/essentials.png`: unbranded everyday care products on a peach/lavender studio background. Copy: “Everyday care. Thoughtfully chosen.” / “Essentials for your family”.

Generation brief: landscape 2:1 photographic campaign banners, readable left-side copy, subject on right, warm and reassuring, no fake UI, badges or medical promises. No automatic carousel movement; accessible image descriptions and explicit CTA buttons accompany the raster artwork.

## Verification

- TypeScript check passed.
- Existing regression suite: 30 passed.
- Expo web export passed.
- `scripts/ui-design-smoke.cjs` checks mock-data flows: home, labs, categories, listing, detail, add to cart, booking and member selection, profile. Responsive screenshots cover 320/360/390/768px; no browser runtime errors.
- Screenshots: `verification/ui-review/`.
- Real Android device performance, TalkBack, large system text and live booking/payment integration still require device testing. No APK was built in this change.

Run the browser review after exporting with `npm.cmd exec -- expo export --platform web --output-dir dist-ui-review`, then `node scripts/ui-design-smoke.cjs`. It requires the locally installed Playwright core and Chrome. Requests use fixtures; it does not submit real bookings.
