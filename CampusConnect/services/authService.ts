import { isSupabaseConfigured, supabase } from '@/lib/supabase';

function requireSupabaseConfiguration() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Add the project URL and publishable key to .env.',
    );
  }
}

export async function register(email: string, password: string) {
  requireSupabaseConfiguration();
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function login(email: string, password: string) {
  requireSupabaseConfiguration();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });

  if (error) {
    throw error;
  }

  return data;
}

export async function logout() {
  requireSupabaseConfiguration();
  const { error } = await supabase.auth.signOut();

  if (error) {
    throw error;
  }
}
