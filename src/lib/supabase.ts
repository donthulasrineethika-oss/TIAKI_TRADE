import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const supabasePublishableKey =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';

function isForbiddenServerKey(key: string): boolean {
  if (!key) return false;
  if (key.startsWith('sb_secret_')) return true;
  if (key.startsWith('eyJ')) {
    try {
      const parts = key.split('.');
      if (parts.length === 3) {
        const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
        const payload = JSON.parse(atob(base64)) as { role?: string };
        if (payload.role === 'service_role') return true;
      }
    } catch {
      return false;
    }
  }
  return false;
}

export const supabaseConfigError: string | null =
  !supabaseUrl || !supabasePublishableKey
    ? 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY.'
    : isForbiddenServerKey(supabasePublishableKey)
      ? 'VITE_SUPABASE_PUBLISHABLE_KEY is currently set to a Supabase secret or service_role key, which cannot be used in a browser. Update this secret to your Supabase publishable key (sb_publishable_...).'
      : null;

export const isSupabaseConfigured = supabaseConfigError === null;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey)
  : null;
