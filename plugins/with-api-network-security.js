const { withAndroidManifest, withDangerousMod } = require('expo/config-plugins');
const fs = require('node:fs/promises');
const path = require('node:path');

// Temporary compatibility for the existing HTTP API; all other hosts require TLS.
const networkConfig = `<?xml version="1.0" encoding="utf-8"?>
<network-security-config>
  <base-config cleartextTrafficPermitted="false" />
  <domain-config cleartextTrafficPermitted="true">
    <domain includeSubdomains="false">16.4.61.3</domain>
  </domain-config>
</network-security-config>
`;

module.exports = function withApiNetworkSecurity(config) {
  config = withAndroidManifest(config, (config) => {
    config.modResults.manifest.application[0].$['android:networkSecurityConfig'] =
      '@xml/api_network_security_config';
    return config;
  });
  return withDangerousMod(config, ['android', async (config) => {
    const directory = path.join(config.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(path.join(directory, 'api_network_security_config.xml'), networkConfig);
    return config;
  }]);
};
