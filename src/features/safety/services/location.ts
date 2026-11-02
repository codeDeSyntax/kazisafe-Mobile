import { Platform } from 'react-native';
import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { ApiError } from '@/shared/api/http';
import { authenticatedRequest, ensureSession } from '@/features/auth/api/session';
import { trackingStorage } from './tracking-storage';

const TASK = 'kazisafe-active-visit-location';
let foreground: Location.LocationSubscription | null = null;
let status = 'Location sharing is off.';
let shutdown: Promise<void> | null = null;
export const trackingStatus = () => status;
async function send(id: string, point: Location.LocationObject) {
  await authenticatedRequest('/v1/visits/' + id + '/locations', { method: 'POST', body: {
    latitude: point.coords.latitude, longitude: point.coords.longitude,
    accuracy: point.coords.accuracy ?? 100000, recordedAt: new Date(point.timestamp).toISOString(),
  } });
  status = 'Last location uploaded at ' + new Date().toLocaleTimeString();
}
export async function stopTracking(notify = true): Promise<void> {
  if (shutdown) return shutdown;
  shutdown = (async () => {
    foreground?.remove(); foreground = null;
    const id = await trackingStorage.read().catch(() => null);
    try {
      if (Platform.OS !== 'web' && await Location.hasStartedLocationUpdatesAsync(TASK)) await Location.stopLocationUpdatesAsync(TASK);
    } catch { /* Clearing the visit binding below prevents any further upload. */ }
    await trackingStorage.clear();
    status = 'Location sharing is off.';
    if (id && notify) await authenticatedRequest('/v1/visits/' + id + '/location-sharing', { method: 'PATCH', body: { enabled: false } }).catch(() => undefined);
  })();
  try { await shutdown; } finally { shutdown = null; }
}
if (Platform.OS !== 'web' && !TaskManager.isTaskDefined(TASK)) TaskManager.defineTask<{ locations: Location.LocationObject[] }>(TASK, async ({ data, error }) => {
  if (error || !data?.locations?.length) { status = 'Location update unavailable. Open the app to check sharing.'; return; }
  const id = await trackingStorage.read();
  if (!id) return;
  try {
    if (!await ensureSession()) { await stopTracking(false); return; }
    // Upload only the newest sample in a batch; timestamped samples deduplicate server-side.
    const latest = data.locations.reduce((a, b) => a.timestamp > b.timestamp ? a : b);
    await send(id, latest);
  } catch (issue) {
    status = 'Location upload failed. The last shared location may be stale.';
    if (issue instanceof ApiError && [401, 404, 409].includes(issue.status)) await stopTracking(false);
  }
});
export async function startTracking(id: string): Promise<string> {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (permission.status !== 'granted') throw new Error('Location permission was not granted. Your visit remains active without sharing.');
  await stopTracking();
  await authenticatedRequest('/v1/visits/' + id + '/location-sharing', { method: 'PATCH', body: { enabled: true } });
  await trackingStorage.write(id);
  try {
    if (Platform.OS === 'android' && await TaskManager.isAvailableAsync()) {
      const background = await Location.requestBackgroundPermissionsAsync();
      if (background.status === 'granted') {
        await Location.startLocationUpdatesAsync(TASK, {
          accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 10000,
          foregroundService: { notificationTitle: 'KaziSafe visit location', notificationBody: 'Sharing during your active work visit. Stop sharing in KaziSafe.', notificationColor: '#33c1b6', killServiceOnDestroy: false },
        });
        status = 'Background location sharing started. Android may limit updates.';
        return status;
      }
    }
    foreground = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, distanceInterval: 10, timeInterval: 10000 }, point => {
      void send(id, point).catch(issue => {
        status = 'Location upload failed. The last location may be stale.';
        if (issue instanceof ApiError && [401, 404, 409].includes(issue.status)) void stopTracking(false).catch(() => undefined);
      });
    });
    status = 'Foreground-only sharing. Keep KaziSafe open for location updates.';
    return status;
  } catch {
    await stopTracking();
    throw new Error('Location sharing could not start. Use an Android development build with location permissions enabled.');
  }
}
export async function reconcileTracking(activeId?: string) {
  const stored = await trackingStorage.read();
  if (stored && stored !== activeId) await stopTracking(false);
}
