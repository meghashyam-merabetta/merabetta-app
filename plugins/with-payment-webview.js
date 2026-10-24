const { withProjectBuildGradle, withMainActivity, withInfoPlist } = require('expo/config-plugins');

function updateGradle(contents) {
  if (contents.includes('https://maven.juspay.in/jp-build-packages/hyper-sdk/')) return contents;
  return contents.replace(/allprojects\s*\{\s*repositories\s*\{/, match => `${match}\n    maven { url 'https://maven.juspay.in/jp-build-packages/hyper-sdk/' }`);
}
function updateActivity(contents) {
  if (contents.includes('HyperWebViewManager.onActivityResult')) return contents;
  if (contents.includes('override fun onActivityResult')) throw new Error('Merge HyperWebViewManager callback into existing onActivityResult.');
  return contents.replace('class MainActivity : ReactActivity() {', `class MainActivity : ReactActivity() {
  override fun onActivityResult(requestCode: Int, resultCode: Int, data: android.content.Intent?) {
    super.onActivityResult(requestCode, resultCode, data)
    \\IN_PACKAGE\\.juspay.hypersdk.webview.react.HyperWebViewManager.onActivityResult(requestCode, resultCode, data)
  }
`.replace('\\IN_PACKAGE\\', '`in`'));
}
module.exports = function withPaymentWebview(config) {
  config = withProjectBuildGradle(config, value => { value.modResults.contents = updateGradle(value.modResults.contents); return value; });
  config = withMainActivity(config, value => { value.modResults.contents = updateActivity(value.modResults.contents); return value; });
  return withInfoPlist(config, value => {
    value.modResults.LSApplicationQueriesSchemes = [...new Set([...(value.modResults.LSApplicationQueriesSchemes || []), 'upi', 'credpay', 'phonepe', 'paytmmp', 'tez', 'paytm', 'bhim', 'myairtel'])];
    return value;
  });
};
module.exports.updateGradle = updateGradle;
module.exports.updateActivity = updateActivity;
