# Product detail images

Product details support up to six distinct images, including the primary image.
The existing `image` remains the cover for listing cards and is shown first in the gallery.
Add optional `images` to the product record in `src/data/products.json`, or to the
`/products` response when `EXPO_PUBLIC_API_BASE_URL` is configured.

```json
{
  "image": "https://your-cdn.example/products/p1/front.jpg",
  "images": [
    "https://your-cdn.example/products/p1/front.jpg",
    "https://your-cdn.example/products/p1/back.jpg",
    "https://your-cdn.example/products/p1/side.jpg",
    "https://your-cdn.example/products/p1/packaging.jpg",
    "https://your-cdn.example/products/p1/details.jpg",
    "https://your-cdn.example/products/p1/usage.jpg"
  ]
}
```

These are example URLs; replace them with actual photos for that product. Existing
products without `images` continue to show their single cover photo. Duplicate
URLs are shown once. The gallery provides swipe navigation, thumbnails, arrow
buttons and a photo counter. Failed downloads show an unavailable placeholder.

Full image URLs and existing asset names are supported. New bundled assets must
also be registered in `src/services/assets.ts`; CDN-relative names use
`EXPO_PUBLIC_CDN_URL` when configured. No upload endpoint is added by this UI change.
