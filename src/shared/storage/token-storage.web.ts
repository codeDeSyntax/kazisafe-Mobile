// Web preview never persists credentials in localStorage. Native builds use SecureStore.
let value: string | null = null;
export const tokenStorage = { read: async () => value, write: async (next: string) => { value = next; }, clear: async () => { value = null; } };
