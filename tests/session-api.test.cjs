const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function client(fetch) {
  let stored = 'device-token';
  const exports = {};
  const source = ts.transpileModule(fs.readFileSync(require.resolve('../src/services/customer-api.ts'), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  vm.runInNewContext(source, {
    exports, fetch, AbortController, setTimeout, clearTimeout, __DEV__: false,
    process: { env: { EXPO_PUBLIC_CUSTOMER_API_URL: 'https://test.invalid' } },
    require(name) {
      if (name === 'react-native') return { Platform: { OS: 'android', Version: 35 } };
      if (name === 'expo-constants') return { default: {} };
      if (name === 'expo-secure-store') return {
        getItemAsync: async () => stored,
        setItemAsync: async (_, value) => { stored = value; },
        deleteItemAsync: async () => { stored = null; },
      };
      throw new Error(name);
    },
  });
  return { ...exports, stored: () => stored };
}
const response = (status, data = {}) => ({ status, ok: status < 400, json: async () => data });

test('logout revokes all sessions and clears the local credential', async () => {
  const calls = [];
  const api = client(async (url, options) => { calls.push({ url, options }); return response(204); });
  await api.customerApi.logout();
  assert.equal(calls[0].url, 'https://test.invalid/api/app/auth/logout-all');
  assert.equal(calls[0].options.headers.Authorization, 'Bearer device-token');
  assert.equal(api.stored(), null);
});

test('a revoked session clears credentials and notifies the UI', async () => {
  const api = client(async () => response(401, { error: 'Session revoked' }));
  let expired = 0;
  api.onSessionExpired(() => expired++);
  await assert.rejects(api.customerApi.me(), error => error.status === 401);
  assert.equal(api.stored(), null);
  assert.equal(expired, 1);
});

test('network failures and invalid OTPs do not expire an existing session', async () => {
  for (const fetch of [async () => { throw new Error('Offline'); }, async () => response(401)]) {
    const api = client(fetch);
    let expired = 0;
    api.onSessionExpired(() => expired++);
    await assert.rejects(api.customerApi.verifyOtp('challenge', 'incorrect'));
    assert.equal(expired, 0);
    assert.equal(api.stored(), 'device-token');
  }
});

test('a delayed 401 from an older session cannot clear a newer login', async () => {
  let finishOldRequest;
  const api = client(async url => url.endsWith('/auth/me')
    ? new Promise(resolve => { finishOldRequest = resolve; })
    : response(200, { token: 'new-token' }));
  let expired = 0;
  api.onSessionExpired(() => expired++);
  const oldRequest = api.customerApi.me();
  await new Promise(resolve => setImmediate(resolve));
  await api.customerApi.verifyOtp('challenge', '123456');
  finishOldRequest(response(401));
  await assert.rejects(oldRequest);
  assert.equal(expired, 0);
  assert.equal(api.stored(), 'new-token');
});

test('failed global logout does not pretend to have revoked other devices', async () => {
  const api = client(async () => response(500, { error: 'Unavailable' }));
  await assert.rejects(api.customerApi.logout());
  assert.equal(api.stored(), 'device-token');
});
