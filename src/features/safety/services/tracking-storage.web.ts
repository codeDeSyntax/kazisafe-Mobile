let visit: string | null = null;
export const trackingStorage = { read: async () => visit, write: async (id: string) => { visit = id; }, clear: async () => { visit = null; } };
