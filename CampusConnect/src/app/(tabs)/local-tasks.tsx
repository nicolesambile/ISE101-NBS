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

import { initializeLocalDatabase } from '@/db/localDatabase';
import {
  addLocalTask,
  getLocalTasks,
  removeLocalTask,
  setLocalTaskComplete,
  type LocalTask,
} from '@/db/localTaskService';

export default function LocalTasksScreen() {
  const [tasks, setTasks] = useState<LocalTask[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadTasks = useCallback(async (activeRef?: { current: boolean }) => {
    setLoading(true);
    setError('');

    try {
      await initializeLocalDatabase();
      const records = await getLocalTasks();
      if (!activeRef || activeRef.current) {
        setTasks(records);
      }
    } catch (operationError) {
      if (!activeRef || activeRef.current) {
        setError(
          operationError instanceof Error
            ? operationError.message
            : 'Unable to load local tasks.',
        );
      }
    } finally {
      if (!activeRef || activeRef.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const activeRef = { current: true };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Database loading is the screen's mount behavior.
    void loadTasks(activeRef);

    return () => {
      activeRef.current = false;
    };
  }, [loadTasks]);

  const handleAdd = async () => {
    setError('');
    setMessage('');

    if (!title.trim()) {
      setError('Enter a task title.');
      return;
    }

    setSaving(true);
    try {
      await addLocalTask(title);
      setTitle('');
      await loadTasks();
      setMessage('Local task added successfully.');
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to add the local task.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCompletion = async (task: LocalTask, complete: boolean) => {
    setError('');
    setMessage('');
    try {
      await setLocalTaskComplete(task.id, complete);
      await loadTasks();
      setMessage(
        complete
          ? 'Local task marked complete.'
          : 'Local task marked incomplete.',
      );
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to update the local task.',
      );
    }
  };

  const handleDelete = async (task: LocalTask) => {
    setError('');
    setMessage('');
    try {
      await removeLocalTask(task.id);
      await loadTasks();
      setMessage('Local task deleted successfully.');
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to delete the local task.',
      );
    }
  };

  const renderTask = ({ item }: { item: LocalTask }) => (
    <View style={styles.taskCard}>
      <Text style={[styles.taskTitle, item.is_complete === 1 && styles.completed]}>
        {item.title}
      </Text>
      <Text style={styles.status}>
        {item.is_complete === 1 ? 'Complete' : 'Incomplete'}
      </Text>

      <View style={styles.taskActions}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            item.is_complete === 1
              ? `Mark ${item.title} incomplete`
              : `Mark ${item.title} complete`
          }
          onPress={() =>
            void handleCompletion(item, item.is_complete !== 1)
          }
          style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
        >
          <Text style={styles.primaryActionText}>
            {item.is_complete === 1 ? 'Mark Incomplete' : 'Mark Complete'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete ${item.title}`}
          onPress={() => void handleDelete(item)}
          style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}
        >
          <Text style={styles.deleteActionText}>Delete</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Local Tasks</Text>
      <Text style={styles.subtitle}>Local Tasks (stored on this device)</Text>

      <View style={styles.createRow}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Enter a local task title"
          placeholderTextColor="#94A3B8"
          style={styles.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add Local Task"
          disabled={saving}
          onPress={() => void handleAdd()}
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.pressed,
            saving && styles.disabled,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.addButtonText}>Add Local Task</Text>
          )}
        </Pressable>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {message ? <Text style={styles.successText}>{message}</Text> : null}

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color="#2563EB" />
          <Text style={styles.statusText}>Loading local tasks...</Text>
        </View>
      ) : tasks.length === 0 ? (
        <View style={styles.centered}>
          <Text style={styles.statusText}>No local tasks yet. Add your first task.</Text>
        </View>
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={item => item.id.toString()}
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
  heading: {
    color: '#111827',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: '#475569',
    fontSize: 14,
    marginTop: 4,
    marginBottom: 16,
  },
  createRow: {
    gap: 8,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    color: '#111827',
    paddingHorizontal: 12,
  },
  addButton: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    color: '#475569',
    fontSize: 15,
    textAlign: 'center',
  },
  errorText: {
    color: '#B91C1C',
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
  },
  successText: {
    color: '#166534',
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: 10,
    marginTop: 12,
  },
  list: {
    paddingTop: 12,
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
  taskTitle: {
    color: '#1F2937',
    fontSize: 16,
    fontWeight: '700',
  },
  completed: {
    color: '#64748B',
    textDecorationLine: 'line-through',
  },
  status: {
    color: '#475569',
    marginTop: 4,
  },
  taskActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  primaryAction: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  deleteAction: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteActionText: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.75,
  },
  disabled: {
    opacity: 0.65,
  },
});
