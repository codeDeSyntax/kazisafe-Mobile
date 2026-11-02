import { Text } from '@/shared/ui/typography';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '@/providers/auth-provider';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Brand, Button, Heading, Screen } from '@/shared/ui';

void SplashScreen.preventAutoHideAsync().catch(() => undefined);
export function RootNavigator() {
  const { profile, status, restore, logout } = useAuth();
  const { preview } = useSafety();
  const { colors, dark } = useAppTheme();
  useEffect(() => { if (status !== 'restoring') void SplashScreen.hideAsync().catch(() => undefined); }, [status]);
  if (status === 'restoring') return <View style={{ flex: 1, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center', gap: 16 }}>
    <Brand colors={colors} /><ActivityIndicator color={colors.primary} accessibilityLabel="Restoring your account" />
    <Text style={{ color: colors.muted }}>Getting your safety space ready…</Text>
  </View>;
  if (status === 'error') return <Screen colors={colors}>
    <Brand colors={colors} /><Heading colors={colors} title="Let’s reconnect." subtitle="Your account could not be restored. Check your connection and try again." />
    <Button colors={colors} label="Try again" onPress={() => void restore()} />
    <Button colors={colors} secondary label="Return to sign in" onPress={() => void logout().catch(() => undefined)} />
  </Screen>;
  const defaults = dark ? DarkTheme : DefaultTheme;
  const access = !!profile || preview;
  return <ThemeProvider value={{ ...defaults, colors: { ...defaults.colors, background: colors.background, card: colors.surface, text: colors.text, border: colors.border, primary: colors.primary } }}>
    <StatusBar style={dark ? 'light' : 'dark'} />
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={!access}><Stack.Screen name="sign-in" /><Stack.Screen name="register" /></Stack.Protected>
      <Stack.Protected guard={access}>
        <Stack.Screen name="(safety)" /><Stack.Screen name="new-visit" /><Stack.Screen name="visit/[id]" />
        <Stack.Screen name="add-contact" /><Stack.Screen name="circle" /><Stack.Screen name="sos" options={{ presentation: 'modal' }} />
      </Stack.Protected>
      <Stack.Screen name="+not-found" />
    </Stack>
  </ThemeProvider>;
}
