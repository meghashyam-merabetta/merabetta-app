// hyper-sdk-react-webview 1.0.0 still references jcenter(), removed in Gradle 9.
// Its dependencies are served by Maven Central, Google and Juspay's repository.
const fs = require('node:fs');
const path = require('node:path');
const file = path.join(__dirname, '../node_modules/hyper-sdk-react-webview/android/build.gradle');
const contents = fs.readFileSync(file, 'utf8');
const updated = contents.replace(/^\s*jcenter\(\)\s*$/gm, '');
if (contents !== updated) fs.writeFileSync(file, updated);
