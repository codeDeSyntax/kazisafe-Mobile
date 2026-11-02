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

export { ErrorBoundary } from 'expo-router';
function AccountNavigation() {
  const { profile } = useAuth();
  return <SafetyProvider key={profile?.id ?? 'signed-out'}><RootNavigator /><NotificationObserver /></SafetyProvider>;
}
export default function RootLayout() {
  const [loaded, error] = useFonts({ Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold });
  if (!loaded && !error) return null;
  return <FontReadyContext.Provider value={loaded}><SafeAreaProvider><AppearanceProvider><QueryProvider><AuthProvider><AccountNavigation /></AuthProvider></QueryProvider></AppearanceProvider></SafeAreaProvider></FontReadyContext.Provider>;
}
