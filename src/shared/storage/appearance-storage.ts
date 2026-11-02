import * as SecureStore from 'expo-secure-store';
const KEY = 'concomp.artisan.appearance.v1';
export const appearanceStorage = { read: () => SecureStore.getItemAsync(KEY), write: (value: string) => SecureStore.setItemAsync(KEY, value) };
