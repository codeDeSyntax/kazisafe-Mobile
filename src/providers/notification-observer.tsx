import { useEffect } from 'react';
import { Platform } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from './auth-provider';
export function NotificationObserver() {
  const { profile } = useAuth();
  useEffect(() => {
    if (Platform.OS === 'web' || !profile) return;
    let active = true;
    let cleanup = () => {};
    void import('expo-notifications').then(notifications => {
      if (!active) return;
      notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });
      const open = () => router.push('/circle');
      const subscription = notifications.addNotificationResponseReceivedListener(open);
      cleanup = () => subscription.remove();
      if (notifications.getLastNotificationResponse()?.notification) {
        open(); notifications.clearLastNotificationResponse();
      }
    }).catch(() => undefined);
    return () => { active = false; cleanup(); };
  }, [profile]);
  return null;
}
