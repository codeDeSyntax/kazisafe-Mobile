import { tokenStorage } from '@/shared/storage/token-storage';
import { tokenSchema, type Tokens } from '@/shared/api/contracts';
import { ApiError, request, type RequestOptions } from '@/shared/api/http';

let tokens: Tokens | null = null;
let generation = 0;
let refreshPromise: Promise<string> | null = null;
let storageQueue: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();
export const onSessionExpired = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };

const changedSession = () => new ApiError(401, 'SESSION_CHANGED', 'Your sign-in changed. Please try again.');
export const sessionGeneration = () => generation;
function persist(operation: () => Promise<void>) {
  const pending = storageQueue.then(operation);
  storageQueue = pending.catch(() => undefined);
  return pending;
}
export async function clearSession() {
  generation++;
  tokens = null;
  refreshPromise = null;
  await persist(() => tokenStorage.clear());
}
async function expire(expectedGeneration: number) {
  if (generation !== expectedGeneration) return;
  const clearing = clearSession();
  for (const listener of listeners) listener();
  await clearing;
}
export async function saveSession(value: unknown, expectedGeneration = generation) {
  const parsed = tokenSchema.parse(value);
  if (generation !== expectedGeneration) throw changedSession();
  const savedGeneration = ++generation;
  tokens = parsed;
  refreshPromise = null;
  try { await persist(() => tokenStorage.write(JSON.stringify(parsed))); }
  catch (error) {
    if (generation === savedGeneration) await expire(savedGeneration).catch(() => undefined);
    throw error;
  }
  if (generation !== savedGeneration) throw changedSession();
  return parsed;
}
export async function restoreSession(): Promise<boolean> {
  const currentGeneration = generation;
  await storageQueue;
  const stored = await tokenStorage.read();
  // A delayed keychain read must never resurrect a session after logout or overwrite a new login.
  if (generation !== currentGeneration) return tokens !== null;
  if (!stored) return false;
  try { tokens = tokenSchema.parse(JSON.parse(stored)); generation++; return true; }
  catch { await clearSession(); return false; }
}
// Headless location tasks restore only when their JS process has no active session.
// Reloading keychain tokens on every sample would change the generation mid-request.
export const ensureSession = async (): Promise<boolean> => tokens !== null || await restoreSession();
export async function accessToken(): Promise<string> {
  if (!tokens) throw new ApiError(401, 'NO_SESSION', 'Sign in to continue.');
  if (Date.parse(tokens.access_token_expires_at) > Date.now() + 30_000) return tokens.access_token;
  if (Date.parse(tokens.refresh_token_expires_at) <= Date.now()) { await expire(generation); throw new ApiError(401, 'SESSION_EXPIRED', 'Sign in again to continue.'); }
  if (!refreshPromise) {
    const currentGeneration = generation;
    const refreshToken = tokens.refresh_token;
    const job: { promise: Promise<string> | null } = { promise: null };
    const pending: Promise<string> = (async () => {
      try {
        const response = await request('/v1/auth/token/refresh', { method: 'POST', body: { refresh_token: refreshToken } });
        const saved = await saveSession(response.data, currentGeneration);
        if (tokens !== saved) throw changedSession();
        return saved.access_token;
      } catch (error) {
        if (error instanceof ApiError && [400, 401, 403].includes(error.status)) await expire(currentGeneration);
        throw error;
      } finally {
        // An older refresh may finish after a logout and a different account's refresh has started.
        if (refreshPromise === job.promise) refreshPromise = null;
      }
    })();
    job.promise = pending;
    refreshPromise = pending;
  }
  return refreshPromise;
}
export async function authenticatedRequest(endpoint: string, options: Omit<RequestOptions, 'token'> = {}) {
  const token = await accessToken();
  const currentGeneration = generation;
  if (token !== tokens?.access_token) throw changedSession();
  try {
    const response = await request(endpoint, { ...options, token });
    if (generation !== currentGeneration) throw changedSession();
    return response;
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await expire(currentGeneration);
    throw error;
  }
}
export async function endSession() {
  const token = tokens?.access_token;
  const clearing = clearSession();
  // Revoke exactly the old token; never refresh it or send a subsequent account's token.
  if (token) void request('/v1/auth/logout', { method: 'POST', token }).catch(() => undefined);
  await clearing;
}
