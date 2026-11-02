import { SafeAreaProvider } from 'react-native-safe-area-context';
import '@/providers/app-styles';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { QueryProvider } from '@/providers/query-provider';
import { AppearanceProvider } from '@/providers/appearance-provider';
import { SafetyProvider } from '@/providers/safety-provider';
import { RootNavigator } from '@/navigation/root-navigator';
import { useFonts, Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { FontReadyContext } from '@/shared/ui/typography';
import { NotificationObserver } from '@/providers/notification-observer';
import * as Updates from 'expo-updates';
import { useEffect } from 'react';

export { ErrorBoundary } from 'expo-router';
function AccountNavigation() {
  const { profile } = useAuth();
  return <SafetyProvider key={profile?.id ?? 'signed-out'}><RootNavigator /><NotificationObserver /><BackgroundUpdateSync /></SafetyProvider>;
}
function BackgroundUpdateSync() {
  useEffect(() => {
    if (!Updates.isEnabled) return;
    void (async () => {
      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) await Updates.fetchUpdateAsync();
      } catch (error) {
        console.warn('[updates] Background update check failed.', error);
      }
    })();
  }, []);
  return null;
}
export default function RootLayout() {
  const [loaded, error] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  if (!loaded && !error) return null;
  return <FontReadyContext.Provider value={loaded}><SafeAreaProvider><AppearanceProvider><QueryProvider><AuthProvider><AccountNavigation /></AuthProvider></QueryProvider></AppearanceProvider></SafeAreaProvider></FontReadyContext.Provider>;
}
