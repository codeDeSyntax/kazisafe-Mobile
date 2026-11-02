import { profileSchema, mfaSchema, type MfaChallenge } from '@/shared/api/contracts';
import { request } from '@/shared/api/http';
import { authenticatedRequest, saveSession, endSession, sessionGeneration } from './session';

export const getProfile = async () => profileSchema.parse((await authenticatedRequest('/v1/me')).data);
export async function signIn(identifier: string, password: string): Promise<MfaChallenge | null> {
  const generation = sessionGeneration();
  const response = await request('/v1/auth/login', { method: 'POST', body: { identifier: identifier.trim(), password } });
  if (response.code === 'MFA_REQUIRED' || (response.data && typeof response.data === 'object' && 'mfa_required' in response.data && response.data.mfa_required === true)) return mfaSchema.parse(response.data);
  await saveSession(response.data, generation);
  return null;
}
export async function completeMfa(ticket: string, factor: 'totp' | 'recovery_code' | 'sms', code: string) {
  const generation = sessionGeneration();
  const response = await request('/v1/auth/mfa/challenge', { method: 'POST', body: { mfa_ticket: ticket, factor, code: code.trim() } });
  await saveSession(response.data, generation);
}
export async function signOut() {
  await endSession();
}

export async function register(input: { name: string; email: string; phone: string; trade: string; password: string }) {
  const generation = sessionGeneration();
  const response = await request('/v1/auth/register', { method: 'POST', body: input });
  await saveSession(response.data, generation);
}
