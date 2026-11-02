import { Redirect } from 'expo-router';
import { useAuth } from '@/providers/auth-provider';
import { useSafety } from '@/providers/safety-provider';
export default function EntryScreen() {
  const { profile } = useAuth();
  const { preview } = useSafety();
  return <Redirect href={profile || preview ? '/home' : '/sign-in'} />;
}
