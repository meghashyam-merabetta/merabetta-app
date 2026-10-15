# Merabetta image assets

Application images are self-contained here. Product illustrations are AI-generated demo assets, not verified product photography.

The app loads smaller PNG copies from `optimized/` for local images, banners and the logo. Original artwork stays in this directory. Regenerate the copies with `node scripts/optimize-images.cjs` after replacing artwork (uses `jimp-compact` provided by the installed Expo toolchain). Transparency is preserved. Product artwork is capped at 600 pixels, the hero at 800 pixels and the logo at 360 pixels on the longest edge.

The original brand logo (`merabetta.svg`, with `merabetta-logo.png` rasterized for native compatibility) and `website-hero.png` come from https://merabetta.com/images/merabetta.svg and https://merabetta.com/images/Maskgroup.png. They match the website reference supplied by the user and are bundled locally.

| File         | Use                     |
| ------------ | ----------------------- |
| hero.png     | Mint wellness promotion |
| medicine.png | Medicine carton         |
| vitamins.png | Supplement bottle       |
| device.png   | Blood pressure monitor  |
| skincare.png | Personal care  |
| lab.png      | Lab tests               |
| diapers.png | Adult pull-up diapers |
| mobility.png | Adjustable walking stick |
| furniture.png | Senior care recliner |

Upload the PNG copies from `optimized/` to your CDN keeping their filenames. Set `EXPO_PUBLIC_CDN_URL=https://your-cdn.example/merabetta` in `.env`, then restart Expo / rebuild. `src/services/assets.ts` switches catalog image references; banners and the logo remain bundled. Keep this directory for offline development. Category and navigation icons use bundled Ionicons.
