import { Link } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { login, register } from '@/services/authService';

type AuthFormProps = {
  mode: 'login' | 'register';
  configurationError?: string | null;
};

function getSafeError(error: unknown, mode: AuthFormProps['mode']) {
  const message = error instanceof Error ? error.message.toLowerCase() : '';

  if (message.includes('invalid login credentials')) {
    return 'Email or password is incorrect.';
  }
  if (message.includes('already registered')) {
    return 'An account with this email already exists. Try signing in.';
  }
  if (message.includes('email not confirmed')) {
    return 'Confirm your email before signing in.';
  }
  if (
    message.includes('failed to fetch') ||
    message.includes('network') ||
    message.includes('could not resolve')
  ) {
    return 'Cannot reach Supabase. Check the project URL and internet connection.';
  }

  return mode === 'login'
    ? 'Unable to sign in. Check your details and try again.'
    : 'Unable to create the account. Check your details and try again.';
}

export default function AuthForm({ mode, configurationError }: AuthFormProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const isRegister = mode === 'register';

  const handleSubmit = async () => {
    setError('');
    setMessage('');

    if (configurationError) {
      setError(configurationError);
      return;
    }

    if (!email.trim() || !password) {
      setError('Enter both your email and password.');
      return;
    }

    setLoading(true);
    try {
      if (isRegister) {
        const { session } = await register(email, password);
        setMessage(
          session
            ? 'Account created successfully.'
            : 'Account created. Check your email to confirm your account before signing in.',
        );
        setPassword('');
      } else {
        await login(email, password);
        setMessage('Signed in successfully.');
        setPassword('');
      }
    } catch (requestError) {
      setError(getSafeError(requestError, mode));
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.heading}>
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </Text>
        <Text style={styles.subtitle}>
          {isRegister
            ? 'Register to connect with your campus.'
            : 'Sign in to continue to CampusConnect.'}
        </Text>

        {configurationError ? (
          <Text style={styles.errorText}>{configurationError}</Text>
        ) : null}

        <Text style={styles.label}>Email</Text>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          placeholder="student@example.test"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          value={password}
          onChangeText={setPassword}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          secureTextEntry
          placeholder="Enter your password"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}
        {message ? <Text style={styles.successText}>{message}</Text> : null}

        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => void handleSubmit()}
          style={({ pressed }) => [
            styles.primaryButton,
            pressed && styles.pressed,
            loading && styles.disabled,
          ]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryButtonText}>
              {isRegister ? 'Register' : 'Login'}
            </Text>
          )}
        </Pressable>

        <View style={styles.linkRow}>
          <Text style={styles.linkPrompt}>
            {isRegister ? 'Already have an account? ' : "Don't have an account? "}
          </Text>
          <Link
            href={isRegister ? '/(auth)/login' : '/(auth)/register'}
            style={styles.link}
          >
            {isRegister ? 'Login' : 'Register'}
          </Link>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FA',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDE7F3',
  },
  heading: {
    fontSize: 26,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    marginTop: 6,
    marginBottom: 20,
    color: '#475569',
    fontSize: 14,
    lineHeight: 20,
  },
  label: {
    marginBottom: 6,
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '700',
  },
  input: {
    minHeight: 48,
    marginBottom: 14,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    color: '#111827',
    backgroundColor: '#FFFFFF',
  },
  primaryButton: {
    minHeight: 46,
    marginTop: 4,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  linkRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  linkPrompt: {
    color: '#475569',
    fontSize: 14,
  },
  link: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '700',
  },
  errorText: {
    marginBottom: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
    color: '#B91C1C',
    fontSize: 14,
  },
  successText: {
    marginBottom: 12,
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#DCFCE7',
    color: '#166534',
    fontSize: 14,
  },
  pressed: {
    opacity: 0.8,
  },
  disabled: {
    opacity: 0.65,
  },
});
