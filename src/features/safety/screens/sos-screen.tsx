import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '@/shared/ui/typography';
import { useAuth } from '@/providers/auth-provider';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Feedback, Heading } from '@/shared/ui';
import { Card, Note, SafetyScreen, Section, errorMessage, formatTime } from '../components/safety-ui';

const deliveryLabels = {
  'not-sent': 'Preview recorded. Nobody was notified.',
  pending: 'SOS recorded. Notification delivery is pending.',
  provider_accepted: 'Push provider accepted the notification. Recipient acknowledgement is not confirmed.',
  acknowledged: 'The intended contacts have acknowledged this alert.',
  no_recipients: 'SOS recorded. No eligible accepted contacts could be notified.',
  failed: 'Notification delivery failed or was revoked. Contact someone directly.',
};
export function SosScreen() {
  const { profile } = useAuth();
  const safety = useSafety();
  const { colors } = useAppTheme();
  const [confirmed, setConfirmed] = useState(false), [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const artisan = safety.draftProfile?.name || profile?.name || 'Preview artisan — identity not provided';
  const active = safety.visits.find(v => v.status === 'active');
  const recipients = safety.contacts.filter(c => c.receiveAlerts && (safety.preview || (c.acceptedAt && c.consentAlerts)) && (!active || active.contactIds.includes(c.id)));
  const latest = safety.alerts.at(-1);
  async function press() {
    if (!confirmed) { setConfirmed(true); return; }
    setBusy(true);
    try { await safety.recordSos(artisan); setConfirmed(false); }
    catch (issue) { setError(errorMessage(issue) + ' Do not assume the alert was recorded. Retry uses the same request ID.'); }
    finally { setBusy(false); }
  }
  return <SafetyScreen back>
    <Heading colors={colors} title="Help, within reach." subtitle={safety.preview ? 'Local preview. No one will be contacted.' : 'Confirm to record an SOS for your accepted, authorized contacts. Delivery is tracked separately.'} />
    <View style={{ alignItems: 'center', paddingVertical: 24 }}>
      <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy, busy }} disabled={busy} accessibilityLabel={confirmed ? 'Confirm SOS' : 'Review SOS confirmation'} onPress={() => void press()} style={({ pressed }) => ({ width: 190, height: 190, borderRadius: 95, backgroundColor: colors.danger, alignItems: 'center', justifyContent: 'center', opacity: busy ? 0.6 : pressed ? 0.8 : 1, borderWidth: 10, borderColor: colors.dangerSurface })}>
        <Text style={{ color: colors.onDanger, fontSize: confirmed ? 22 : 42, fontWeight: '800' }}>{busy ? 'SAVING…' : confirmed ? 'CONFIRM' : 'SOS'}</Text>
        <Text style={{ color: colors.onDanger, marginTop: 8 }}>{safety.preview ? 'Preview only' : 'Safety alert'}</Text>
      </Pressable>
      {confirmed && !busy && <Pressable accessibilityRole="button" onPress={() => setConfirmed(false)} style={{ padding: 20 }}><Text style={{ color: colors.text }}>Cancel</Text></Pressable>}
    </View>
    {latest && <Card><Text accessibilityLiveRegion="polite" style={{ color: colors.danger, fontSize: 18, fontWeight: '700' }}>{deliveryLabels[latest.delivery]}</Text>
      <Note>{latest.artisan}{'\n'}{formatTime(latest.time)}{'\n'}{latest.location ? 'Latest location: ' + latest.location.latitude.toFixed(5) + ', ' + latest.location.longitude.toFixed(5) + ' · accuracy ±' + Math.round(latest.location.accuracy) + ' m · recorded ' + formatTime(latest.location.recordedAt) : 'No location available.'}</Note>
      {latest.deliveries?.map((delivery, index) => <Note key={index}>{delivery.contactName}: {delivery.status.replaceAll('_', ' ')}{delivery.lastError ? ' · ' + delivery.lastError.replaceAll('_', ' ').toLowerCase() : ''}</Note>)}
    </Card>}
    <Section>What an alert includes</Section><Card><Note>Artisan: {artisan}{'\n'}Visit: {active ? active.clientName + ' · ' + active.destination : 'No active visit'}{'\n'}The server records the alert time and the latest available location, including its age. An SOS can be recorded without GPS.</Note></Card>
    <Section>Intended contacts</Section><Note>{recipients.length ? recipients.map(c => c.name).join(', ') : 'No eligible accepted contacts selected. Add contacts and have them accept invitations before relying on notifications.'}</Note>
    <Section>If you need help now</Section><Note>Contact local emergency services or a trusted person directly. KaziSafe does not dispatch emergency services, and notification delivery is not guaranteed.</Note>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </SafetyScreen>;
}
