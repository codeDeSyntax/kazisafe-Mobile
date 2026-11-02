import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { authenticatedRequest } from '@/features/auth/api/session';

export async function enableSafetyNotifications() {
  if (Platform.OS !== 'android') throw new Error('Safety push registration currently requires an Android device.');
  await Notifications.setNotificationChannelAsync('safety', {
    name: 'Safety alerts', importance: AndroidImportance.MAX, vibrationPattern: [0, 300, 200, 300],
  });
  const permission = await Notifications.requestPermissionsAsync();
  if (permission.status !== 'granted') throw new Error('Notification permission was not granted.');
  const projectId: unknown = Constants.easConfig?.projectId ?? Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId !== 'string') throw new Error('Push notifications are not configured for this build yet.');
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  await authenticatedRequest('/v1/devices', { method: 'POST', body: { token: data } });
  return 'This device is registered for authorized safety notifications.';
}
