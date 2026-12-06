import { Redirect } from 'expo-router';

import { useAuth } from '@/context/AuthContext';

export default function IndexRoute() {
  const { session } = useAuth();

  return session ? (
    <Redirect href="/(tabs)" />
  ) : (
    <Redirect href="/(auth)/login" />
  );
}
