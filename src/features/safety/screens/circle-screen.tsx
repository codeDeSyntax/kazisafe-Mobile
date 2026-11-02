import { useCallback, useEffect, useState } from 'react';
import { Linking, Switch, View } from 'react-native';
import { Text } from '@/shared/ui/typography';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Button, Feedback, Field, Heading } from '@/shared/ui';
import { safetyApi } from '../api/safety-api';
import { Card, Note, SafetyScreen, Section, errorMessage, formatTime } from '../components/safety-ui';

export function CircleScreen() {
  const { preview } = useSafety();
  const { colors } = useAppTheme();
  const [data, setData] = useState<Awaited<ReturnType<typeof safetyApi.shared>> | null>(null);
  const [invitation, setInvitation] = useState('');
  const [consentAlerts, setAlerts] = useState(false), [consentLocation, setLocation] = useState(false);
  const [message, setMessage] = useState<string | null>(null), [busy, setBusy] = useState(false);
  const [point, setPoint] = useState<{ artisan: string; latitude: number; longitude: number; accuracy: number; recordedAt: string; ageMs: number } | null>(null);
  const refresh = useCallback(async () => { if (!preview) setData(await safetyApi.shared()); }, [preview]);
  useEffect(() => {
    if (preview) return;
    let active = true;
    const load = () => { void safetyApi.shared().then(value => { if (active) setData(value); }).catch(() => { if (active) setMessage('Could not load your safety circle. Please retry.'); }); };
    load(); const timer = setInterval(load, 15000);
    return () => { active = false; clearInterval(timer); };
  }, [preview]);
  async function act(operation: () => Promise<unknown>) {
    setBusy(true);
    try {
      await operation();
      await refresh();
    } catch (issue) {
      setMessage(errorMessage(issue));
    } finally {
      setBusy(false);
    }
  }
  if (preview) return <SafetyScreen back><Heading colors={colors} title="Your safety circle" subtitle="Sign in to accept invitations and receive real safety information. Leave preview from Profile to continue." /></SafetyScreen>;
  return <SafetyScreen back>
    <Heading colors={colors} title="Looking out for each other" subtitle="Accept invitations, choose your permissions, and respond to shared safety alerts." />
    <Button colors={colors} secondary label="Refresh safety circle" busy={busy} onPress={() => act(refresh)} />
    <Section>Accept a private invitation</Section>
    <View style={{ gap: 16 }}>
      <Field colors={colors} label="Invitation code" value={invitation} onChangeText={setInvitation} autoCapitalize="none" autoCorrect={false} maxLength={100} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: colors.text, flex: 1 }}>I agree to receive safety alerts</Text><Switch accessibilityLabel="Consent to safety alerts" value={consentAlerts} onValueChange={setAlerts} trackColor={{ true: colors.primary }} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: colors.text, flex: 1 }}>I agree to view shared location</Text><Switch accessibilityLabel="Consent to location sharing" value={consentLocation} onValueChange={setLocation} trackColor={{ true: colors.primary }} /></View>
      <Note>Accept codes only from someone you know. These permissions remain under your control.</Note>
      <Button colors={colors} label="Accept invitation" busy={busy} disabled={!invitation.trim()} onPress={() => act(async () => { await safetyApi.accept(invitation.trim(), consentAlerts, consentLocation); setInvitation(''); setAlerts(false); setLocation(false); })} />
    </View>
    <Section>People you look after</Section>
    {!data?.contacts.length && <Note>No accepted invitations yet.</Note>}
    {data?.contacts.map(contact => <Card key={contact.id}><Text style={{ color: colors.text, fontWeight: '700', fontSize: 19 }}>{contact.artisan}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: colors.text, flex: 1 }}>Receive alerts</Text><Switch accessibilityLabel={'Receive alerts from ' + contact.artisan} disabled={busy} value={contact.consentAlerts} onValueChange={value => act(() => safetyApi.consent(contact.id, value, contact.consentLocation))} trackColor={{ true: colors.primary }} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: colors.text, flex: 1 }}>View shared location</Text><Switch accessibilityLabel={'View location from ' + contact.artisan} disabled={busy} value={contact.consentLocation} onValueChange={value => { setPoint(null); act(() => safetyApi.consent(contact.id, contact.consentAlerts, value)); }} trackColor={{ true: colors.primary }} /></View>
    </Card>)}
    <Section>Authorized active visits</Section>
    {!data?.visits.length && <Note>No active visits are currently shared with you.</Note>}
    {data?.visits.map(visit => <Card key={visit.id}><Text style={{ color: colors.text, fontWeight: '700' }}>{visit.artisan}</Text><Note>{visit.work} · {visit.destination}{'\n'}Expected return {formatTime(visit.expectedReturn)}</Note><Button colors={colors} secondary label="View latest authorized location" busy={busy} onPress={() => act(async () => { const location = await safetyApi.location(visit.id); if (!location) { setPoint(null); setMessage('No location has been received for this visit.'); } else setPoint({ artisan: visit.artisan, ...location }); })} /></Card>)}
    {point && <Card><Text style={{ color: colors.text, fontWeight: '700' }}>{point.artisan} · latest requested sample</Text><Note>{point.latitude.toFixed(5)}, {point.longitude.toFixed(5)}{'\n'}Reported accuracy ±{Math.round(point.accuracy)} m{'\n'}Recorded {formatTime(point.recordedAt)} · {Math.round(point.ageMs / 1000)} seconds old when fetched</Note><Button colors={colors} secondary label="Open this sample in Maps" onPress={() => { void Linking.openURL('https://www.google.com/maps/search/?api=1&query=' + point.latitude + ',' + point.longitude).catch(() => setMessage('Could not open Maps.')); }} /></Card>}
    <Section>Received alerts</Section>
    {!data?.alerts.length && <Note>No authorized alerts to display.</Note>}
    {data?.alerts.map(alert => <Card key={alert.deliveryId}><Text style={{ color: colors.danger, fontWeight: '700', fontSize: 19 }}>{alert.kind.replaceAll('_', ' ')} · {alert.artisan}</Text><Note>{formatTime(alert.time)} · {alert.status.replaceAll('_', ' ')}</Note><Note>{alert.location ? 'Latest available location: ' + alert.location.latitude.toFixed(5) + ', ' + alert.location.longitude.toFixed(5) + ' · recorded ' + formatTime(alert.location.recordedAt) + ' · accuracy ±' + Math.round(alert.location.accuracy) + ' m' : 'Location unavailable or not authorized.'}</Note><Button colors={colors} label={alert.status === 'acknowledged' ? 'Acknowledged' : 'I have seen this alert'} disabled={alert.status === 'acknowledged'} busy={busy} onPress={() => act(() => safetyApi.acknowledge(alert.deliveryId))} /></Card>)}
    <Feedback colors={colors} message={message} onClose={() => setMessage(null)} />
  </SafetyScreen>;
}
