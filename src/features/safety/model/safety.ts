import { z } from 'zod';

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter the contact’s name.').max(100),
  phone: z.string().trim().min(7).max(25).regex(/^[+\d ()-]+$/, 'Enter a valid phone number.').refine(v => v.replace(/\D/g, '').length >= 7, 'Enter a valid phone number.'),
  relationship: z.string().trim().min(2, 'Enter your relationship.').max(60),
  receiveAlerts: z.boolean(), shareLocation: z.boolean(),
});
export type ContactInput = z.infer<typeof contactSchema>;
export type Contact = ContactInput & { id: string; acceptedAt?: string | null; recipientId?: string | null; consentAlerts?: boolean; consentLocation?: boolean };
export const visitSchema = z.object({
  clientName: z.string().trim().min(2, 'Enter the client’s name.').max(100),
  clientPhone: z.string().trim().max(25),
  destination: z.string().trim().min(5, 'Enter a destination with enough detail.').max(300),
  work: z.string().trim().min(2, 'Describe the work.').max(300),
  appointment: z.iso.datetime(), expectedReturn: z.iso.datetime(),
  intervalMinutes: z.number().int().min(5).max(240),
  contactIds: z.array(z.string()).max(20),
}).refine(v => Date.parse(v.expectedReturn) > Date.parse(v.appointment), { path: ['expectedReturn'], message: 'Expected return must be after the appointment.' });
export type VisitInput = z.infer<typeof visitSchema>;
export type Visit = VisitInput & { id: string; status: 'planned' | 'active' | 'completed' | 'cancelled'; nextCheckIn: number | null; checkedInAt: number | null; locationEnabled?: boolean };
export type SosRecord = { id: string; artisan: string; time: number; visitId: string | null; location: { latitude: number; longitude: number; accuracy: number; recordedAt: string } | null; delivery: 'not-sent' | 'pending' | 'provider_accepted' | 'acknowledged' | 'no_recipients' | 'failed'; kind?: string; deliveries?: { contactName: string; status: string; lastError: string | null }[] };
export const draftProfileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name.').max(100),
  trade: z.string().trim().min(2, 'Enter your trade.').max(80),
  phone: z.string().trim().max(25),
});
export type DraftProfile = z.infer<typeof draftProfileSchema>;
export function startVisit(visits: Visit[], id: string, now: number): Visit[] {
  if (visits.some(v => v.status === 'active')) throw new Error('Finish the active visit before starting another.');
  const target = visits.find(v => v.id === id);
  if (!target || target.status !== 'planned') throw new Error('Only a planned visit can be started.');
  if (Date.parse(target.expectedReturn) <= now) throw new Error('This visit’s return time has passed. Create a new visit with updated times.');
  return visits.map(v => v.id === id ? { ...v, status: 'active', nextCheckIn: now + v.intervalMinutes * 60000 } : v);
}
export function checkIn(visits: Visit[], id: string, now: number): Visit[] {
  if (!visits.some(v => v.id === id && v.status === 'active')) throw new Error('Start this visit before checking in.');
  return visits.map(v => v.id === id ? { ...v, checkedInAt: now, nextCheckIn: now + v.intervalMinutes * 60000 } : v);
}
export function completeVisit(visits: Visit[], id: string): Visit[] {
  if (!visits.some(v => v.id === id && v.status === 'active')) throw new Error('Only an active visit can be completed.');
  return visits.map(v => v.id === id ? { ...v, status: 'completed', nextCheckIn: null } : v);
}
export function isOverdue(visit: Visit, now: number) {
  return visit.status === 'active' && ((visit.nextCheckIn !== null && now >= visit.nextCheckIn) || now >= Date.parse(visit.expectedReturn));
}
export function parseLocalDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) throw new Error('Use YYYY-MM-DD HH:mm for dates and times.');
  const [, y, m, d, h, min] = match;
  const date = new Date(Number(y), Number(m) - 1, Number(d), Number(h), Number(min));
  if (date.getFullYear() !== Number(y) || date.getMonth() !== Number(m) - 1 || date.getDate() !== Number(d) || date.getHours() !== Number(h) || date.getMinutes() !== Number(min)) throw new Error('Enter a valid date and time.');
  return date.toISOString();
}
export function localDate(value: Date) {
  const pad = (v: number) => String(v).padStart(2, '0');
  return value.getFullYear() + '-' + pad(value.getMonth() + 1) + '-' + pad(value.getDate()) + ' ' + pad(value.getHours()) + ':' + pad(value.getMinutes());
}
