import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export type CampusTaskRecord = {
  id: string;
  title: string;
  is_complete: boolean;
  created_at: string;
};

function requireConfiguration() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.',
    );
  }
}

export async function listTasks(): Promise<CampusTaskRecord[]> {
  requireConfiguration();

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(userError.message);
  }
  if (!userData.user) {
    throw new Error('Sign in to view your tasks.');
  }

  const { data, error } = await supabase
    .from('campus_tasks')
    .select('id,title,is_complete,created_at')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(error.message);
  }

  return data as CampusTaskRecord[];
}

export async function createTask(title: string): Promise<CampusTaskRecord> {
  requireConfiguration();

  const trimmedTitle = title.trim();
  if (!trimmedTitle) {
    throw new Error('Enter a task title.');
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(userError.message);
  }
  if (!userData.user) {
    throw new Error('Sign in before creating a task.');
  }

  const { data, error } = await supabase
    .from('campus_tasks')
    .insert({
      title: trimmedTitle,
      user_id: userData.user.id,
      is_complete: false,
    })
    .select('id,title,is_complete,created_at')
    .single();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    throw new Error('The task could not be created.');
  }

  return data as CampusTaskRecord;
}

export async function updateTask(
  id: string,
  isComplete: boolean,
): Promise<CampusTaskRecord> {
  requireConfiguration();

  if (!id.trim()) {
    throw new Error('A valid task identifier is required.');
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(userError.message);
  }
  if (!userData.user) {
    throw new Error('Sign in before updating a task.');
  }

  const { data, error } = await supabase
    .from('campus_tasks')
    .update({ is_complete: isComplete })
    .eq('id', id)
    .select('id,title,is_complete,created_at')
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }
  if (!data) {
    throw new Error('No visible task was updated.');
  }

  return data as CampusTaskRecord;
}

export async function deleteTask(id: string): Promise<void> {
  requireConfiguration();

  if (!id.trim()) {
    throw new Error('A valid task identifier is required.');
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    throw new Error(userError.message);
  }
  if (!userData.user) {
    throw new Error('Sign in before deleting a task.');
  }

  const { data, error } = await supabase
    .from('campus_tasks')
    .delete()
    .eq('id', id)
    .select('id');

  if (error) {
    throw new Error(error.message);
  }
  if (!data || data.length === 0) {
    throw new Error('No visible task was deleted.');
  }
}
