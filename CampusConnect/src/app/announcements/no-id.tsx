import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function MissingAnnouncementIdScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>Announcement Not Found</Text>
      <Text style={styles.message}>No announcement ID was provided.</Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.replace('/announcements')}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Go to Announcements</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F6FA',
    padding: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  message: {
    fontSize: 15,
    color: '#475569',
    textAlign: 'center',
    marginBottom: 18,
  },
  button: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 18,
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
