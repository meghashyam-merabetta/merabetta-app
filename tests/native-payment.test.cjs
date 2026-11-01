const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const ts = require('typescript');
function setup({ native = true, os = 'ios', clientId = 'hdfcmaster', payload = { payload: { orderId: 'order' } } } = {}) {
  let listener, backListener, removed = 0, launched = 0, backRemoved = 0, terminated = 0;
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(require.resolve('../src/services/native-payment.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, { exports, setTimeout, clearTimeout, require(name) {
    if (name === 'react-native') return {
      Platform: { OS: os }, NativeModules: { HyperSdkReact: native ? { openPaymentPage() {} } : undefined },
      BackHandler: { addEventListener(_, fn) { backListener = fn; return { remove() { backRemoved++; } }; } },
      NativeEventEmitter: class { addListener(_, fn) { listener = fn; return { remove() { removed++; } }; } },
    };
    if (name === 'expo-constants') return { __esModule: true, default: { expoConfig: { extra: { hdfcClientId: 'hdfcmaster' } } } };
    if (name === './customer-api') return { request: async () => ({ orderId: 'order', sdkPayload: payload, clientId }) };
    if (name === 'hyper-sdk-react') return { default: { openPaymentPage(value) { launched++; assert.deepEqual(JSON.parse(value), payload); }, isNull: () => false, onBackPressed: () => true, terminate() { terminated++; } } };
    throw Error(name);
  } });
  return { open: exports.openNativePayment, emit: event => listener(JSON.stringify(event)), back: () => backListener(), removed: () => removed, launched: () => launched, backRemoved: () => backRemoved, terminated: () => terminated };
}
test('all terminal SDK outcomes return to server verification and remove listeners', async () => {
  for (const status of ['charged', 'pending_vbv', 'authorizing', 'user_aborted', 'failure']) {
    const sdk = setup();
    const result = sdk.open('order');
    await new Promise(resolve => setImmediate(resolve));
    sdk.emit({ event: 'process_result', payload: { status } });
    assert.equal(await result, true); // Means checkout closed, NOT payment succeeded.
    assert.equal(sdk.removed(), 1);
    assert.equal(sdk.launched(), 1);
  }
});

test('Android back delegates to SDK; stale events ignored and terminal cleanup runs once', async () => {
  const sdk = setup({ os: 'android' });
  const result = sdk.open('order');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(sdk.back(), true);
  sdk.emit({ event: 'process_result', orderId: 'unrelated' });
  assert.equal(sdk.removed(), 0);
  sdk.emit({ event: 'process_result', orderId: 'order', payload: { status: 'backpressed' } });
  await result;
  sdk.emit({ event: 'process_result', orderId: 'order' });
  assert.equal(sdk.removed(), 1);
  assert.equal(sdk.backRemoved(), 1);
  assert.equal(sdk.terminated(), 1);
});
test('duplicate launch rejected while current checkout remains active', async () => {
  const sdk = setup(); const first = sdk.open('order');
  await assert.rejects(sdk.open('order'), /already open/);
  sdk.emit({ event: 'process_result' }); await first;
  assert.equal(sdk.launched(), 1);
});
test('missing bridge and old session fall back without launching SDK', async () => {
  for (const options of [{ native: false }, { payload: null }]) {
    const sdk = setup(options); assert.equal(await sdk.open('order'), false); assert.equal(sdk.launched(), 0);
  }
});
test('client mismatch and initiation error cannot report payment completion', async () => {
  await assert.rejects(setup({ clientId: 'other' }).open('order'), /configuration changed/);
  const sdk = setup(); const result = sdk.open('order');
  await new Promise(resolve => setImmediate(resolve));
  sdk.emit({ event: 'initiate_result', error: true });
  await assert.rejects(result, /initialise/);
  assert.equal(sdk.removed(), 1);
});
