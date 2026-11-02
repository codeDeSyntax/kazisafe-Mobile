import { z } from 'zod';
import { authenticatedRequest } from '@/features/auth/api/session';
import { contactSchema, visitSchema, type ContactInput, type DraftProfile, type VisitInput } from '../model/safety';

const contact = contactSchema.extend({ id: z.uuid(), acceptedAt: z.string().nullable(), recipientId: z.string().nullable(), consentAlerts: z.boolean(), consentLocation: z.boolean() });
const visit = visitSchema.safeExtend({ id: z.uuid(), status: z.enum(['planned','active','completed','cancelled']), nextCheckIn: z.number().nullable(), checkedInAt: z.number().nullable(), locationEnabled: z.boolean() });
const point = z.object({ latitude: z.number(), longitude: z.number(), accuracy: z.number(), recordedAt: z.string() });
const alert = z.object({
  id: z.uuid(), artisan: z.string(), time: z.number(), visitId: z.uuid().nullable(), kind: z.string(),
  location: point.nullable(), delivery: z.enum(['pending','provider_accepted','acknowledged','no_recipients','failed']),
  deliveries: z.array(z.object({ contactName: z.string(), status: z.string(), lastError: z.string().nullable() })),
});
const stateSchema = z.object({ contacts: z.array(contact), visits: z.array(visit), alerts: z.array(alert), notificationsEnabled: z.boolean(),
  profile: z.object({ name: z.string(), trade: z.string(), phone: z.string() }) });
const request = async (path: string, method: 'GET'|'POST'|'PATCH'|'DELETE' = 'GET', body?: unknown) =>
  (await authenticatedRequest('/v1' + path, { method, ...(body === undefined ? {} : { body }) })).data;
const normalizedPhone = (phone: string) => phone.replace(/[ ()-]/g, '');
export const safetyApi = {
  state: async () => stateSchema.parse(await request('/state')),
  saveProfile: (data: DraftProfile) => request('/me', 'PATCH', { ...data, phone: normalizedPhone(data.phone) }),
  addContact: async (data: ContactInput) => z.object({ id: z.uuid(), invitation: z.string() }).parse(await request('/contacts', 'POST', { ...data, phone: normalizedPhone(data.phone) })),
  invite: async (id: string) => z.object({ invitation: z.string() }).parse(await request('/contacts/' + id + '/invite', 'POST')),
  permission: (id: string, key: 'receiveAlerts'|'shareLocation', enabled: boolean) => request('/contacts/' + id, 'PATCH', { [key]: enabled }),
  removeContact: (id: string) => request('/contacts/' + id, 'DELETE'),
  addVisit: async (data: VisitInput) => visit.parse(await request('/visits', 'POST', { ...data, clientPhone: normalizedPhone(data.clientPhone) })),
  transition: (id: string, action: 'start'|'complete'|'cancel'|'check-in') => request('/visits/' + id + '/' + action, 'POST'),
  sos: async (key: string) => alert.parse((await authenticatedRequest('/v1/alerts/sos', { method: 'POST', body: {}, idempotencyKey: key })).data),
  accept: (invitation: string, consentAlerts: boolean, consentLocation: boolean) => request('/invitations/accept', 'POST', { invitation, consentAlerts, consentLocation }),
  shared: async () => z.object({
    contacts: z.array(z.object({ id: z.uuid(), artisan: z.string(), consentAlerts: z.boolean(), consentLocation: z.boolean() })),
    visits: z.array(z.object({ id: z.uuid(), artisan: z.string(), destination: z.string(), work: z.string(), expectedReturn: z.string(), locationEnabled: z.boolean() })),
    alerts: z.array(z.object({ id: z.uuid(), deliveryId: z.uuid(), artisan: z.string(), kind: z.string(), time: z.string(), status: z.string(), location: point.nullable() })),
  }).parse(await request('/shared')),
  consent: (id: string, consentAlerts: boolean, consentLocation: boolean) => request('/shared/contacts/' + id + '/consent', 'PATCH', { consentAlerts, consentLocation }),
  acknowledge: (id: string) => request('/shared/deliveries/' + id + '/acknowledge', 'POST'),
  location: async (id: string) => point.extend({ ageMs: z.number() }).nullable().parse(await request('/visits/' + id + '/location')),
};
