import * as SecureStore from 'expo-secure-store';
const key = 'concomp.active-visit.v1';
export const trackingStorage = {
  read: () => SecureStore.getItemAsync(key),
  write: (id: string) => SecureStore.setItemAsync(key, id),
  clear: () => SecureStore.deleteItemAsync(key),
};
