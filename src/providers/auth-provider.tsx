import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { stopTracking } from '@/features/safety/services/location';
import type { Profile } from '@/shared/api/contracts';
import { ApiError } from '@/shared/api/http';
import { getProfile, signOut } from '@/features/auth/api/auth-api';
import { clearSession, onSessionExpired, restoreSession } from '@/features/auth/api/session';
import { queryClient } from './query-provider';

interface AuthState {
  profile: Profile | null;
  status: 'restoring' | 'ready' | 'error';
  restore: () => Promise<void>;
  finishSignIn: () => Promise<void>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthState | null>(null);

async function activeProfile(): Promise<Profile> {
  const profile = await getProfile();
  if (profile.status !== 'active') {
    await clearSession();
    throw new ApiError(401, 'INACTIVE_ACCOUNT', 'Your account is not active. Contact support.');
  }
  return profile;
}
async function restoredProfile(): Promise<Profile | null> {
  return await restoreSession() ? activeProfile() : null;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [status, setStatus] = useState<AuthState['status']>('restoring');
  const operation = useRef(0);
  const invalidateOperation = useCallback(() => { operation.current++; }, []);

  const applyProfile = useCallback((next: Profile | null) => {
    queryClient.clear();
    setProfile(next);
    setStatus('ready');
  }, []);
  const handleRestoreError = useCallback((error: unknown) => {
    if (error instanceof ApiError && [400, 401].includes(error.status)) applyProfile(null);
    else setStatus('error');
  }, [applyProfile]);
  const finishSignIn = useCallback(async () => {
    const current = ++operation.current;
    const next = await activeProfile();
    if (operation.current === current) applyProfile(next);
  }, [applyProfile]);
  const restore = useCallback(async () => {
    const current = ++operation.current;
    setStatus('restoring');
    try {
      const next = await restoredProfile();
      if (operation.current === current) applyProfile(next);
    } catch (error) { if (operation.current === current) handleRestoreError(error); }
  }, [applyProfile, handleRestoreError]);
  const logout = useCallback(async () => {
    await stopTracking().catch(() => undefined);
    operation.current++;
    const clearing = signOut();
    applyProfile(null);
    await clearing;
  }, [applyProfile]);

  useEffect(() => {
    const current = ++operation.current;
    const unsubscribe = onSessionExpired(() => { void stopTracking(false).catch(() => undefined); invalidateOperation(); applyProfile(null); });
    void restoredProfile()
      .then(next => { if (operation.current === current) applyProfile(next); })
      .catch(error => { if (operation.current === current) handleRestoreError(error); });
    return () => { invalidateOperation(); unsubscribe(); };
  }, [applyProfile, handleRestoreError, invalidateOperation]);

  return <AuthContext.Provider value={{ profile, status, restore, finishSignIn, logout }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider is missing.');
  return value;
}
