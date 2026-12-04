import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
  type CampusTaskRecord,
} from '@/data/tasks';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export default function TasksScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tasks, setTasks] = useState<CampusTaskRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [taskTitle, setTaskTitle] = useState('');

  const showError = (operationError: unknown) => {
    setError(
      operationError instanceof Error
        ? operationError.message
        : 'The operation could not be completed.',
    );
  };

  const refreshTasks = useCallback(async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const records = await listTasks();
      setTasks(records);
    } catch (operationError) {
      showError(operationError);
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const syncSession = async () => {
      if (!isSupabaseConfigured) {
        if (mounted) {
          setSignedIn(false);
          setAuthLoading(false);
          setError(
            'Supabase is not configured. Add the project URL and publishable key to .env.',
          );
        }
        return;
      }

      try {
        const { data, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) {
          throw sessionError;
        }
        if (mounted) {
          setSignedIn(Boolean(data.session));
          if (data.session) {
            void refreshTasks();
          }
        }
      } catch (operationError) {
        if (mounted) {
          showError(operationError);
        }
      } finally {
        if (mounted) {
          setAuthLoading(false);
        }
      }
    };

    void syncSession();

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) {
        return;
      }
      setSignedIn(Boolean(session));
      if (session) {
        void refreshTasks();
      } else {
        setTasks([]);
      }
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, [refreshTasks]);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setError('');
    setMessage('');

    try {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured.');
      }
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        throw signInError;
      }
      setMessage('Signed in successfully.');
      setPassword('');
    } catch (operationError) {
      showError(operationError);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignUp = async () => {
    setAuthLoading(true);
    setError('');
    setMessage('');

    try {
      if (!isSupabaseConfigured) {
        throw new Error('Supabase is not configured.');
      }
      const { error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });
      if (signUpError) {
        throw signUpError;
      }
      setMessage('Account created. Check email confirmation if required.');
      setPassword('');
    } catch (operationError) {
      showError(operationError);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    setError('');
    setMessage('');
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      showError(signOutError);
      return;
    }
    setTasks([]);
    setMessage('Signed out.');
  };

  const handleCreate = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await createTask(taskTitle);
      setTaskTitle('');
      setMessage('Task created successfully.');
      await refreshTasks();
    } catch (operationError) {
      showError(operationError);
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (task: CampusTaskRecord) => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await updateTask(task.id, !task.is_complete);
      setMessage('Task updated successfully.');
      await refreshTasks();
    } catch (operationError) {
      showError(operationError);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (task: CampusTaskRecord) => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await deleteTask(task.id);
      setMessage('Task deleted successfully.');
      await refreshTasks();
    } catch (operationError) {
      showError(operationError);
    } finally {
      setLoading(false);
    }
  };

  const renderTask = ({ item }: { item: CampusTaskRecord }) => (
    <View style={styles.taskCard}>
      <View style={styles.taskContent}>
        <Text style={[styles.taskTitle, item.is_complete && styles.completed]}>
          {item.title}
        </Text>
        <Text style={styles.taskStatus}>
          {item.is_complete ? 'Completed' : 'Pending'}
        </Text>
      </View>
      <View style={styles.taskActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            item.is_complete ? `Mark ${item.title} incomplete` : `Mark ${item.title} complete`
          }
          onPress={() => void handleToggle(item)}
          style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
        >
          <Text style={styles.actionButtonText}>
            {item.is_complete ? 'Incomplete' : 'Complete'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.title}`}
          onPress={() => void handleDelete(item)}
          style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
        >
          <Text style={styles.deleteButtonText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );

  if (authLoading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.statusText}>Checking authentication...</Text>
      </View>
    );
  }

  if (!signedIn) {
    return (
      <View style={styles.container}>
        <View style={styles.authCard}>
          <Text style={styles.heading}>Campus Tasks</Text>
          <Text style={styles.subtitle}>Sign in to manage your protected tasks.</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="student@example.test"
            style={styles.input}
          />
          <Text style={styles.label}>Password</Text>
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="Your password"
            style={styles.input}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          {message ? <Text style={styles.successText}>{message}</Text> : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => void handleSignIn()}
            style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.primaryButtonText}>Sign In</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={() => void handleSignUp()}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
          >
            <Text style={styles.secondaryButtonText}>Create Account</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.taskHeader}>
        <Text style={styles.heading}>My Campus Tasks</Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleSignOut()}
          style={({ pressed }) => [styles.signOutButton, pressed && styles.pressed]}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </View>

      <View style={styles.createRow}>
        <TextInput
          value={taskTitle}
          onChangeText={setTaskTitle}
          placeholder="Enter a task title"
          style={[styles.input, styles.taskInput]}
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => void handleCreate()}
          style={({ pressed }) => [styles.primaryButton, styles.addButton, pressed && styles.pressed]}
        >
          <Text style={styles.primaryButtonText}>Add</Text>
        </Pressable>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {message ? <Text style={styles.successText}>{message}</Text> : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.statusText}>Loading tasks...</Text>
        </View>
      ) : tasks.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.statusText}>No tasks are available.</Text>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={item => item.id}
          renderItem={renderTask}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F6FA',
    padding: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authCard: {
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
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
  },
  subtitle: {
    color: '#475569',
    fontSize: 14,
    marginTop: 8,
    marginBottom: 16,
  },
  label: {
    color: '#1F2937',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    color: '#111827',
    paddingHorizontal: 12,
    marginBottom: 12,
  },
  primaryButton: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  secondaryButton: {
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#334155',
    fontWeight: '700',
  },
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  signOutButton: {
    minHeight: 44,
    justifyContent: 'center',
  },
  signOutText: {
    color: '#2563EB',
    fontWeight: '700',
  },
  createRow: {
    flexDirection: 'row',
    gap: 8,
  },
  taskInput: {
    flex: 1,
  },
  addButton: {
    width: 72,
  },
  list: {
    paddingBottom: 24,
  },
  taskCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DDE7F3',
    padding: 16,
    marginBottom: 12,
  },
  taskContent: {
    marginBottom: 12,
  },
  taskTitle: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  completed: {
    textDecorationLine: 'line-through',
    color: '#64748B',
  },
  taskStatus: {
    color: '#475569',
    marginTop: 4,
  },
  taskActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  deleteButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  statusText: {
    marginTop: 10,
    color: '#475569',
  },
  errorText: {
    color: '#B91C1C',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  successText: {
    color: '#166534',
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  pressed: {
    opacity: 0.75,
  },
});
