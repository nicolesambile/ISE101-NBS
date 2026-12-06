import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import ActionButton from '@/components/ActionButton';
import { useAuth } from '@/context/AuthContext';
import { logout } from '@/services/authService';

export default function ProfileScreen() {
  const { session } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState('');

  const handleLogout = async () => {
    setLoggingOut(true);
    setError('');

    try {
      await logout();
    } catch {
      setError('Unable to sign out. Please try again.');
    } finally {
      setLoggingOut(false);
    }
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Student Profile</Text>
        <Text style={styles.welcome}>Welcome to CampusConnect!</Text>
        <Text style={styles.subtitle}>
          Your student profile is ready. Stay connected with campus news and
          announcements.
        </Text>
        <Text style={styles.accountLabel}>Signed in as</Text>
        <Text style={styles.accountValue}>
          {session?.user.email ?? session?.user.id}
        </Text>
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        <Pressable
          accessibilityRole="button"
          disabled={loggingOut}
          onPress={() => void handleLogout()}
          style={({ pressed }) => [
            styles.logoutButton,
            pressed && styles.pressed,
            loggingOut && styles.disabled,
          ]}
        >
          {loggingOut ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.logoutButtonText}>Log Out</Text>
          )}
        </Pressable>
      </View>
      <View style={styles.action}>
        <ActionButton title="Back" onPress={handleBack} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FA',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDE7F3',
    padding: 20,
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 12,
  },
  welcome: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: '#526070',
    textAlign: 'center',
    lineHeight: 20,
  },
  accountLabel: {
    marginTop: 16,
    color: '#526070',
    fontSize: 13,
  },
  accountValue: {
    marginTop: 4,
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
  },
  logoutButton: {
    width: '100%',
    minHeight: 44,
    marginTop: 18,
    borderRadius: 10,
    backgroundColor: '#B91C1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  errorText: {
    marginTop: 12,
    color: '#B91C1C',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.65,
  },
  action: {
    width: '100%',
    maxWidth: 420,
  },
});
