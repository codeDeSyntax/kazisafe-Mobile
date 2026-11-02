import { createContext, useContext, useEffect, useState, type PropsWithChildren } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { palettes, type Palette } from '@/shared/theme/tokens';
import { appearanceStorage } from '@/shared/storage/appearance-storage';

export type ThemeMode = 'system' | 'light' | 'dark';
interface Appearance { mode: ThemeMode; dark: boolean; colors: Palette; setMode: (mode: ThemeMode) => void }
const AppearanceContext = createContext<Appearance | null>(null);
export function AppearanceProvider({ children }: PropsWithChildren) {
  const system = useColorScheme();
  const [mode, updateMode] = useState<ThemeMode>('system');
  useEffect(() => {
    let active = true;
    void appearanceStorage.read().then(saved => { if (active && (saved === 'light' || saved === 'dark' || saved === 'system')) updateMode(saved); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  const dark = mode === 'dark' || (mode === 'system' && system === 'dark');
  useEffect(() => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', dark);
      document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
    }
  }, [dark]);
  const setMode = (next: ThemeMode) => { updateMode(next); void appearanceStorage.write(next).catch(() => undefined); };
  return <AppearanceContext.Provider value={{ mode, dark, colors: dark ? palettes.dark : palettes.light, setMode }}>{children}</AppearanceContext.Provider>;
}
export function useAppearance() { const value = useContext(AppearanceContext); if (!value) throw new Error('AppearanceProvider is missing.'); return value; }
