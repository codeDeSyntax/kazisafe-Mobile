import { useState } from 'react';
import { router } from 'expo-router';
import { View } from 'react-native';
import { z } from 'zod';
import { useAuth } from '@/providers/auth-provider';
import { useSafety } from '@/providers/safety-provider';
import { useAppTheme } from '@/shared/theme/use-app-theme';
import { Brand, Button, Feedback, Field, Heading, Screen } from '@/shared/ui';
import { Note, errorMessage } from '@/features/safety/components/safety-ui';
import { register } from '../api/auth-api';

const registration = z.object({
  name: z.string().trim().min(2, 'Enter your full name.'),
  email: z.string().email('Enter a valid email address.'),
  phone: z
    .string()
    .trim()
    .min(7, 'Phone number must have at least 7 digits.')
    .max(30, 'Phone number is too long.')
    .regex(/^[+]?[\d\s\-().]{7,30}$/, 'Enter a valid phone number.'),
  trade: z.string().trim().min(2, 'Enter your trade.'),
  password: z.string().min(12, 'Use at least 12 characters for your password.'),
});
export function RegisterScreen() {
  const { colors } = useAppTheme();
  const { finishSignIn } = useAuth();
  const { enterPreview } = useSafety();
  const [form, setForm] = useState({ name: '', email: '', phone: '', trade: '', password: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit() {
    try { const values = registration.parse(form); setBusy(true); await register(values); setForm({ ...form, password: '' }); await finishSignIn(); }
    catch (issue) { setError(errorMessage(issue)); }
    finally { setBusy(false); }
  }
  return <Screen colors={colors}>
    <Brand colors={colors} /><Heading colors={colors} title="Your craft.\nYour people. Your safety." subtitle="Create your artisan account to begin building your safety circle." />
    <View style={{ gap: 18 }}>
      <Field colors={colors} label="Full name" value={form.name} onChangeText={name => setForm({ ...form, name })} autoCapitalize="words" />
      <Field colors={colors} label="Email address" value={form.email} onChangeText={email => setForm({ ...form, email })} autoCapitalize="none" keyboardType="email-address" />
      <Field colors={colors} label="Phone number" value={form.phone} onChangeText={phone => setForm({ ...form, phone })} keyboardType="phone-pad" placeholder="e.g. 0201234567 or +233201234567" />
      <Field colors={colors} label="Your trade" value={form.trade} onChangeText={trade => setForm({ ...form, trade })} placeholder="e.g. Carpenter" />
      <Field colors={colors} label="Password (12+ characters)" value={form.password} onChangeText={password => setForm({ ...form, password })} secureTextEntry autoComplete="new-password" />
      <Button colors={colors} label="Create account" busy={busy} onPress={() => void submit()} />
      <Note>Create your account with your email, phone number, and a password of at least 12 characters.</Note>
      <Button colors={colors} secondary label="Explore local preview" onPress={enterPreview} />
      <Button colors={colors} secondary label="Already have an account? Sign in" onPress={() => router.replace('/sign-in')} />
    </View>
    <Feedback colors={colors} message={error} onClose={() => setError(null)} />
  </Screen>;
}
