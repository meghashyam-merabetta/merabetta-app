# Embedded payment screen

Online checkout opens PaymentScreen, a full-screen native WebView. It does not
send the hosted checkout to Chrome. Cash on Delivery never opens this screen.
The server remains the source of truth for payment status; closing the screen
causes the app to fetch the saved checkout again. The configured return URL also
closes the WebView automatically, then the app verifies payment with the API.
Failed, closed or unconfirmed payments return to Home without removing cart items.
Only verified paid orders and COD orders appear in My Orders. Pending attempts
remain in `product_checkouts` for idempotency, stock reservations and
late webhook reconciliation. `orders` and `order_details` are inserted atomically
only after server-verified payment, or when placing COD. A later verified payment
appears on refresh and settles the locally tracked cart once.

Native builds use Juspay's `hyper-sdk-react-webview` for UPI app discovery and
activity-result callbacks. The Expo config plugin `with-payment-webview` adds
the Android Maven repository and activity callback, plus iOS query schemes.
The checked-in Android project includes these changes too.

Expo Go does not include HyperWebViewModule. It can display the ordinary hosted
page, but cannot validate the SDK UPI flow. Install a newly built app to test it.
Reloading an older APK cannot add a native module.

Android build: `cd android` then `gradlew.bat :app:assembleDebug`.
Debug builds require the Metro server. Install the APK from
`android/app/build/outputs/apk/debug/app-debug.apk` on a test device.

On a physical device, verify online checkout, payment-sheet close/cancel,
bank redirect, UPI app switch/return, server-verified success and failure, and
retrying payment from the unchanged cart. SDK integration does not change the
merchant's sandbox/DUMMY UPI configuration.

For live testing, configure the merchant's production HDFC_API_KEY,
HDFC_MERCHANT_ID and HDFC_CLIENT_ID in Api/.env, then set
HDFC_ENVIRONMENT=production and restart the API. The HTTPS HDFC_RETURN_URL
must point to the deployed /api/payments/hdfc/return route. UPI Intent must be
enabled by the gateway for that merchant. Do not substitute test credentials
or mark a payment successful from a browser redirect alone.

Reference: https://github.com/juspay/hyper-sdk-react-webview
