import { useEffect, type PropsWithChildren } from 'react';
import { AppState, Platform } from 'react-native';
import * as Network from 'expo-network';
import { focusManager, onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiError } from '@/shared/api/http';

export const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, gcTime: 10 * 60_000, retry: (attempt, error) => attempt < 1 && !(error instanceof ApiError && [401,403].includes(error.status)) }, mutations: { retry: false } } });
export function QueryProvider({ children }: PropsWithChildren) {
  useEffect(() => {
    let mounted = true;
    void Network.getNetworkStateAsync().then(state => { if (mounted) onlineManager.setOnline(state.isConnected !== false); }).catch(() => undefined);
    const network = Network.addNetworkStateListener(state => onlineManager.setOnline(state.isConnected !== false));
    const appState = AppState.addEventListener('change', state => { if (Platform.OS !== 'web') focusManager.setFocused(state === 'active'); });
    return () => { mounted = false; network.remove(); appState.remove(); };
  }, []);
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
