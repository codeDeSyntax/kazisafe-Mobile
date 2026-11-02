import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(filename, mocks = {}) {
  const source = readFileSync(new URL(filename, import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const module = { exports: {} };
  vm.runInNewContext(code, { module, exports: module.exports, require: name => mocks[name] ?? require(name), setTimeout, clearTimeout, AbortController, fetch }, { filename });
  return module.exports;
}
class ApiError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}
const contracts = load('../../../shared/api/contracts.ts');
const deferred = () => {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
};
const pair = (id, expired = false) => ({
  access_token: `${id}-access`, refresh_token: `${id}-refresh`,
  access_token_expires_at: new Date(Date.now() + (expired ? -60_000 : 3_600_000)).toISOString(),
  refresh_token_expires_at: new Date(Date.now() + 86_400_000).toISOString(),
});
function setup(options = {}) {
  let stored = options.stored ?? null;
  const writes = [];
  const storage = {
    read: options.read ?? (async () => stored),
    write: async value => { writes.push(value); stored = value; },
    clear: async () => { stored = null; },
    ...options.storage,
  };
  const request = options.request ?? (async () => ({ status: true }));
  const session = load('./session.ts', {
    '@/shared/storage/token-storage': { tokenStorage: storage },
    '@/shared/api/contracts': contracts,
    '@/shared/api/http': { ApiError, request },
  });
  const auth = load('./auth-api.ts', {
    '@/shared/api/contracts': contracts,
    '@/shared/api/http': { ApiError, request },
    './session': session,
  });
  return { session, auth, writes, stored: () => stored };
}

test('restores a valid saved session', async () => {
  const { session } = setup({ stored: JSON.stringify(pair('artisan')) });
  assert.equal(await session.restoreSession(), true);
  assert.equal(await session.accessToken(), 'artisan-access');
});

test('a location task reuses the live session without invalidating an in-flight request', async () => {
  const response = deferred();
  const { session } = setup({ request: () => response.promise });
  await session.saveSession(pair('artisan'));
  const pending = session.authenticatedRequest('/v1/me');
  await Promise.resolve();
  const generation = session.sessionGeneration();
  assert.equal(await session.ensureSession(), true);
  assert.equal(session.sessionGeneration(), generation);
  response.resolve({ status: true, data: { name: 'Artisan' } });
  assert.equal((await pending).data.name, 'Artisan');
});

test('a delayed restore cannot resurrect a logged-out account', async () => {
  const read = deferred();
  const { session } = setup({ read: () => read.promise });
  const restoring = session.restoreSession();
  await session.clearSession();
  read.resolve(JSON.stringify(pair('old')));
  assert.equal(await restoring, false);
  await assert.rejects(session.accessToken(), { code: 'NO_SESSION' });
});

test('storage writes and logout deletion finish in order', async () => {
  const firstWrite = deferred();
  const operations = [];
  const { session } = setup({ storage: {
    write: async () => { await firstWrite.promise; operations.push('write'); },
    clear: async () => { operations.push('delete'); },
  } });
  const saving = assert.rejects(session.saveSession(pair('artisan')), { code: 'SESSION_CHANGED' });
  const clearing = session.clearSession();
  firstWrite.resolve();
  await Promise.all([saving, clearing]);
  assert.deepEqual(operations, ['write', 'delete']);
});

test('concurrent requests rotate an expired access token only once', async () => {
  const refresh = deferred();
  let count = 0;
  const { session } = setup({ request: async () => { count++; return refresh.promise; } });
  await session.saveSession(pair('artisan', true));
  const requests = Array.from({ length: 12 }, () => session.accessToken());
  assert.equal(count, 1);
  refresh.resolve({ status: true, data: pair('rotated') });
  assert.deepEqual(await Promise.all(requests), Array(12).fill('rotated-access'));
});

test('an old request 401 cannot clear a newer account', async () => {
  const response = deferred();
  const { session } = setup({ request: () => response.promise });
  await session.saveSession(pair('old'));
  const pending = session.authenticatedRequest('/v1/me');
  await Promise.resolve();
  await session.saveSession(pair('new'));
  response.reject(new ApiError(401, 'UNAUTHENTICATED', 'Expired'));
  await assert.rejects(pending, { code: 'UNAUTHENTICATED' });
  assert.equal(await session.accessToken(), 'new-access');
});

test('a refresh completed after logout cannot save its tokens', async () => {
  const response = deferred();
  const { session, stored } = setup({ request: () => response.promise });
  await session.saveSession(pair('old', true));
  const pending = assert.rejects(session.accessToken(), { code: 'SESSION_CHANGED' });
  await session.clearSession();
  response.resolve({ status: true, data: pair('old-rotated') });
  await pending;
  assert.equal(stored(), null);
});

test('an older refresh completion cannot clear a newer refresh lock', async () => {
  const old = deferred(), fresh = deferred();
  let count = 0;
  const { session } = setup({ request: () => (++count === 1 ? old.promise : fresh.promise) });
  await session.saveSession(pair('old', true));
  const first = assert.rejects(session.accessToken());
  await session.clearSession();
  await session.saveSession(pair('new', true));
  const second = session.accessToken();
  old.reject(new Error('Old network failure'));
  await first;
  const third = session.accessToken();
  assert.equal(count, 2);
  fresh.resolve({ status: true, data: pair('new-rotated') });
  assert.deepEqual(await Promise.all([second, third]), ['new-rotated-access', 'new-rotated-access']);
});

test('logout revokes the old token without waiting for the network', async () => {
  const calls = [];
  const { session, auth, stored } = setup({ request: (endpoint, options) => { calls.push({ endpoint, token: options.token }); return new Promise(() => {}); } });
  await session.saveSession(pair('artisan', true));
  await auth.signOut();
  assert.deepEqual(calls, [{ endpoint: '/v1/auth/logout', token: 'artisan-access' }]);
  assert.equal(stored(), null);
});

test('login supports the documented MFA flag without persisting a session', async () => {
  const { auth, stored } = setup({ request: async () => ({ status: true, data: { mfa_required: true, mfa_ticket: 'ticket', available_factors: 'totp,sms' } }) });
  const challenge = await auth.signIn('artisan@example.com', 'password');
  assert.equal(challenge.mfa_ticket, 'ticket');
  assert.equal(challenge.available_factors.join(','), 'totp,sms');
  assert.equal(stored(), null);
});

test('a delayed password login cannot undo a logout', async () => {
  const response = deferred();
  const { session, auth, stored } = setup({ request: () => response.promise });
  const pending = assert.rejects(auth.signIn('artisan@example.com', 'password'), { code: 'SESSION_CHANGED' });
  await session.clearSession();
  response.resolve({ status: true, data: pair('artisan') });
  await pending;
  assert.equal(stored(), null);
});
