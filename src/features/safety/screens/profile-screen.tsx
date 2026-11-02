import { Text } from '@/shared/ui/typography';
import { enableSafetyNotifications } from '../services/notifications';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useAuth } from '@/providers/auth-provider';
import { useSafety } from '@/providers/safety-provider';
import { useAppearance, type ThemeMode } from '@/providers/appearance-provider';
import { Button, Feedback, Field, Heading } from '@/shared/ui';
import { Note, SafetyScreen, Section, errorMessage } from '../components/safety-ui';

export function ProfileScreen() {
  const { profile, logout } = useAuth();
  const safety = useSafety();
  const { colors, mode, setMode } = useAppearance();
  const [name, setName] = useState(safety.draftProfile?.name ?? profile?.name ?? '');
  const [trade, setTrade] = useState(safety.draftProfile?.trade ?? profile?.trade ?? '');
  const [phone, setPhone] = useState(safety.draftProfile?.phone ?? profile?.phone ?? '');
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  return <SafetyScreen>
    <Heading colors={colors} title="The person behind the craft" subtitle="Your details help your trusted contacts recognize you when it matters." />
    <View style={{ gap: 20 }}>
      <Field colors={colors} label="Full name" value={name} onChangeText={value => { setName(value); setSaved(false); }} maxLength={100} autoCapitalize="words" />
      <Field colors={colors} label="Your trade" value={trade} onChangeText={value => { setTrade(value); setSaved(false); }} placeholder="e.g. Electrician, plumber, technician" maxLength={80} />
      <Field colors={colors} label="Phone number" value={phone} onChangeText={value => { setPhone(value); setSaved(false); }} keyboardType="phone-pad" maxLength={25} />
      <Button colors={colors} label={safety.preview ? 'Save profile draft' : 'Save profile'} busy={busy} onPress={() => {
        setBusy(true); void safety.saveProfile({ name, trade, phone }).then(() => setSaved(true)).catch(issue => setMessage(errorMessage(issue))).finally(() => setBusy(false));
      }} />
      {saved && <Text accessibilityLiveRegion="polite" style={{ color: colors.successText }}>{safety.preview ? 'Profile draft saved for this preview.' : 'Profile saved to your account.'}</Text>}
      <Note>{safety.preview ? 'Profile changes stay in this preview.' : 'Enter your phone number so trusted contacts can reach you.'}</Note>
    </View>
    <Section>Make yourself comfortable</Section><Note>Choose how KaziSafe looks on this device.</Note>
    <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
      {(['light', 'dark', 'system'] as ThemeMode[]).map(option => <Pressable key={option} accessibilityRole="radio" accessibilityState={{ selected: mode === option }} onPress={() => setMode(option)} style={{ flex: 1, borderRadius: 16, paddingVertical: 20, alignItems: 'center', backgroundColor: mode === option ? colors.primary : colors.subtle }}><Text style={{ color: mode === option ? colors.onPrimary : colors.text, fontWeight: '700' }}>{option[0].toUpperCase() + option.slice(1)}</Text></Pressable>)}
    </View>
    {!safety.preview && <View style={{ gap: 14, marginTop: 24 }}>
      <Button colors={colors} secondary label="Enable safety notifications on this device" busy={busy} onPress={() => { setBusy(true); void enableSafetyNotifications().then(setMessage).catch(issue => setMessage(errorMessage(issue))).finally(() => setBusy(false)); }} />
    </View>}
    <Section>Your privacy</Section><Note>{safety.preview ? 'This preview does not collect GPS data or send alerts.' : 'Location sharing requires your permission and is limited to active visits and accepted, authorized contacts.'}</Note>
    <View style={{ marginTop: 28, gap: 16 }}><Button colors={colors} secondary label={safety.preview ? 'Leave preview and clear drafts' : 'Sign out and clear drafts'} busy={busy} onPress={() => {
      setBusy(true);
      void logout().then(() => safety.reset()).catch(issue => setMessage(errorMessage(issue))).finally(() => setBusy(false));
    }} /><Note>{safety.preview ? 'Local drafts are cleared when you leave.' : 'Your account records remain securely on the server. Signing out stops location sharing and revokes this session.'} Appearance is saved on this device.</Note></View>
    <Feedback colors={colors} message={message} onClose={() => setMessage(null)} />
  </SafetyScreen>;
}
