import { Text } from '@/shared/ui/typography';
import { useEffect, useState, type PropsWithChildren } from 'react';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { useSafety } from '@/providers/safety-provider';
import { Brand, Screen } from '@/shared/ui';

export function SafetyScreen({ children, back = false }: PropsWithChildren<{ back?: boolean }>) {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { preview, loading, error, reload, notificationsEnabled } = useSafety();
  return <Screen colors={colors}>
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
      <Brand colors={colors} />
      {back ? <Pressable accessibilityRole="button" onPress={() => router.canGoBack() ? router.back() : router.replace('/home')} style={{ padding: 12 }}><Text style={{ color: colors.text }}>← Back</Text></Pressable> : <Text style={{ color: colors.muted, fontSize: 12 }}>ARTISAN SAFETY</Text>}
    </View>
    <View style={{ backgroundColor: colors.subtle, padding: 12, borderRadius: 12, marginTop: 20 }}>
      <Text style={{ color: colors.text, fontSize: 12, lineHeight: 18 }}>{preview ? 'Local preview · nothing is shared or sent. Drafts clear when you leave or restart.' : loading ? 'Syncing your safety information…' : error || (notificationsEnabled ? 'Connected to your account. Alert delivery is shown separately from recording.' : 'Your records are connected. Push delivery is disabled on the server; alerts can be viewed in Safety circle.')}</Text>
    </View>
    {!!error && !preview && <Pressable accessibilityRole="button" onPress={() => void reload().catch(() => undefined)} style={{ paddingVertical: 14 }}><Text style={{ color: colors.text }}>Retry sync</Text></Pressable>}
    {children}
    {!back && <View style={{ height: 72 + Math.max(insets.bottom, 12) + 8 }} />}
  </Screen>;
}
export function Card({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  return <View style={{ backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, padding: 22, borderRadius: 24, gap: 14, marginBottom: 16 }}>{children}</View>;
}
export function Note({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  return <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 21 }}>{children}</Text>;
}
export function Section({ children }: PropsWithChildren) {
  const { colors } = useAppTheme();
  return <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 19, fontWeight: '700', marginTop: 24, marginBottom: 16 }}>{children}</Text>;
}
export function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  return now;
}
export const formatTime = (value: string | number) => new Date(value).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
export function errorMessage(error: unknown) {
  if (typeof error === 'object' && error !== null && 'issues' in error && Array.isArray(error.issues)) return String(error.issues[0]?.message ?? 'Check your entries.');
  return error instanceof Error ? error.message : 'This action could not be completed.';
}
