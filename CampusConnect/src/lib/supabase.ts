import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();

const normalizedUrl = url?.toLowerCase() ?? '';
const normalizedKey = key?.toLowerCase() ?? '';

export const isSupabaseConfigured =
  Boolean(normalizedUrl) &&
  Boolean(normalizedKey) &&
  !normalizedUrl.includes('your_project_id') &&
  !normalizedUrl.includes('your-project-id') &&
  normalizedUrl.includes('.supabase.co') &&
  !normalizedKey.includes('your_publishable_key') &&
  !normalizedKey.includes('your-publishable-key');

const memoryStorage = new Map<string, string>();

const authStorage = {
  getItem: async (name: string) => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        return memoryStorage.get(name) ?? null;
      }
      return window.localStorage.getItem(name);
    }
    return AsyncStorage.getItem(name);
  },
  setItem: async (name: string, value: string) => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        memoryStorage.set(name, value);
        return;
      }
      window.localStorage.setItem(name, value);
      return;
    }
    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name: string) => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') {
        memoryStorage.delete(name);
        return;
      }
      window.localStorage.removeItem(name);
      return;
    }
    await AsyncStorage.removeItem(name);
  },
};

if (!url || !key) {
  console.warn('Supabase environment variables are missing.');
}

export const supabase = createClient(
  url && url.length > 0 ? url : 'https://YOUR_PROJECT_ID.supabase.co',
  key && key.length > 0 ? key : 'YOUR_PUBLISHABLE_KEY',
  {
    auth: {
      storage: authStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  },
);

AppState.addEventListener('change', state => {
  if (state === 'active') {
    void supabase.auth.startAutoRefresh();
  } else {
    void supabase.auth.stopAutoRefresh();
  }
});
