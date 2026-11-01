const { withProjectBuildGradle, withPodfile, withDangerousMod, withMainActivity } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

function updateGradle(contents, clientId) {
  const line = `    clientId = System.getenv('HDFC_SDK_CLIENT_ID') ?: '${clientId}'`;
  if (contents.includes('// HDFC Hypercheckout assets')) {
    return contents.replace(/    clientId = System.getenv\('HDFC_SDK_CLIENT_ID'\)[^\r\n]*/, line);
  }
  return contents.replace(/buildscript\s*\{/, match => `${match}\n  // HDFC Hypercheckout assets\n  ext {\n${line}\n  }`);
}
function updatePodfile(contents) {
  if (contents.includes('# HDFC Hypercheckout assets')) return contents;
  if (!/post_install do \|installer\|/.test(contents)) throw new Error('HDFC SDK requires a Podfile post_install hook.');
  return contents.replace(/post_install do \|installer\|/, match => `${match}
    # HDFC Hypercheckout assets
    fuse_path = File.join(__dir__, 'Pods', 'HyperSDK', 'Fuse.rb')
    raise 'HyperSDK Fuse.rb missing' unless File.exist?(fuse_path)
    raise 'HyperSDK asset download failed' unless system('ruby', fuse_path, 'false')
`);
}
function updateActivity(contents) {
  if (contents.includes('HyperSdkReactModule.onRequestPermissionsResult')) return contents;
  if (contents.includes('override fun onRequestPermissionsResult')) throw new Error('Merge HDFC permission forwarding into the existing MainActivity callback.');
  const declaration = 'class MainActivity : ReactActivity() {';
  if (!contents.includes(declaration)) throw new Error('HDFC SDK requires Kotlin MainActivity integration.');
  return contents.replace(declaration, declaration + `
  override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
    if (\`in\`.juspay.hypersdkreact.HyperSdkReactModule.getPermissionRequestCodes().contains(requestCode)) {
      \`in\`.juspay.hypersdkreact.HyperSdkReactModule.onRequestPermissionsResult(requestCode, permissions, grantResults)
    } else {
      super.onRequestPermissionsResult(requestCode, permissions, grantResults)
    }
  }
`);
}
module.exports = function withHdfcSdk(config, options = {}) {
  const clientId = process.env.HDFC_SDK_CLIENT_ID || options.clientId || 'hdfcmaster';
  if (!/^[a-zA-Z0-9_-]+$/.test(clientId)) throw new Error('Invalid HDFC SDK client ID');
  if (process.env.EAS_BUILD_PROFILE === 'production' && clientId === 'hdfcmaster')
    throw new Error('Set HDFC_SDK_CLIENT_ID to the live merchant client ID for production builds.');
  config.extra = { ...config.extra, hdfcClientId: clientId };
  config = withProjectBuildGradle(config, mod => {
    mod.modResults.contents = updateGradle(mod.modResults.contents, clientId);
    return mod;
  });
  config = withPodfile(config, mod => {
    mod.modResults.contents = updatePodfile(mod.modResults.contents);
    return mod;
  });
  config = withMainActivity(config, mod => {
    mod.modResults.contents = updateActivity(mod.modResults.contents);
    return mod;
  });
  return withDangerousMod(config, ['ios', async mod => {
    await fs.writeFile(path.join(mod.modRequest.platformProjectRoot, 'MerchantConfig.json'), JSON.stringify({ clientConfigs: { [clientId]: {} } }, null, 2));
    return mod;
  }]);
};
module.exports.updateGradle = updateGradle;
module.exports.updatePodfile = updatePodfile;
module.exports.updateActivity = updateActivity;
