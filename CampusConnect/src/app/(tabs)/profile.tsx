import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import ActionButton from '@/components/ActionButton';

export default function ProfileScreen() {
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
  action: {
    width: '100%',
    maxWidth: 420,
  },
});
