import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const source = readFileSync(new URL('../src/features/safety/model/safety.ts', import.meta.url), 'utf8');
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const module = { exports: {} };
vm.runInNewContext(code, { module, exports: module.exports, require });
const { contactSchema, visitSchema, startVisit, checkIn, completeVisit, isOverdue, localDate, parseLocalDate } = module.exports;
const now = Date.parse('2030-01-01T09:00:00Z');
const draft = () => ({ id: 'visit-1', clientName: 'Client', clientPhone: '', destination: '12 Example Road', work: 'Plumbing repair', appointment: '2030-01-01T10:00:00.000Z', expectedReturn: '2030-01-01T12:00:00.000Z', intervalMinutes: 30, contactIds: [], status: 'planned', nextCheckIn: null, checkedInAt: null });

test('contact validation trims names and rejects invalid phone numbers', () => {
  const value = contactSchema.parse({ name: ' Ada ', phone: '+233 201234567', relationship: 'Sister', receiveAlerts: false, shareLocation: false });
  assert.equal(value.name, 'Ada');
  assert.equal(value.receiveAlerts, false);
  assert.equal(value.shareLocation, false);
  assert.equal(contactSchema.safeParse({ ...value, phone: 'not-a-number' }).success, false);
});
test('return time must follow the appointment', () => {
  assert.equal(visitSchema.safeParse(draft()).success, true);
  assert.equal(visitSchema.safeParse({ ...draft(), expectedReturn: '2030-01-01T08:00:00.000Z' }).success, false);
});
test('starting schedules the first check-in without mutating the draft', () => {
  const original = draft();
  const active = startVisit([original], original.id, now)[0];
  assert.equal(active.status, 'active');
  assert.equal(active.nextCheckIn, now + 30 * 60000);
  assert.equal(original.status, 'planned');
});
test('only one visit can be active', () => {
  const active = startVisit([draft()], 'visit-1', now)[0];
  assert.throws(() => startVisit([active, { ...draft(), id: 'visit-2' }], 'visit-2', now), /Finish the active visit/);
});
test('a visit with an expired return cannot start', () => {
  assert.throws(() => startVisit([draft()], 'visit-1', Date.parse('2030-01-01T13:00:00Z')), /return time has passed/);
});
test('check-in marks a safe confirmation and advances the deadline', () => {
  const active = startVisit([draft()], 'visit-1', now);
  const time = now + 10 * 60000;
  const checked = checkIn(active, 'visit-1', time)[0];
  assert.equal(checked.checkedInAt, time);
  assert.equal(checked.nextCheckIn, time + 30 * 60000);
  assert.throws(() => checkIn([draft()], 'visit-1', time), /Start this visit/);
});
test('overdue includes both missed check-ins and late expected return', () => {
  const active = startVisit([draft()], 'visit-1', now)[0];
  assert.equal(isOverdue(active, now), false);
  assert.equal(isOverdue(active, active.nextCheckIn), true);
  assert.equal(isOverdue({ ...active, nextCheckIn: now + 10 * 3600000 }, Date.parse(active.expectedReturn)), true);
});
test('completion stops the check-in schedule and overdue state', () => {
  const active = startVisit([draft()], 'visit-1', now);
  const complete = completeVisit(active, 'visit-1')[0];
  assert.equal(complete.status, 'completed');
  assert.equal(complete.nextCheckIn, null);
  assert.equal(isOverdue(complete, now + 86400000), false);
  assert.throws(() => completeVisit([complete], 'visit-1'), /Only an active visit/);
});
test('local date entry rejects impossible dates instead of silently rolling them', () => {
  assert.throws(() => parseLocalDate('2030-02-30 10:30'), /valid date/);
  assert.throws(() => parseLocalDate('2030-01-01 25:00'), /valid date/);
  assert.throws(() => parseLocalDate('tomorrow'), /YYYY-MM-DD/);
  const date = new Date(2030, 0, 2, 10, 30);
  assert.equal(parseLocalDate(localDate(date)), date.toISOString());
});
