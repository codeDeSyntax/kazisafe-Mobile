import { Text } from '@/shared/ui/typography';
import { router } from 'expo-router';
import { useSafety } from '@/providers/safety-provider';
import { useState } from 'react';
import { View } from 'react-native';
import type { MfaChallenge } from '@/shared/api/contracts';
import { ApiError } from '@/shared/api/http';
import { Brand, Button, Feedback, Field, Heading, Screen } from '@/shared/ui';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { useAuth } from '@/providers/auth-provider';
import { completeMfa, signIn } from '../api/auth-api';

export default function SignInScreen() {
  const { colors } = useAppTheme();
  const auth = useAuth();
  const { enterPreview } = useSafety();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [challenge, setChallenge] = useState<MfaChallenge | null>(null);
  const [factor, setFactor] = useState<'totp' | 'recovery_code' | 'sms'>('totp');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit() {
    setBusy(true);
    try {
      if (challenge) await completeMfa(challenge.mfa_ticket, factor, code);
      else {
        const mfa = await signIn(identifier, password);
        setPassword('');
        if (mfa) {
          setChallenge(mfa);
          const supported = mfa.available_factors.find(item => ['totp','recovery_code','sms'].includes(item));
          if (supported) setFactor(supported as typeof factor);
          else setError('Use the web app to manage your sign-in factors. This app currently supports authenticator, SMS, and recovery codes.');
          return;
        }
      }
      await auth.finishSignIn();
    } catch (issue) { setError(issue instanceof ApiError ? issue.message : 'We couldn’t sign you in. Check your connection and try again.'); }
    finally { setBusy(false); }
  }
  return <Screen colors={colors}>
    <Brand colors={colors} />
    <View style={{ paddingTop: 40, flex: 1, justifyContent: 'center' }}>
      <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 2 }}>YOUR CRAFT. YOUR PEOPLE. YOUR SAFETY.</Text>
      <Heading colors={colors} title={challenge ? 'One more step.' : 'A safer day.\nWherever you work.'} subtitle={challenge ? 'Enter a code to finish signing in securely.' : 'Plan your work visits and build a circle of people you trust.'} />
      <View style={{ gap: 20 }}>
        {challenge ? <>
          {challenge.available_factors.filter(item => ['totp','recovery_code','sms'].includes(item)).map(item => <Button key={item} colors={colors} secondary={item !== factor} label={item === 'totp' ? 'Authenticator' : item === 'sms' ? 'SMS' : 'Recovery code'} onPress={() => setFactor(item as typeof factor)} />)}
          <Field colors={colors} label="Verification code" value={code} onChangeText={setCode} autoCapitalize="none" autoComplete="one-time-code" />
        </> : <>
          <Field colors={colors} label="Email or phone" value={identifier} onChangeText={setIdentifier} autoCapitalize="none" autoComplete="username" textContentType="username" />
          <Field colors={colors} label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={() => void submit()} />
        </>}
        <Button colors={colors} label={challenge ? 'Verify and continue' : 'Sign in'} busy={busy} disabled={challenge ? !code.trim() : !identifier.trim() || !password} onPress={() => void submit()} />
        {challenge && <Button colors={colors} secondary label="Back to sign in" onPress={() => { setChallenge(null); setCode(''); }} />}
      </View>
    </View>
    <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 19, marginTop: 40 }}>For artisans on the move. Sign in with your email or phone and password. You can explore local preview without an account.</Text>
    <View style={{ gap: 12, marginTop: 20 }}>
      <Button colors={colors} secondary label="Create an artisan account" onPress={() => router.push('/register')} />
      <Button colors={colors} secondary label="Explore local preview" onPress={enterPreview} />
    </View>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </Screen>;
}
