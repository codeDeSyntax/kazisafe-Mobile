import { createContext, forwardRef, useContext, type ComponentRef } from 'react';
import { StyleSheet, Text as NativeText, TextInput as NativeTextInput, type TextProps, type TextInputProps } from 'react-native';

export const FontReadyContext = createContext(false);
const families = { '400': 'Manrope_400Regular', '500': 'Manrope_500Medium', '600': 'Manrope_600SemiBold', '700': 'Manrope_700Bold', '800': 'Manrope_800ExtraBold' };
export const Text = forwardRef<ComponentRef<typeof NativeText>, TextProps>(function AppText({ style, ...props }, ref) {
  const ready = useContext(FontReadyContext);
  const flattened = StyleSheet.flatten(style) ?? {};
  const weight = String(flattened.fontWeight ?? '400');
  const family = families[weight === 'bold' ? '700' : weight as keyof typeof families] ?? families['400'];
  return <NativeText ref={ref} {...props} style={[style, ready && !flattened.fontFamily ? { fontFamily: family, fontWeight: 'normal' } : null]} />;
});
export const TextInput = forwardRef<ComponentRef<typeof NativeTextInput>, TextInputProps>(function AppTextInput({ style, ...props }, ref) {
  const ready = useContext(FontReadyContext);
  return <NativeTextInput ref={ref} {...props} style={[ready ? { fontFamily: families['400'] } : null, style]} />;
});
