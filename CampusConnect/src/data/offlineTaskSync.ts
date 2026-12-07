import { getTasksToSync, markLocalTaskSyncFailed, markLocalTaskSynced } from '@/db/localTaskService';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type SyncSummary = {
  syncedCount: number;
  deletedCount: number;
  failedCount: number;
};

export async function syncLocalTasks(ownerId: string): Promise<SyncSummary> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Local changes are safe; configure Supabase before syncing.');
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(
      'Unable to verify the signed-in account with Supabase. Check the connection and try again; local changes remain queued.',
    );
  }
  if (!userData.user) {
    throw new Error('Sign in to the same account that owns these local tasks before syncing.');
  }
  if (userData.user.id !== ownerId) {
    throw new Error('The active account does not own these local tasks. No tasks were uploaded.');
  }

  const queue = await getTasksToSync(ownerId);
  const summary: SyncSummary = {
    syncedCount: 0,
    deletedCount: 0,
    failedCount: 0,
  };

  for (const task of queue) {
    try {
      if (task.deleted_at) {
        const { data: existingTask, error: lookupError } = await supabase
          .from('campus_tasks')
          .select('id')
          .eq('id', task.cloud_id)
          .eq('user_id', ownerId)
          .maybeSingle();

        if (lookupError) {
          throw lookupError;
        }

        if (existingTask) {
          const { data: deletedTasks, error: deleteError } = await supabase
            .from('campus_tasks')
            .delete()
            .eq('id', task.cloud_id)
            .eq('user_id', ownerId)
            .select('id');

          if (deleteError || !deletedTasks?.length) {
            throw deleteError ?? new Error('The cloud task deletion was not confirmed.');
          }
        }

        await markLocalTaskSynced(task.id, ownerId, true);
        summary.deletedCount += 1;
        continue;
      }

      const { data, error } = await supabase
        .from('campus_tasks')
        .upsert(
          {
            id: task.cloud_id,
            user_id: ownerId,
            title: task.title,
            is_complete: task.is_complete === 1,
            created_at: task.created_at,
          },
          { onConflict: 'id' },
        )
        .select('id')
        .maybeSingle();

      if (error || !data) {
        throw error ?? new Error('No task was returned after synchronization.');
      }

      await markLocalTaskSynced(task.id, ownerId, false);
      summary.syncedCount += 1;
    } catch {
      await markLocalTaskSyncFailed(task.id, ownerId);
      summary.failedCount += 1;
    }
  }

  return summary;
}
