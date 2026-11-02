import { Text } from '@/shared/ui/typography';
import { useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { Switch, View } from 'react-native';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Button, Feedback, Field, Heading, Row } from '@/shared/ui';
import { Card, Note, SafetyScreen, Section, errorMessage, formatTime, useClock } from '../components/safety-ui';
import { isOverdue, localDate, parseLocalDate } from '../model/safety';

import { SleekTimeSelector } from '../components/time-selector';

export function NewVisitScreen() {
  const safety = useSafety();
  const { colors } = useAppTheme();
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [destination, setDestination] = useState('');
  const [work, setWork] = useState('');
  const [appointment, setAppointment] = useState(() => localDate(new Date(Date.now() + 3600000)));
  const [expectedReturn, setExpectedReturn] = useState(() => localDate(new Date(Date.now() + 10800000)));
  const [intervalMinutes, setIntervalMinutes] = useState(30);
  const [contactIds, setContactIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  function handleAppointmentChange(newAppointment: string) {
    setAppointment(newAppointment);
    try {
      const apptDate = new Date(parseLocalDate(newAppointment));
      const retDate = new Date(parseLocalDate(expectedReturn));
      if (retDate.getTime() <= apptDate.getTime()) {
        const adjustedReturn = new Date(apptDate.getTime() + 2 * 3600000);
        setExpectedReturn(localDate(adjustedReturn));
      }
    } catch {
      // ignore
    }
  }

  async function save() {
    try {
      const id = await safety.addVisit({ clientName, clientPhone, destination, work, appointment: parseLocalDate(appointment), expectedReturn: parseLocalDate(expectedReturn), intervalMinutes, contactIds });
      router.replace({ pathname: '/visit/[id]', params: { id } });
    } catch (issue) { setError(errorMessage(issue)); }
  }
  return <SafetyScreen back>
    <Heading colors={colors} title="Plan your work visit" subtitle="A few details now can make all the difference later." />
    <View style={{ gap: 20 }}>
      <Field colors={colors} label="Client’s name" value={clientName} onChangeText={setClientName} autoCapitalize="words" maxLength={100} />
      <Field colors={colors} label="Client’s phone (optional)" value={clientPhone} onChangeText={setClientPhone} keyboardType="phone-pad" maxLength={25} />
      <Field colors={colors} label="Destination / address" value={destination} onChangeText={setDestination} placeholder="House number, street, area and landmark" multiline maxLength={300} />
      <Field colors={colors} label="Work to be done" value={work} onChangeText={setWork} placeholder="e.g. Repair a kitchen water pipe" maxLength={300} />
      <SleekTimeSelector
        label="Appointment time"
        value={appointment}
        onChange={handleAppointmentChange}
      />
      <SleekTimeSelector
        label="Expected return time"
        value={expectedReturn}
        onChange={setExpectedReturn}
        referenceDate={(() => {
          try {
            return new Date(parseLocalDate(appointment));
          } catch {
            return undefined;
          }
        })()}
        durationPresets
      />
    </View>
    <Section>Check in every</Section>
    <View style={{ flexDirection: 'row', gap: 10 }}>{[15, 30, 60].map(value => <View key={value} style={{ flex: 1 }}><Button colors={colors} label={value + ' min'} secondary={intervalMinutes !== value} onPress={() => setIntervalMinutes(value)} /></View>)}</View>
    <Section>Choose contacts for this visit</Section>
    <Note>{safety.preview ? 'No information is shared in this preview.' : 'Select contacts for this visit. Alerts and location require both your permission and their accepted consent.'}</Note>
    {!safety.contacts.length && <Row colors={colors} title="Add your first trusted contact" onPress={() => router.push('/add-contact')} />}
    {safety.contacts.map(contact => <View key={contact.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 16 }}><View style={{ flex: 1 }}><Text style={{ color: colors.text, fontWeight: '600' }}>{contact.name}</Text><Note>{contact.relationship} · {contact.receiveAlerts ? 'Alerts allowed' : 'Alerts off'} · {contact.shareLocation ? 'Location allowed' : 'Location off'}</Note></View><Switch accessibilityLabel={'Select ' + contact.name + ' for this visit'} value={contactIds.includes(contact.id)} onValueChange={enabled => setContactIds(enabled ? [...contactIds, contact.id] : contactIds.filter(id => id !== contact.id))} trackColor={{ true: colors.primary }} /></View>)}
    <View style={{ marginTop: 24, gap: 16 }}><Button colors={colors} label={safety.preview ? 'Save visit draft' : 'Save visit'} onPress={save} /><Note>{safety.preview ? 'This creates a local draft. Nothing is sent.' : 'This saves the visit to your account. Starting a visit schedules safety check-ins; location sharing is a separate action.'}</Note></View>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </SafetyScreen>;
}
export function VisitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const safety = useSafety();
  const { colors } = useAppTheme();
  const now = useClock();
  const [error, setError] = useState<string | null>(null);
  const visit = safety.visits.find(v => v.id === id);
  if (!visit) return <SafetyScreen back><Heading colors={colors} title="Visit not found" subtitle="This visit may be unavailable or still syncing." /><Button colors={colors} label="Back to visits" onPress={() => router.replace('/visits')} /></SafetyScreen>;
  const overdue = isOverdue(visit, now);
  const selected = safety.contacts.filter(c => visit.contactIds.includes(c.id));
  async function act(action: () => Promise<unknown>) {
    try {
      await action();
    } catch (issue) {
      setError(errorMessage(issue));
    }
  }
  return <SafetyScreen back>
    <Heading colors={colors} title={visit.clientName} subtitle={visit.work} />
    <Card><Text style={{ color: overdue ? colors.danger : colors.successText, fontWeight: '700' }}>{overdue ? (safety.preview ? 'Overdue · no notification sent' : 'Overdue · check your alert delivery status') : visit.status.toUpperCase() + (safety.preview ? ' · LOCAL PREVIEW' : '')}</Text><Note>{visit.destination}</Note>
      <Note>Appointment: {formatTime(visit.appointment)}{ '\n' }Expected return: {formatTime(visit.expectedReturn)}</Note>
      {!!visit.clientPhone && <Note>Client phone: {visit.clientPhone}</Note>}
    </Card>
    {visit.status === 'active' && <Card>
      <Text style={{ color: overdue ? colors.danger : colors.text, fontWeight: '700', fontSize: 19 }}>{overdue ? 'Your safety confirmation is due.' : 'Take a moment to check in.'}</Text>
      <Note>{visit.nextCheckIn ? 'Next check-in: ' + formatTime(visit.nextCheckIn) : ''}{visit.checkedInAt ? '\nLast confirmed: ' + formatTime(visit.checkedInAt) : ''}</Note>
      <Button colors={colors} label={safety.preview ? 'I’m safe · local check-in' : 'I’m safe · check in'} onPress={() => act(() => safety.confirmSafety(visit.id))} />
      <Note>{safety.preview ? 'Foreground preview only. No notifications are sent.' : 'A server-confirmed check-in reschedules your deadline. A missed deadline may notify your accepted contacts after the configured grace period.'}</Note>
    </Card>}
    <Section>Location sharing</Section><Card>
      <Text style={{ color: colors.text, fontWeight: '600' }}>{safety.preview ? 'Unavailable in preview' : visit.locationEnabled ? 'Enabled for this visit' : 'Off'}</Text>
      <Note>Sharing requires location permission. Android may ask you to allow background location in Settings. Without it, updates are foreground-only. Contacts see the sample’s age and accuracy.</Note>
      {!safety.preview && visit.status === 'active' && <Button colors={colors} secondary label={visit.locationEnabled ? 'Stop location sharing' : 'Enable location sharing'} onPress={() => act(async () => { const message = await safety.location(visit.id, !visit.locationEnabled); setError(message); })} />}
    </Card>
    <Section>Selected trusted contacts</Section>
    {!selected.length && <Note>No contacts selected. Nobody can receive this visit’s safety information.</Note>}
    {selected.map(contact => <Row key={contact.id} colors={colors} title={contact.name} detail={(contact.receiveAlerts ? 'Alerts allowed' : 'Alerts off') + ' · ' + (contact.shareLocation ? 'Location allowed' : 'Location off')} />)}
    <View style={{ gap: 16, marginTop: 28 }}>
      {visit.status === 'planned' && <Button colors={colors} label={safety.preview ? 'Start preview visit' : 'Start visit'} onPress={() => act(() => safety.start(visit.id))} />}
      {visit.status === 'active' && <><Button colors={colors} label="Finish visit · I’m back safely" onPress={() => act(() => safety.finish(visit.id))} /><Button colors={colors} secondary label={safety.preview ? 'Open SOS preview' : 'Open SOS'} onPress={() => router.push('/sos')} /></>}
      {['planned', 'active'].includes(visit.status) && <Button colors={colors} secondary label="Cancel this visit" onPress={() => act(() => safety.cancel(visit.id))} />}
      {visit.status === 'cancelled' && <Note>This visit was cancelled. Its check-in schedule and location sharing have stopped.</Note>}
      {visit.status === 'completed' && <Note>This visit is completed. The local check-in schedule has stopped.</Note>}
    </View>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </SafetyScreen>;
}
