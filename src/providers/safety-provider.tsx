import { createContext, useCallback, useContext, useEffect, useRef, useState, type PropsWithChildren } from 'react';
import { AppState } from 'react-native';
import { useAuth } from './auth-provider';
import { safetyApi } from '@/features/safety/api/safety-api';
import { reconcileTracking, startTracking, stopTracking } from '@/features/safety/services/location';
import { checkIn, completeVisit, contactSchema, draftProfileSchema, startVisit, visitSchema, type Contact, type ContactInput, type DraftProfile, type SosRecord, type Visit, type VisitInput } from '@/features/safety/model/safety';

interface SafetyState {
  preview: boolean; loading: boolean; notificationsEnabled: boolean; error: string | null;
  enterPreview: () => void; reset: () => void; reload: () => Promise<void>;
  contacts: Contact[]; visits: Visit[]; alerts: SosRecord[]; draftProfile: DraftProfile | null;
  saveProfile: (input: DraftProfile) => Promise<void>; addContact: (input: ContactInput) => Promise<string | null>;
  invite: (id: string) => Promise<string>;
  updatePermission: (id: string, key: 'receiveAlerts' | 'shareLocation', enabled: boolean) => Promise<void>;
  removeContact: (id: string) => Promise<void>; addVisit: (input: VisitInput) => Promise<string>;
  start: (id: string) => Promise<void>; confirmSafety: (id: string) => Promise<void>; finish: (id: string) => Promise<void>; cancel: (id: string) => Promise<void>;
  recordSos: (artisan: string) => Promise<void>; location: (id: string, enabled: boolean) => Promise<string>;
}
const SafetyContext = createContext<SafetyState | null>(null);
export function SafetyProvider({ children }: PropsWithChildren) {
  const { profile } = useAuth();
  const [preview, setPreview] = useState(false), [loading, setLoading] = useState(Boolean(profile)), [error, setError] = useState<string | null>(null);
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);
  const [contacts, setContacts] = useState<Contact[]>([]), [visits, setVisits] = useState<Visit[]>([]), [alerts, setAlerts] = useState<SosRecord[]>([]);
  const [draftProfile, setDraftProfile] = useState<DraftProfile | null>(null);
  const counter = useRef(0), sosKey = useRef<string | null>(null), current = useRef(true);
  const id = () => 'draft-' + Date.now() + '-' + ++counter.current;
  useEffect(() => { current.current = true; return () => { current.current = false; }; }, []);
  const reload = useCallback(async () => {
    if (!profile || preview) return;
    const data = await safetyApi.state();
    if (!current.current) return;
    setContacts(data.contacts); setVisits(data.visits); setAlerts([...data.alerts].reverse()); setDraftProfile(data.profile); setNotificationsEnabled(data.notificationsEnabled); setError(null);
    await reconcileTracking(data.visits.find(v => v.status === 'active')?.id);
  }, [profile, preview]);
  useEffect(() => {
    if (!profile || preview) return;
    const refresh = () => { void reload().catch(() => { if (current.current) setError('Could not sync. Check your connection; no unsaved action is assumed successful.'); }).finally(() => { if (current.current) setLoading(false); }); };
    refresh();
    const timer = setInterval(refresh, 15000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') refresh(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [profile, preview, reload]);
  const reset = () => { setPreview(false); setContacts([]); setVisits([]); setAlerts([]); setDraftProfile(null); setError(null); sosKey.current = null; };
  const change = async (action: () => Promise<unknown>) => { await action(); await reload(); };
  return <SafetyContext.Provider value={{
    preview, loading, notificationsEnabled, error, enterPreview: () => setPreview(true), reset, reload,
    contacts, visits, alerts, draftProfile,
    saveProfile: async input => { const data = draftProfileSchema.parse(input); if (preview) setDraftProfile(data); else await change(() => safetyApi.saveProfile(data)); },
    addContact: async input => {
      const data = contactSchema.parse(input);
      if (!preview) { const result = await safetyApi.addContact(data); await reload(); return result.invitation; }
      if (contacts.some(c => c.phone.replace(/\D/g, '') === data.phone.replace(/\D/g, ''))) throw new Error('This phone number is already in your contacts.');
      setContacts([...contacts, { ...data, id: id() }]); return null;
    },
    invite: async contactId => { const result = await safetyApi.invite(contactId); await reload(); return result.invitation; },
    updatePermission: async (contactId, key, enabled) => {
      if (preview) setContacts(contacts.map(c => c.id === contactId ? { ...c, [key]: enabled } : c));
      else await change(() => safetyApi.permission(contactId, key, enabled));
    },
    removeContact: async contactId => {
      if (preview) { setContacts(contacts.filter(c => c.id !== contactId)); setVisits(visits.map(v => ({ ...v, contactIds: v.contactIds.filter(value => value !== contactId) }))); }
      else await change(() => safetyApi.removeContact(contactId));
    },
    addVisit: async input => {
      const parsed = visitSchema.parse(input);
      if (!preview) { const result = await safetyApi.addVisit(parsed); await reload(); return result.id; }
      if (parsed.contactIds.some(value => !contacts.some(c => c.id === value))) throw new Error('Choose contacts from your contact list.');
      if (Date.parse(parsed.expectedReturn) <= Date.now()) throw new Error('Expected return must be in the future.');
      const visitId = id(); setVisits([...visits, { ...parsed, id: visitId, status: 'planned', nextCheckIn: null, checkedInAt: null }]); return visitId;
    },
    start: async visitId => { if (preview) setVisits(startVisit(visits, visitId, Date.now())); else await change(() => safetyApi.transition(visitId, 'start')); },
    confirmSafety: async visitId => { if (preview) setVisits(checkIn(visits, visitId, Date.now())); else await change(() => safetyApi.transition(visitId, 'check-in')); },
    finish: async visitId => {
      if (preview) setVisits(completeVisit(visits, visitId));
      else { await safetyApi.transition(visitId, 'complete'); await stopTracking(false); await reload(); }
    },
    cancel: async visitId => {
      if (preview) setVisits(visits.map(v => v.id === visitId ? { ...v, status: 'cancelled', nextCheckIn: null } : v));
      else { await safetyApi.transition(visitId, 'cancel'); await stopTracking(false); await reload(); }
    },
    location: async (visitId, enabled) => {
      if (preview) throw new Error('Location sharing is unavailable in local preview.');
      if (enabled) { const status = await startTracking(visitId); await reload(); return status; }
      await stopTracking(); await reload(); return 'Location sharing stopped.';
    },
    recordSos: async artisan => {
      if (preview) { setAlerts([...alerts, { id: id(), artisan, time: Date.now(), visitId: visits.find(v => v.status === 'active')?.id ?? null, location: null, delivery: 'not-sent' }]); return; }
      // Reuse the same key across a timeout/retry until the server confirms the alert.
      sosKey.current ??= 'sos-' + Date.now() + '-' + Math.random().toString(36).slice(2);
      const result = await safetyApi.sos(sosKey.current); sosKey.current = null;
      setAlerts(previous => [...previous.filter(a => a.id !== result.id), result]);
      void reload().catch(() => undefined);
    },
  }}>{children}</SafetyContext.Provider>;
}
export function useSafety() { const value = useContext(SafetyContext); if (!value) throw new Error('SafetyProvider is missing.'); return value; }
