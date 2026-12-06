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
import { useAuth } from '@/context/AuthContext';

export default function TasksScreen() {
  const { session } = useAuth();
  const [tasks, setTasks] = useState<CampusTaskRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [taskTitle, setTaskTitle] = useState('');

  const showError = useCallback((operationError: unknown) => {
    setError(
      operationError instanceof Error
        ? operationError.message
        : 'The operation could not be completed.',
    );
  }, []);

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
  }, [showError]);

  useEffect(() => {
    if (session) {
      // Initial task loading follows successful session restoration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void refreshTasks();
    }
  }, [refreshTasks, session]);

  const handleCreate = async () => {
    setLoading(true);
    setError('');
    setMessage('');

    try {
      await createTask(taskTitle);
      setTaskTitle('');
      await refreshTasks();
      setMessage('Task created successfully.');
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
      await refreshTasks();
      setMessage('Task updated successfully.');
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
      await refreshTasks();
      setMessage('Task deleted successfully.');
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

  if (!session) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.statusText}>Opening your protected tasks...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.taskHeader}>
        <Text style={styles.heading}>My Campus Tasks</Text>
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
  heading: {
    flex: 1,
    fontSize: 24,
    fontWeight: '800',
    color: '#111827',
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
  taskHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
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
