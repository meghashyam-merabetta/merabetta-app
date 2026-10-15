# Merabetta mandatory updates

App name: Merabetta. The launcher icon uses assets/images/app-icon.png; native Android icon resources are updated too.

API/.env settings:
- ANDROID_MIN_BUILD=0 and IOS_MIN_BUILD=0 disable enforcement.
- ANDROID_STORE_URL targets com.merabetta.app on Play Store.
- Set IOS_STORE_URL to the actual https://apps.apple.com/... listing before enabling iOS.

Publish and verify the new store build first, then raise the minimum build and restart the API. Minimum 2 blocks installed build 1 and allows 2 or later. For local Android builds increment android/app/build.gradle versionCode and app.json android.versionCode. EAS production already has autoIncrement enabled: use the actual published build number. iOS uses the native buildNumber.

The public GET /api/app/version-policy endpoint is checked on startup and foreground return. The last valid policy is cached. An offline first launch without a cached policy permits access; a cached mandatory policy remains enforced. Expo Go and web skip this gate.

Previously distributed builds without UpdateGate cannot enforce this feature. No release APK/IPA or store upload was produced with this change.
