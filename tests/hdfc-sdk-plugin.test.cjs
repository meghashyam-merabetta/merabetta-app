const test = require('node:test');
const assert = require('node:assert/strict');
const { updateGradle, updatePodfile, updateActivity } = require('../plugins/with-hdfc-sdk');
test('native build hooks are idempotent and allow changing merchant assets', () => {
  const gradle = updateGradle('buildscript {\n repositories {}\n}', 'hdfcmaster');
  assert.equal(updateGradle(gradle, 'hdfcmaster'), gradle);
  assert.match(updateGradle(gradle, 'merchant'), /'merchant'/);
  const pod = updatePodfile('post_install do |installer|\n react_native_post_install(installer)\nend');
  assert.equal(updatePodfile(pod), pod);
  assert.match(pod, /raise 'HyperSDK asset download failed'/);
  assert.throws(() => updatePodfile(''), /post_install/);
  const activity = updateActivity('class MainActivity : ReactActivity() {\n}');
  assert.equal(updateActivity(activity), activity);
  assert.match(activity, /super.onRequestPermissionsResult/);
});
