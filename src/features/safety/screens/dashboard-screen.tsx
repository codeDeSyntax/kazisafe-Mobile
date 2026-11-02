import { Text } from '@/shared/ui/typography';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { SymbolView } from 'expo-symbols';
import { useAuth } from '@/providers/auth-provider';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Button, Heading, Row } from '@/shared/ui';
import { Card, Note, SafetyScreen, Section, formatTime, useClock } from '../components/safety-ui';
import { isOverdue, type Visit } from '../model/safety';

function VisitCard({ visit }: { visit: Visit }) {
  const { colors } = useAppTheme();
  const now = useClock();
  const { preview } = useSafety();
  const overdue = isOverdue(visit, now);
  return <Card>
    <Text style={{ color: overdue ? colors.danger : colors.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>{overdue ? (preview ? 'Overdue · no alert sent' : 'Overdue · view alert status') : visit.status + (preview ? ' · local draft' : '')}</Text>
    <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 21, fontWeight: '700' }}>{visit.clientName}</Text>
    <Note>{visit.work} · {visit.destination}</Note>
    <Note>Appointment {formatTime(visit.appointment)}{ '\n' }Expected return {formatTime(visit.expectedReturn)}</Note>
    <Button colors={colors} secondary label="View visit" onPress={() => router.push({ pathname: '/visit/[id]', params: { id: visit.id } })} />
  </Card>;
}
export function HomeScreen() {
  const { profile } = useAuth();
  const { visits, contacts, draftProfile, preview } = useSafety();
  const { colors } = useAppTheme();
  const active = visits.find(v => v.status === 'active');
  const next = visits.filter(v => v.status === 'planned').sort((a, b) => Date.parse(a.appointment) - Date.parse(b.appointment))[0];
  const firstName = (draftProfile?.name || profile?.name)?.split(' ')[0];
  return <SafetyScreen>
    <Heading colors={colors} title={firstName ? 'Hello, ' + firstName + '.' : 'Your safety.\nWherever work takes you.'} subtitle="Plan your visit. Keep your people close. Make it home." />
    <View style={{ padding: 24, borderRadius: 24, backgroundColor: colors.primary, gap: 14 }}>
      <Text style={{ color: colors.onPrimary, fontSize: 12, fontWeight: '700', letterSpacing: 1.5 }}>A LITTLE PREPARATION. MORE PEACE OF MIND.</Text>
      <Text style={{ color: colors.onPrimary, fontSize: 26, fontWeight: '700', lineHeight: 34 }}>Every visit starts{ '\n' }with a safety plan.</Text>
      <Text style={{ color: colors.onPrimary, lineHeight: 22 }}>Record where you’re going, when you’ll return, and who you want by your side.</Text>
      <Button colors={colors} secondary label="Plan a work visit" onPress={() => router.push('/new-visit')} />
      <View style={{ gap: 4 }}>
        {!preview && <CircleShortcut colors={colors} label="Safety circle" detail="Alerts" icon={{ ios: 'shield.fill', android: 'security', web: 'security' }} onPress={() => router.push('/circle')} />}
        <CircleShortcut colors={colors} label="Trusted circle" detail="Contacts" icon={{ ios: 'person.2.fill', android: 'group', web: 'group' }} onPress={() => router.push('/contacts')} />
      </View>
    </View>
    <View style={{ flexDirection: 'row', gap: 16, marginTop: 20 }}>
      {[{ value: visits.filter(v => v.status !== 'completed').length, label: 'Upcoming & active' }, { value: contacts.length, label: preview ? 'Contact drafts' : 'Trusted contacts' }].map(item => <View key={item.label} style={{ flex: 1, backgroundColor: colors.surface, padding: 20, borderRadius: 20, gap: 8 }}>
        <Text style={{ color: colors.text, fontSize: 28, fontWeight: '700' }}>{item.value}</Text><Note>{item.label}</Note>
      </View>)}
    </View>
    <View style={{ alignSelf: 'flex-start', backgroundColor: colors.secondary, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8, marginTop: 16 }}><Text style={{ color: colors.onSecondary, fontSize: 12, fontWeight: '700' }}>Your people, by your side</Text></View>
    <Section>{active ? (preview ? 'Your active preview visit' : 'Your active visit') : 'Your next visit'}</Section>
    {active || next ? <VisitCard visit={(active || next)!} /> : <Card><Text style={{ color: colors.text, fontSize: 18, fontWeight: '600' }}>A clear plan for the day ahead.</Text><Note>No visits yet. Add a client, destination, and expected return time to get started.</Note></Card>}
    <Section>Before you head out</Section>
    {!preview && <Row colors={colors} title="Safety circle & received alerts" detail="Accept invitations, view shared locations, and acknowledge alerts" onPress={() => router.push('/circle')} />}
    <Row colors={colors} title="Your trusted circle" detail="Choose who may receive safety alerts and location" onPress={() => router.push('/contacts')} />
    <Row colors={colors} title="Your artisan profile" detail="Add your name, trade, and contact details" onPress={() => router.push('/profile')} />
    <View style={{ marginTop: 28, backgroundColor: colors.dangerSurface, borderRadius: 24, padding: 22, gap: 12 }}>
      <Text style={{ color: colors.danger, fontSize: 19, fontWeight: '700' }}>Help should be within reach.</Text>
      <Note>{preview ? 'Explore SOS without notifying anyone.' : 'Record an SOS for your accepted, authorized contacts. Review delivery status; this does not dispatch emergency services.'}</Note>
      <Button colors={colors} secondary label={preview ? 'Open SOS preview' : 'Open SOS'} onPress={() => router.push('/sos')} />
    </View>
  </SafetyScreen>;
}

function CircleShortcut({ colors, label, detail, icon, onPress }: { colors: ReturnType<typeof useAppTheme>['colors']; label: string; detail: string; icon: { ios: 'shield.fill' | 'person.2.fill'; android: 'security' | 'group'; web: 'security' | 'group' }; onPress: () => void }) {
  const linkColor = colors.deepPurple;
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    onPress={onPress}
    style={({ pressed }) => ({
      flex: 1,
      minHeight: 36,
      paddingVertical: 6,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 7,
      borderBottomWidth: 1,
      borderBottomColor: linkColor,
      opacity: pressed ? 0.65 : 1,
    })}
  >
    <SymbolView name={icon} size={18} weight="semibold" tintColor={linkColor} />
    <Text
      numberOfLines={1}
      style={{
        color: linkColor,
        fontSize: 13,
        fontWeight: '700',
        flexShrink: 1,
      }}
    >
      {label}
    </Text>
    <Text style={{ color: colors.onPrimary, fontSize: 11, opacity: 0.76 }}>· {detail}</Text>
    <Text style={{ color: linkColor, fontSize: 18, fontWeight: '700', marginLeft: 'auto' }}>›</Text>
  </Pressable>;
}

export function VisitsScreen() {
  const { visits } = useSafety();
  const { colors } = useAppTheme();
  return <SafetyScreen>
    <Heading colors={colors} title="Your work visits" subtitle="A record of where you’re going and when you expect to be back." />
    <Button colors={colors} label="＋ Plan a visit" onPress={() => router.push('/new-visit')} />
    {!visits.length && <View style={{ marginTop: 24 }}><Card><Text style={{ color: colors.text, fontSize: 20, fontWeight: '600' }}>Your next job, thoughtfully planned.</Text><Note>Your visits will appear here. Start with the client’s details and destination.</Note></Card></View>}
    {(['active', 'planned', 'completed', 'cancelled'] as const).map(status => {
      const items = visits.filter(v => v.status === status);
      return items.length ? <View key={status}><Section>{status === 'active' ? 'In progress' : status === 'planned' ? 'Planned visits' : status === 'completed' ? 'Completed visits' : 'Cancelled visits'}</Section>{items.map(v => <VisitCard key={v.id} visit={v} />)}</View> : null;
    })}
  </SafetyScreen>;
}
