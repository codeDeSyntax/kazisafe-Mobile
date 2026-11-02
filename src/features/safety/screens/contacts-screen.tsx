import { Text } from '@/shared/ui/typography';
import { useState } from 'react';
import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Switch, View } from 'react-native';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Button, Feedback, Field, Heading } from '@/shared/ui';
import { Card, Note, SafetyScreen, Section, errorMessage } from '../components/safety-ui';

export function ContactsScreen() {
  const { contacts, updatePermission, removeContact, invite, preview } = useSafety();
  const { colors } = useAppTheme();
  const [error, setError] = useState<string | null>(null);
  const [invitations, setInvitations] = useState<Record<string, string>>({});
  const [copiedContactId, setCopiedContactId] = useState<string | null>(null);
  async function copyInvitation(value: string, contactId: string) {
    try {
      await Clipboard.setStringAsync(value);
      setCopiedContactId(contactId);
    } catch (issue) {
      setError(errorMessage(issue));
    }
  }
  return <SafetyScreen>
    <Heading colors={colors} title="Your trusted circle" subtitle="Choose the people you want close, even when work takes you further." />
    <Button colors={colors} label="＋ Add trusted contact" onPress={() => router.push('/add-contact')} />
    <Section>{contacts.length ? (preview ? 'Contact drafts' : 'Your contacts') : 'Start with someone you trust'}</Section>
    {!contacts.length && <Card><Text style={{ color: colors.text, fontSize: 19, fontWeight: '600' }}>A familiar name. A little reassurance.</Text><Note>Add a family member, friend, or colleague. {preview ? 'Invitations are not sent from preview.' : 'Share a private invitation code so your contact can accept and choose their own permissions.'}</Note></Card>}
    {contacts.map(contact => <Card key={contact.id}>
      <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 21, fontWeight: '700' }}>{contact.name}</Text><Note>{contact.relationship} · {contact.phone}</Note><Note>{preview ? 'Local draft · not invited' : contact.acceptedAt ? 'Invitation accepted · permissions require both parties’ consent' : 'Awaiting invitation acceptance'}</Note>
      {!preview && <Button colors={colors} secondary label="Create invitation code" onPress={async () => { try { const invitation = await invite(contact.id); setInvitations(current => ({ ...current, [contact.id]: invitation })); } catch (issue) { setError(errorMessage(issue)); } }} />}
      {invitations[contact.id] && <View style={{ gap: 10, marginTop: 10 }}>
        <Text selectable style={{ color: colors.text, fontWeight: '600' }}>{invitations[contact.id]}</Text>
        <Button colors={colors} label={copiedContactId === contact.id ? 'Invitation code copied' : 'Copy invitation code'} onPress={() => copyInvitation(invitations[contact.id]!, contact.id)} />
      </View>}
      {(['receiveAlerts', 'shareLocation'] as const).map(key => <View key={key} style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Text style={{ color: colors.text, flex: 1 }}>{key === 'receiveAlerts' ? 'Allow safety alerts' : 'Allow visit location'}</Text><Switch accessibilityLabel={(key === 'receiveAlerts' ? 'Allow safety alerts for ' : 'Allow location for ') + contact.name} value={contact[key]} onValueChange={value => { void updatePermission(contact.id, key, value).catch(issue => setError(errorMessage(issue))); }} trackColor={{ true: colors.primary }} /></View>)}
      <Button colors={colors} secondary label={preview ? 'Remove contact draft' : 'Remove and revoke contact'} onPress={async () => { try { await removeContact(contact.id); } catch (issue) { setError(errorMessage(issue)); } }} />
    </Card>)}
    <Note>Permissions are independent and off by default. Adding a contact does not automatically select them for every visit. {preview ? 'No information is transmitted in this preview.' : 'Revoking a permission stops future access and pending dispatches. An alert already accepted by a provider cannot be recalled.'}</Note>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </SafetyScreen>;
}
export function AddContactScreen() {
  const { addContact, preview } = useSafety();
  const { colors } = useAppTheme();
  const [name, setName] = useState('');
  const [invitation, setInvitation] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState('');
  const [relationship, setRelationship] = useState('');
  const [receiveAlerts, setReceiveAlerts] = useState(false);
  const [shareLocation, setShareLocation] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return <SafetyScreen back>
    <Heading colors={colors} title="Someone in your corner" subtitle="Add a person you trust and choose what you’re comfortable sharing." />
    {!!invitation && <Card><Text style={{ color: colors.text, fontWeight: '700' }}>Contact saved. Copy this invitation code and send it privately.</Text><Text selectable style={{ color: colors.text }}>{invitation}</Text><Button colors={colors} label={copied ? 'Invitation code copied' : 'Copy invitation code'} onPress={async () => { try { await Clipboard.setStringAsync(invitation); setCopied(true); } catch (issue) { setError(errorMessage(issue)); } }} /><Button colors={colors} secondary label="Done" onPress={() => router.back()} /></Card>}
    <View style={{ gap: 20 }}>
      <Field colors={colors} label="Full name" value={name} onChangeText={setName} autoCapitalize="words" maxLength={100} />
      <Field colors={colors} label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" maxLength={25} />
      <Field colors={colors} label="Relationship" value={relationship} onChangeText={setRelationship} placeholder="e.g. Sister, friend, colleague" maxLength={60} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: colors.text, flex: 1 }}>Allow safety alerts</Text><Switch accessibilityLabel="Allow safety alerts" value={receiveAlerts} onValueChange={setReceiveAlerts} trackColor={{ true: colors.primary }} /></View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}><Text style={{ color: colors.text, flex: 1 }}>Allow location during visits</Text><Switch accessibilityLabel="Allow location during visits" value={shareLocation} onValueChange={setShareLocation} trackColor={{ true: colors.primary }} /></View>
      <Note>{preview ? 'Nothing is sent from preview.' : 'After saving, share the private invitation code with this person. They must sign in, accept, and choose their own permissions. Codes expire after 7 days.'}</Note>
      <Button colors={colors} label={preview ? 'Save contact draft' : 'Save contact'} busy={busy} disabled={!!invitation} onPress={() => {
        setBusy(true); void addContact({ name, phone, relationship, receiveAlerts, shareLocation }).then(code => { if (code) setInvitation(code); else router.back(); }).catch(issue => setError(errorMessage(issue))).finally(() => setBusy(false));
      }} />
    </View>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </SafetyScreen>;
}
