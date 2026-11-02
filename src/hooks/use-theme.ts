import { useAppTheme } from '@/shared/theme/use-app-theme';
export function useTheme() {
  const { colors } = useAppTheme();
  return { ...colors, backgroundElement: colors.surface, backgroundSelected: colors.subtle, textSecondary: colors.muted };
}
