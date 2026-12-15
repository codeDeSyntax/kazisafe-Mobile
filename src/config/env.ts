import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Determine whether the frontend is running in development mode.
 * In Expo/React Native, `__DEV__` is globally defined by the Metro runtime.
 * We fall back to process.env.NODE_ENV for tests and Node environments.
 */
export const isDev = typeof __DEV__ !== 'undefined' ? Boolean(__DEV__) : process.env.NODE_ENV !== 'production';

/**
 * Platform-aware local development default endpoints:
 * - If running connected to Metro (physical phone or emulator), extracts computer's LAN IP from hostUri
 * - Android Emulator fallback: 10.0.2.2 loopback reaches host machine's localhost
 * - iOS Simulator / Web fallback: localhost:4000/api
 */
export const getLocalEndpoint = (): string => {
  try {
    const hostUri =
      Constants?.expoConfig?.hostUri ??
      (Constants as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })?.manifest2?.extra?.expoClient?.hostUri;
    if (hostUri) {
      const host = hostUri.split(':')[0];
      if (host && host !== 'localhost' && host !== '127.0.0.1') {
        return `http://${host}:4000/api`;
      }
    }

    if (Platform.OS === 'android') {
      return 'http://10.0.2.2:4000/api';
    }
  } catch {
    // Non-React-Native environments (e.g. Node tests)
  }
  return 'http://localhost:4000/api';
};

/**
 * Default hosted production backend endpoint.
 * Overridable via EXPO_PUBLIC_PROD_API_URL, EXPO_PUBLIC_HOSTED_API_URL, or EXPO_PUBLIC_API_URL.
 */
export const DEFAULT_HOSTED_URL = 'https://weksafeapi.onrender.com/api';

export function isLocalUrl(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '10.0.2.2' ||
      host.startsWith('192.168.') ||
      host.startsWith('10.') ||
      host.endsWith('.local')
    );
  } catch {
    return false;
  }
}

/**
 * Resolves the API base URL based on dev vs. production mode:
 * - Dev mode: uses local endpoints (10.0.2.2 for Android emulator, localhost for iOS/Web).
 *   Can be overridden with EXPO_PUBLIC_DEV_API_URL, EXPO_PUBLIC_LOCAL_API_URL, or EXPO_PUBLIC_API_URL.
 * - Production mode: uses hosted backend URL (EXPO_PUBLIC_PROD_API_URL, EXPO_PUBLIC_HOSTED_API_URL,
 *   or remote EXPO_PUBLIC_API_URL; defaults to https://weksafeapi.onrender.com/api).
 */
export function resolveApiUrl(
  devMode: boolean = isDev,
  envVars: Record<string, string | undefined> = process.env,
): string {
  if (devMode) {
    const devUrl =
      envVars.EXPO_PUBLIC_DEV_API_URL ||
      envVars.EXPO_PUBLIC_LOCAL_API_URL ||
      envVars.EXPO_PUBLIC_API_URL ||
      getLocalEndpoint();
    return devUrl;
  }

  // Production mode: never use local loopback URLs in production builds
  const prodUrl =
    envVars.EXPO_PUBLIC_PROD_API_URL ||
    envVars.EXPO_PUBLIC_HOSTED_API_URL ||
    (envVars.EXPO_PUBLIC_API_URL && !isLocalUrl(envVars.EXPO_PUBLIC_API_URL)
      ? envVars.EXPO_PUBLIC_API_URL
      : DEFAULT_HOSTED_URL);
  return prodUrl;
}

export function validateApiUrl(urlStr: string, devMode: boolean): string {
  let parsed: URL;
  try {
    parsed = new URL(urlStr);
  } catch {
    throw new Error(`Invalid API base URL: "${urlStr}". Must be a valid HTTP or HTTPS URL.`);
  }

  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
    throw new Error(`API base URL must be an HTTP(S) URL without credentials, query parameters, or hash: "${urlStr}".`);
  }

  if (!devMode && parsed.protocol !== 'https:') {
    throw new Error(`Production API base URL must use HTTPS: got "${urlStr}".`);
  }

  return urlStr.replace(/\/$/, '');
}

const activeUrl = validateApiUrl(resolveApiUrl(isDev), isDev);

export const env = {
  isDev,
  mode: isDev ? 'development' : 'production',
  apiUrl: activeUrl,
  requestTimeoutMs: 15_000,
} as const;
