import { Text, TextInput } from '@/shared/ui/typography';
import { useState, type PropsWithChildren } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View, type TextInputProps } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Palette } from '@/shared/theme/tokens';

export interface ScreenProps extends PropsWithChildren { colors: Palette; padded?: boolean }
export function Screen({ colors, children, padded = true }: ScreenProps) {
  return <SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={[styles.screen, !padded && { padding: 0, paddingBottom: 0 }]}>{children}</ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
export interface BrandProps { colors: Palette; inverse?: boolean }
export function Brand({ colors, inverse }: BrandProps) {
  return <View style={styles.brand}><Image accessibilityLabel="KaziSafe safety mark" source={require('../../../assets/brand/concomp-safety-mark.png')} style={styles.brandMark} /><Text style={{ color: inverse ? colors.onPrimary : colors.text, fontSize: 23, fontWeight: '800', letterSpacing: -0.8 }}>KaziSafe</Text></View>;
}
export interface HeadingProps { title: string; subtitle?: string; colors: Palette }
export function Heading({ title, subtitle, colors }: HeadingProps) {
  return <View style={{ gap: 8, marginVertical: 24 }}><Text accessibilityRole="header" style={{ color: colors.text, fontSize: 30, fontWeight: '700', letterSpacing: -1 }}>{title}</Text>{subtitle && <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 23 }}>{subtitle}</Text>}</View>;
}
export interface ButtonProps { label: string; onPress: () => void | Promise<void>; colors: Palette; secondary?: boolean; busy?: boolean; disabled?: boolean }
export function Button({ label, onPress, colors, secondary, busy, disabled }: ButtonProps) {
  const [pressBusy, setPressBusy] = useState(false);
  const effectiveBusy = busy || pressBusy;
  const foreground = secondary ? colors.text : colors.onPrimary;
  async function handlePress() {
    const result = onPress();
    if (!result || typeof (result as Promise<void>).then !== 'function') return;
    setPressBusy(true);
    try {
      await result;
    } finally {
      setPressBusy(false);
    }
  }
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: disabled || effectiveBusy, busy: effectiveBusy }} disabled={disabled || effectiveBusy} onPress={() => void handlePress()}
    style={({ pressed }) => [styles.button, { backgroundColor: secondary ? colors.subtle : colors.primary, opacity: disabled || effectiveBusy ? 0.55 : pressed ? 0.8 : 1 }]}>
    {effectiveBusy ? <ActivityIndicator color={foreground} /> : <Text style={{ color: foreground, fontSize: 15, fontWeight: '700' }}>{label}</Text>}
  </Pressable>;
}
export interface FieldProps extends TextInputProps { label: string; colors: Palette }
export function Field({ label, colors, ...props }: FieldProps) {
  return <View style={{ gap: 8 }}><Text style={{ color: colors.text, fontWeight: '600', fontSize: 13 }}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props} style={[styles.input, { color: colors.text, backgroundColor: colors.subtle }, props.style]} /></View>;
}
export interface RowProps { title: string; detail?: string; trailing?: string; colors: Palette; onPress?: () => void }
export function Row({ title, detail, trailing, colors, onPress }: RowProps) {
  return <Pressable disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} onPress={onPress} style={{ borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, paddingVertical: 20, flexDirection: 'row', gap: 16, alignItems: 'center' }}>
    <View style={{ flex: 1, gap: 6 }}><Text style={{ fontSize: 16, fontWeight: '600', color: colors.text }}>{title}</Text>{detail && <Text style={{ fontSize: 13, color: colors.muted, lineHeight: 20 }}>{detail}</Text>}</View>
    {trailing && <Text style={{ color: colors.muted, fontSize: 13 }}>{trailing}</Text>}{onPress && <Text style={{ color: colors.accent, fontSize: 22 }}>›</Text>}
  </Pressable>;
}
export interface FeedbackProps { message: string | null; onClose: () => void; colors: Palette }
export function Feedback({ message, onClose, colors }: FeedbackProps) {
  return <Modal visible={!!message} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}><View accessibilityViewIsModal style={[styles.dialog, { backgroundColor: colors.surface }]}>
      <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 20, fontWeight: '700' }}>A quick note</Text>
      <Text style={{ color: colors.muted, lineHeight: 23 }}>{message}</Text><Button label="Got it" colors={colors} onPress={onClose} />
    </View></View>
  </Modal>;
}
export interface QueryStateProps { loading: boolean; error: boolean; empty: boolean; colors: Palette; emptyMessage: string; onRetry: () => void }
export function QueryState({ loading, error, empty, colors, emptyMessage, onRetry }: QueryStateProps) {
  if (loading) return <ActivityIndicator accessibilityLabel="Loading" color={colors.primary} style={{ marginVertical: 36 }} />;
  if (error) return <View style={{ gap: 16, marginVertical: 24 }}><Text style={{ color: colors.muted }}>We couldn&apos;t load this information. Check your connection and try again.</Text><Button label="Try again" colors={colors} secondary onPress={onRetry} /></View>;
  return empty ? <Text style={{ color: colors.muted, lineHeight: 23, marginVertical: 24 }}>{emptyMessage}</Text> : null;
}
const styles = StyleSheet.create({
  screen: { width: '100%', maxWidth: 760, alignSelf: 'center', padding: 20, paddingBottom: 48, flexGrow: 1 }, brand: { flexDirection: 'row', alignItems: 'center', gap: 10 }, brandMark: { width: 38, height: 38, borderRadius: 11 },
  button: { minHeight: 52, borderRadius: 14, paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center', justifyContent: 'center' },
  input: { minHeight: 54, paddingHorizontal: 16, borderRadius: 14, fontSize: 16 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.48)', justifyContent: 'center', padding: 24 }, dialog: { borderRadius: 24, padding: 24, gap: 20 },
});
