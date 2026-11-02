import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);

function loadEnvModule(platform = 'android', hostUri = null) {
  const source = readFileSync(new URL('../src/config/env.ts', import.meta.url), 'utf8');
  const code = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  const mockReactNative = {
    Platform: { OS: platform },
  };
  const mockConstants = {
    expoConfig: hostUri ? { hostUri } : null,
  };
  vm.runInNewContext(code, {
    module,
    exports: module.exports,
    require: name => {
      if (name === 'react-native') return mockReactNative;
      if (name === 'expo-constants') return { default: mockConstants, ...mockConstants };
      return require(name);
    },
    process: { env: {} },
    URL,
  });
  return module.exports;
}

test('in dev mode, Android defaults to emulator loopback 10.0.2.2 when hostUri is absent', () => {
  const { resolveApiUrl, validateApiUrl } = loadEnvModule('android');
  const url = resolveApiUrl(true, {});
  assert.equal(url, 'http://10.0.2.2:4000/api');
  assert.equal(validateApiUrl(url, true), 'http://10.0.2.2:4000/api');
});

test('in dev mode, auto-detects Metro host computer LAN IP from hostUri for physical devices', () => {
  const { resolveApiUrl, validateApiUrl } = loadEnvModule('android', '10.222.241.248:8081');
  const url = resolveApiUrl(true, {});
  assert.equal(url, 'http://10.222.241.248:4000/api');
  assert.equal(validateApiUrl(url, true), 'http://10.222.241.248:4000/api');
});

test('in dev mode, iOS and Web default to localhost:4000', () => {
  const { resolveApiUrl, validateApiUrl } = loadEnvModule('ios');
  const urlIos = resolveApiUrl(true, {});
  assert.equal(urlIos, 'http://localhost:4000/api');
  assert.equal(validateApiUrl(urlIos, true), 'http://localhost:4000/api');

  const { resolveApiUrl: resolveWeb } = loadEnvModule('web');
  assert.equal(resolveWeb(true, {}), 'http://localhost:4000/api');
});

test('in dev mode, EXPO_PUBLIC_DEV_API_URL overrides local default (e.g. for physical devices)', () => {
  const { resolveApiUrl, validateApiUrl } = loadEnvModule('android');
  const url = resolveApiUrl(true, { EXPO_PUBLIC_DEV_API_URL: 'http://192.168.1.150:4000/api' });
  assert.equal(url, 'http://192.168.1.150:4000/api');
  assert.equal(validateApiUrl(url, true), 'http://192.168.1.150:4000/api');
});

test('in dev mode, EXPO_PUBLIC_LOCAL_API_URL is supported', () => {
  const { resolveApiUrl } = loadEnvModule('android');
  const url = resolveApiUrl(true, { EXPO_PUBLIC_LOCAL_API_URL: 'http://192.168.1.77:4000/api/' });
  assert.equal(url, 'http://192.168.1.77:4000/api/');
});

test('in production mode, defaults to hosted backend URL with HTTPS', () => {
  const { resolveApiUrl, validateApiUrl, DEFAULT_HOSTED_URL } = loadEnvModule('android');
  const url = resolveApiUrl(false, {});
  assert.equal(url, DEFAULT_HOSTED_URL);
  assert.equal(url.startsWith('https://'), true);
  assert.equal(validateApiUrl(url, false), DEFAULT_HOSTED_URL);
});

test('in production mode, EXPO_PUBLIC_PROD_API_URL configures hosted backend', () => {
  const { resolveApiUrl, validateApiUrl } = loadEnvModule('android');
  const url = resolveApiUrl(false, { EXPO_PUBLIC_PROD_API_URL: 'https://concomp-safety.onrender.com/api/' });
  assert.equal(url, 'https://concomp-safety.onrender.com/api/');
  assert.equal(validateApiUrl(url, false), 'https://concomp-safety.onrender.com/api');
});

test('in production mode, local loopback IPs in EXPO_PUBLIC_API_URL are ignored in favor of hosted backend', () => {
  const { resolveApiUrl, DEFAULT_HOSTED_URL } = loadEnvModule('android');
  const url = resolveApiUrl(false, { EXPO_PUBLIC_API_URL: 'http://10.0.2.2:4000/api' });
  assert.equal(url, DEFAULT_HOSTED_URL);
});

test('in production mode, remote HTTPS in EXPO_PUBLIC_API_URL is honored', () => {
  const { resolveApiUrl, validateApiUrl } = loadEnvModule('android');
  const url = resolveApiUrl(false, { EXPO_PUBLIC_API_URL: 'https://api.custom-concomp.com/api' });
  assert.equal(url, 'https://api.custom-concomp.com/api');
  assert.equal(validateApiUrl(url, false), 'https://api.custom-concomp.com/api');
});

test('validation rejects insecure HTTP in production mode', () => {
  const { validateApiUrl } = loadEnvModule('android');
  assert.throws(
    () => validateApiUrl('http://insecure.concomp.app/api', false),
    /Production API base URL must use HTTPS/,
  );
});

test('validation rejects URLs with credentials or query parameters', () => {
  const { validateApiUrl } = loadEnvModule('android');
  assert.throws(
    () => validateApiUrl('https://user:pass@api.concomp.app/api', false),
    /without credentials/,
  );
  assert.throws(
    () => validateApiUrl('https://api.concomp.app/api?token=123', false),
    /without credentials/,
  );
});
