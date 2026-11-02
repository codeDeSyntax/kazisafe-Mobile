import { env } from '@/config/env';
export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string) { super(message); }
}
type Envelope = { status: boolean; code?: string; data?: unknown; message?: string };
export interface RequestOptions { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; token?: string; signal?: AbortSignal; idempotencyKey?: string }
export async function request(endpoint: string, options: RequestOptions = {}): Promise<Envelope> {
  if (!endpoint.startsWith('/v1/') || endpoint.includes('://') || endpoint.includes('..')) throw new Error('Invalid API endpoint.');
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.token) headers.Authorization = 'Bearer ' + options.token;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (options.idempotencyKey) headers['Idempotency-Key'] = options.idempotencyKey;
  const controller = new AbortController();
  const abort = () => controller.abort();
  options.signal?.addEventListener('abort', abort, { once: true });
  if (options.signal?.aborted) controller.abort();
  const timeout = setTimeout(abort, env.requestTimeoutMs);
  try {
    const response = await fetch(env.apiUrl + endpoint, { method: options.method ?? 'GET', headers, body: options.body === undefined ? undefined : JSON.stringify(options.body), signal: controller.signal });
    const value: unknown = await response.json().catch(() => null);
    if (!response.ok) {
      const code = typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'object' && value.error !== null && 'code' in value.error ? String(value.error.code) : 'REQUEST_FAILED';
      const serverMessage = typeof value === 'object' && value !== null && 'error' in value && typeof value.error === 'object' && value.error !== null && 'message' in value.error && typeof value.error.message === 'string' ? value.error.message : undefined;
      const messages: Record<string, string> = {
        CONTACT_EXISTS: 'This contact already exists.',
        INVALID_INVITATION: 'This invitation is invalid or expired.',
        INVALID_VISIT_STATE: 'This action is unavailable for the visit’s current status.',
        CONFLICT: 'This record conflicts with an existing record. Check your active visit and account details.',
        RATE_LIMITED: 'Too many requests. Please wait a few seconds and try again.',
      };
      throw new ApiError(response.status, code, serverMessage ?? messages[code] ?? (response.status === 404 ? 'This record is unavailable or you no longer have access.' : response.status === 401 ? 'Your sign-in could not be verified. Please sign in again.' : response.status === 403 ? 'You are not authorized to perform this action.' : response.status === 429 ? 'Too many requests. Please wait a moment and try again.' : 'The request could not be completed. Check your entries and try again.'));
    }
    // Feature APIs return plain JSON. Keep an internal envelope for session helpers.
    return { status: true, data: value };
  } finally { clearTimeout(timeout); options.signal?.removeEventListener('abort', abort); }
}
