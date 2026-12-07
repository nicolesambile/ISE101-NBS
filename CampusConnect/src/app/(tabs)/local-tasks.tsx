import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useNetworkState } from 'expo-network';

import { syncLocalTasks } from '@/data/offlineTaskSync';
import { initializeLocalDatabase } from '@/db/localDatabase';
import {
  addLocalTask,
  assignUnownedLocalTasks,
  getLocalTasks,
  getTasksToSync,
  getUnassignedLocalTaskCount,
  removeLocalTask,
  setLocalTaskComplete,
  updateLocalTaskTitle,
  type LocalTask,
} from '@/db/localTaskService';
import { useAuth } from '@/context/AuthContext';

export default function LocalTasksScreen() {
  const { session } = useAuth();
  const networkState = useNetworkState();
  const ownerId = session?.user.id;
  const [tasks, setTasks] = useState<LocalTask[]>([]);
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [unassignedCount, setUnassignedCount] = useState(0);
  const [editingTaskId, setEditingTaskId] = useState<number | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [confirmLegacyAssignment, setConfirmLegacyAssignment] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const operationLock = useRef(false);
  const isOffline =
    networkState.isConnected === false ||
    networkState.isInternetReachable === false;

  const loadTasks = useCallback(
    async (activeRef?: { current: boolean }) => {
      if (!ownerId) {
        setTasks([]);
        setPendingCount(0);
        setUnassignedCount(0);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError('');

      try {
        await initializeLocalDatabase();
        const [records, queued, unassigned] = await Promise.all([
          getLocalTasks(ownerId),
          getTasksToSync(ownerId),
          getUnassignedLocalTaskCount(),
        ]);
        if (!activeRef || activeRef.current) {
          setTasks(records);
          setPendingCount(queued.length);
          setUnassignedCount(unassigned);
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
    },
    [ownerId],
  );

  useEffect(() => {
    const activeRef = { current: true };
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Load persistent local records when the account-scoped screen opens.
    void loadTasks(activeRef);

    return () => {
      activeRef.current = false;
    };
  }, [loadTasks]);

  const handleAdd = async () => {
    if (!ownerId) {
      setError('Sign in before creating account-specific local tasks.');
      return;
    }

    setError('');
    setMessage('');
    if (!title.trim()) {
      setError('Enter a task title.');
      return;
    }
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;
    setSaving(true);
    try {
      await initializeLocalDatabase();
      await addLocalTask(title, ownerId);
      setTitle('');
      await loadTasks();
      setMessage('Local task saved on this device. Pending Sync.');
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to add the local task.',
      );
    } finally {
      operationLock.current = false;
      setSaving(false);
    }
  };

  const handleSaveEdit = async (task: LocalTask) => {
    if (!ownerId) {
      return;
    }
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;
    setSaving(true);
    setError('');
    try {
      await updateLocalTaskTitle(task.id, ownerId, editingTitle);
      setEditingTaskId(null);
      setEditingTitle('');
      await loadTasks();
      setMessage('Local task updated. Pending Sync.');
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to update the local task.',
      );
    } finally {
      operationLock.current = false;
      setSaving(false);
    }
  };

  const handleCompletion = async (task: LocalTask, complete: boolean) => {
    if (!ownerId) {
      return;
    }
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;
    setSaving(true);
    setError('');
    try {
      await setLocalTaskComplete(task.id, ownerId, complete);
      await loadTasks();
      setMessage(
        complete
          ? 'Local task marked complete. Pending Sync.'
          : 'Local task marked incomplete. Pending Sync.',
      );
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to update the local task.',
      );
    } finally {
      operationLock.current = false;
      setSaving(false);
    }
  };

  const handleDelete = async (task: LocalTask) => {
    if (!ownerId) {
      return;
    }
    if (operationLock.current) {
      return;
    }

    operationLock.current = true;
    setSaving(true);
    setError('');
    try {
      await removeLocalTask(task.id, ownerId);
      await loadTasks();
      setMessage('Local task removed from this device. Its cloud deletion is queued for sync.');
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to delete the local task.',
      );
    } finally {
      operationLock.current = false;
      setSaving(false);
    }
  };

  const handleAssignLegacy = async () => {
    if (!ownerId) {
      return;
    }

    if (operationLock.current) {
      return;
    }
    operationLock.current = true;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const count = await assignUnownedLocalTasks(ownerId);
      setConfirmLegacyAssignment(false);
      await loadTasks();
      setMessage(
        `${count} older local task${count === 1 ? '' : 's'} assigned to this account and queued for sync.`,
      );
    } catch (operationError) {
      setError(
        operationError instanceof Error
          ? operationError.message
          : 'Unable to assign the older local tasks.',
      );
    } finally {
      operationLock.current = false;
      setSaving(false);
    }
  };

  const handleSync = async () => {
    if (operationLock.current) {
      return;
    }
    if (!ownerId) {
      setError('Sign in before synchronizing local tasks.');
      return;
    }
    if (isOffline) {
      setError('Device is offline. Local tasks are safe; reconnect and try Sync Now.');
      return;
    }

    operationLock.current = true;
    setSyncing(true);
    setError('');
    setMessage('');
    try {
      const summary = await syncLocalTasks(ownerId);
      await loadTasks();

      if (summary.failedCount > 0) {
        setError(
          `${summary.failedCount} task${summary.failedCount === 1 ? '' : 's'} could not sync. Local data was kept; press Sync Now to retry.`,
        );
      } else {
        setMessage(
          summary.syncedCount === 0 && summary.deletedCount === 0
            ? 'Everything is already synchronized.'
            : `Sync complete: ${summary.syncedCount} uploaded, ${summary.deletedCount} deletion${summary.deletedCount === 1 ? '' : 's'} processed.`,
        );
      }
    } catch (syncError) {
      setError(
        syncError instanceof Error
          ? syncError.message
          : 'Unable to sync. Local tasks are safe; try again later.',
      );
    } finally {
      operationLock.current = false;
      setSyncing(false);
    }
  };

  const networkLabel =
    isOffline
      ? 'Offline'
      : networkState.isConnected === true
        ? 'Online (Supabase may still be unreachable)'
        : 'Checking network…';

  const renderTask = ({ item }: { item: LocalTask }) => {
    const statusLabel =
      item.sync_status === 'synced'
        ? 'Synced'
        : item.sync_status === 'failed'
          ? 'Sync Failed'
          : 'Pending Sync';

    return (
      <View style={styles.taskCard}>
        {editingTaskId === item.id ? (
          <TextInput
            value={editingTitle}
            onChangeText={setEditingTitle}
            placeholder="Edit task title"
            placeholderTextColor="#94A3B8"
            style={styles.input}
          />
        ) : (
          <Text style={[styles.taskTitle, item.is_complete === 1 && styles.completed]}>
            {item.title}
          </Text>
        )}

        <View style={styles.statusRow}>
          <Text style={styles.status}>
            {item.is_complete === 1 ? 'Complete' : 'Incomplete'}
          </Text>
          <Text
            style={[
              styles.syncStatus,
              item.sync_status === 'synced' && styles.syncedStatus,
              item.sync_status === 'failed' && styles.failedStatus,
            ]}
          >
            {statusLabel}
          </Text>
        </View>
        {item.last_sync_error ? (
          <Text style={styles.taskError}>{item.last_sync_error}</Text>
        ) : null}

        <View style={styles.taskActions}>
          {editingTaskId === item.id ? (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={saving || syncing}
                onPress={() => void handleSaveEdit(item)}
                style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
              >
                <Text style={styles.primaryActionText}>Save</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving || syncing}
                onPress={() => {
                  setEditingTaskId(null);
                  setEditingTitle('');
                }}
                style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryActionText}>Cancel</Text>
              </Pressable>
            </>
          ) : (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={saving || syncing}
                onPress={() => {
                  setEditingTaskId(item.id);
                  setEditingTitle(item.title);
                  setError('');
                }}
                style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryActionText}>Edit</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving || syncing}
                onPress={() => void handleCompletion(item, item.is_complete !== 1)}
                style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
              >
                <Text style={styles.primaryActionText}>
                  {item.is_complete === 1 ? 'Mark Incomplete' : 'Mark Complete'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={saving || syncing}
                onPress={() => void handleDelete(item)}
                style={({ pressed }) => [styles.deleteAction, pressed && styles.pressed]}
              >
                <Text style={styles.deleteActionText}>Delete</Text>
              </Pressable>
            </>
          )}
        </View>
      </View>
    );
  };

  if (!ownerId) {
    return (
      <View style={styles.centered}>
        <Text style={styles.statusText}>
          Sign in to view your account-specific Local Tasks.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Local Tasks</Text>
      <Text style={styles.subtitle}>Stored on this device for your signed-in account.</Text>

      <View style={[styles.networkBanner, isOffline && styles.offlineBanner]}>
        <Text style={[styles.networkText, isOffline && styles.offlineText]}>
          {networkLabel}
        </Text>
      </View>

      <View style={styles.syncPanel}>
        <Text style={styles.pendingText}>
          {pendingCount} task{pendingCount === 1 ? '' : 's'} waiting to sync (Local SQLite)
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sync Now"
          disabled={syncing || saving}
          onPress={() => void handleSync()}
          style={({ pressed }) => [
            styles.syncButton,
            pressed && styles.pressed,
            syncing && styles.disabled,
          ]}
        >
          {syncing ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.syncButtonText}>Sync Now</Text>
          )}
        </Pressable>
      </View>

      {unassignedCount > 0 ? (
        <View style={styles.legacyPanel}>
          <Text style={styles.legacyText}>
            {unassignedCount} older task{unassignedCount === 1 ? '' : 's'} from before account separation remain on this device and will not sync automatically.
          </Text>
          {confirmLegacyAssignment ? (
            <>
              <Text style={styles.legacyConfirmText}>
                Assign them to this account? They will be eligible for upload when you press Sync Now.
              </Text>
              <View style={styles.taskActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void handleAssignLegacy()}
                  style={({ pressed }) => [styles.primaryAction, pressed && styles.pressed]}
                >
                  <Text style={styles.primaryActionText}>Confirm Assignment</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setConfirmLegacyAssignment(false)}
                  style={({ pressed }) => [styles.secondaryAction, pressed && styles.pressed]}
                >
                  <Text style={styles.secondaryActionText}>Cancel</Text>
                </Pressable>
              </View>
            </>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => setConfirmLegacyAssignment(true)}
              style={({ pressed }) => [styles.secondaryAction, styles.legacyButton, pressed && styles.pressed]}
            >
              <Text style={styles.secondaryActionText}>Review account assignment</Text>
            </Pressable>
          )}
        </View>
      ) : null}

      <View style={styles.createRow}>
        <TextInput
          value={title}
          onChangeText={setTitle}
          placeholder="Enter a local task title"
          placeholderTextColor="#94A3B8"
          style={[styles.input, styles.taskInput]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add Local Task"
          disabled={saving || syncing}
          onPress={() => void handleAdd()}
          style={({ pressed }) => [
            styles.addButton,
            pressed && styles.pressed,
            (saving || syncing) && styles.disabled,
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
    marginBottom: 12,
  },
  networkBanner: {
    padding: 10,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    marginBottom: 10,
  },
  offlineBanner: {
    backgroundColor: '#FEF3C7',
  },
  networkText: {
    color: '#166534',
    fontWeight: '700',
    textAlign: 'center',
  },
  offlineText: {
    color: '#92400E',
  },
  syncPanel: {
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#FFFFFF',
    borderColor: '#DDE7F3',
    borderWidth: 1,
    borderRadius: 12,
  },
  pendingText: {
    color: '#334155',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
  },
  syncButton: {
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  syncButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  legacyPanel: {
    padding: 12,
    marginBottom: 10,
    backgroundColor: '#FFFBEB',
    borderColor: '#FDE68A',
    borderWidth: 1,
    borderRadius: 12,
  },
  legacyText: {
    color: '#78350F',
    fontSize: 13,
    lineHeight: 19,
  },
  legacyConfirmText: {
    color: '#78350F',
    marginTop: 8,
    marginBottom: 10,
    fontSize: 13,
    lineHeight: 19,
  },
  legacyButton: {
    marginTop: 10,
  },
  createRow: {
    gap: 8,
  },
  taskInput: {
    width: '100%',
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
    paddingHorizontal: 12,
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
    marginTop: 10,
  },
  successText: {
    color: '#166534',
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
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
  statusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  status: {
    color: '#475569',
  },
  syncStatus: {
    color: '#92400E',
    fontSize: 12,
    fontWeight: '700',
  },
  syncedStatus: {
    color: '#166534',
  },
  failedStatus: {
    color: '#B91C1C',
  },
  taskError: {
    color: '#B91C1C',
    marginTop: 6,
    fontSize: 12,
  },
  taskActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
  },
  primaryAction: {
    flexGrow: 1,
    minWidth: '30%',
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  primaryActionText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  secondaryAction: {
    flexGrow: 1,
    minWidth: '30%',
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  secondaryActionText: {
    color: '#334155',
    fontWeight: '700',
  },
  deleteAction: {
    flexGrow: 1,
    minWidth: '30%',
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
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
