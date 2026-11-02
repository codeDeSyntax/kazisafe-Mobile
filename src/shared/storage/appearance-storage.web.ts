const KEY = 'concomp.artisan.appearance.v1';
export const appearanceStorage = {
  read: async () => typeof window === 'undefined' ? null : window.localStorage.getItem(KEY),
  write: async (value: string) => { if (typeof window !== 'undefined') window.localStorage.setItem(KEY, value); },
};
