import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import ActionButton from '@/components/ActionButton';
import { useAnnouncementContext } from '@/context/AnnouncementContext';

type FormErrors = {
  title?: string;
  description?: string;
};

export default function AnnouncementSubmitScreen() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [message, setMessage] = useState('');
  const { submittedCount, recordSubmission } = useAnnouncementContext();

  useEffect(() => {
    console.log('Announcement form mounted');

    return () => {
      console.log('Announcement form unmounted');
    };
  }, []);

  const validate = () => {
    const nextErrors: FormErrors = {};
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();

    if (!trimmedTitle) {
      nextErrors.title = 'Enter an announcement title.';
    }

    if (!trimmedDescription) {
      nextErrors.description = 'Enter a description.';
    } else if (trimmedDescription.length < 10) {
      nextErrors.description = 'Use at least 10 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) {
      setMessage('Please correct the highlighted fields.');
      return;
    }

    setMessage('Announcement draft submitted successfully.');
    recordSubmission();
  };

  const handleReset = () => {
    setTitle('');
    setDescription('');
    setErrors({});
    setMessage('');
  };

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/announcements');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.scrollContainer}
      >
        <View style={styles.card}>
          <Text style={styles.heading}>Submit Announcement Draft</Text>
          <Text style={styles.submittedCounter}>
            Submitted Announcement Drafts: {submittedCount}
          </Text>

          <Text style={styles.label}>Announcement Title</Text>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Enter announcement title"
            placeholderTextColor="#94A3B8"
            style={[styles.input, errors.title && styles.inputError]}
          />
          {errors.title ? <Text style={styles.errorText}>{errors.title}</Text> : null}

          <Text style={styles.label}>Announcement Description</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="Enter announcement description"
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            style={[
              styles.input,
              styles.descriptionInput,
              errors.description && styles.inputError,
            ]}
          />
          {errors.description ? (
            <Text style={styles.errorText}>{errors.description}</Text>
          ) : null}

          {message ? (
            <Text
              accessibilityLiveRegion="polite"
              style={[
                styles.feedback,
                message === 'Announcement draft submitted successfully.' &&
                  styles.successFeedback,
              ]}
            >
              {message}
            </Text>
          ) : null}

          <View style={styles.actions}>
            <ActionButton title="Submit Announcement" onPress={handleSubmit} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reset"
              onPress={handleReset}
              style={({ pressed }) => [
                styles.resetButton,
                pressed && styles.resetButtonPressed,
              ]}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={handleBack}
              style={({ pressed }) => [
                styles.backButton,
                pressed && styles.backButtonPressed,
              ]}
            >
              <Text style={styles.backButtonText}>Back</Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FA',
  },
  scrollContainer: {
    flexGrow: 1,
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DDE7F3',
    padding: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
    marginBottom: 8,
  },
  submittedCounter: {
    fontSize: 15,
    fontWeight: '600',
    color: '#2563EB',
    marginBottom: 20,
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  input: {
    width: '100%',
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    color: '#111827',
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 4,
  },
  descriptionInput: {
    minHeight: 130,
  },
  inputError: {
    borderColor: '#DC2626',
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 12,
  },
  feedback: {
    color: '#B91C1C',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  successFeedback: {
    color: '#166534',
    backgroundColor: '#DCFCE7',
  },
  actions: {
    gap: 10,
  },
  resetButton: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonPressed: {
    backgroundColor: '#E2E8F0',
  },
  resetButtonText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '700',
  },
  backButton: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonPressed: {
    opacity: 0.6,
  },
  backButtonText: {
    color: '#2563EB',
    fontSize: 14,
    fontWeight: '700',
  },
});
