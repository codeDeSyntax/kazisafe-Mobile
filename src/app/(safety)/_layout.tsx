import { Text } from '@/shared/ui/typography';
import { Tabs, useRouter, usePathname } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppTheme } from '@/shared/theme/use-app-theme';

/** Each tab descriptor */
const TABS = [
  { name: 'home',     label: 'Home',     icon: { ios: 'house.fill', android: 'home', web: 'home' }, href: '/(safety)/home' },
  { name: 'visits',   label: 'Visits',   icon: { ios: 'calendar', android: 'event', web: 'event' }, href: '/(safety)/visits' },
  { name: 'contacts', label: 'Contacts', icon: { ios: 'person.2.fill', android: 'group', web: 'group' }, href: '/(safety)/contacts' },
  { name: 'profile',  label: 'Profile',  icon: { ios: 'person.crop.circle.fill', android: 'account_circle', web: 'account_circle' }, href: '/(safety)/profile' },
] as const;

/** Fully custom floating pill tab bar */
function PillTabBar() {
  const { colors } = useAppTheme();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const router = useRouter();
  const pathname = usePathname();

  // Pill sits 16 px above the home indicator / nav bar
  const pillBottom = Math.max(insets.bottom, 8) + 16;
  // Keep the bar compact while leaving enough room for the active label.
  const pillWidth = Math.min(width - 32, 430);

  return (
    <View style={[styles.wrapper, { bottom: pillBottom }]} pointerEvents="box-none">
      <View
        style={[
          styles.pill,
          {
            width: pillWidth,
            backgroundColor: colors.subtle,
            borderColor: colors.border,
            shadowColor: colors.text,
          },
        ]}
      >
        {TABS.map((tab) => {
          // Active when the current path ends with or is the tab's route segment
          const isFocused = pathname === tab.href || pathname.endsWith('/' + tab.name);
          const activeWidth = 23 + 7 + tab.label.length * 8 + 28;
          return (
            <Pressable
              key={tab.name}
              accessibilityRole="button"
              accessibilityState={{ selected: isFocused }}
              accessibilityLabel={tab.label}
              onPress={() => {
                if (!isFocused) router.navigate(tab.href);
              }}
              style={[
                styles.tabItem,
                isFocused
                  ? {
                      backgroundColor: colors.primary,
                      flex: 0,
                      flexShrink: 0,
                      width: activeWidth,
                    }
                  : styles.inactiveTab,
              ]}
            >
              <SymbolView
                accessible={false}
                name={tab.icon}
                size={isFocused ? 23 : 29}
                weight="semibold"
                tintColor={isFocused ? colors.onPrimary : colors.muted}
              />
              {isFocused && (
                <Text
                  numberOfLines={1}
                  style={[styles.label, { color: colors.onPrimary }]}
                >
                  {tab.label}
                </Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',      // ← this truly centres the pill on any screen width
    zIndex: 100,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 64,
    borderRadius: 999,
    paddingHorizontal: 6,
    borderWidth: StyleSheet.hairlineWidth,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    minWidth: 48,
    height: 56,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 999,
  },
  inactiveTab: {
    flexGrow: 1,
    flexShrink: 1,
  },
  icon: {
    fontSize: 22,
    lineHeight: 26,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: -0.1,
    textAlign: 'center',
  },
});

export default function SafetyTabs() {
  return (
    <Tabs
      tabBar={() => <PillTabBar />}
      screenOptions={{ headerShown: false, tabBarHideOnKeyboard: true }}
    >
      <Tabs.Screen name="home"     options={{ title: 'Home' }} />
      <Tabs.Screen name="visits"   options={{ title: 'Visits' }} />
      <Tabs.Screen name="contacts" options={{ title: 'Contacts' }} />
      <Tabs.Screen name="profile"  options={{ title: 'Profile' }} />
    </Tabs>
  );
}
