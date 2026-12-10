import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = String((import.meta as any).env?.VITE_SUPABASE_URL || '').trim();
const rawAnonKey = String((import.meta as any).env?.VITE_SUPABASE_ANON_KEY || '').trim();

export const SUPABASE_URL = rawUrl;
export const SUPABASE_ANON_KEY = rawAnonKey;
export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawAnonKey &&
    rawUrl.startsWith('https://') &&
    !rawUrl.includes('YOUR_SUPABASE') &&
    !rawAnonKey.includes('YOUR_SUPABASE')
);

if (typeof window !== 'undefined') {
  if (isSupabaseConfigured) {
    console.info('[Supabase] Client configured', {
      url: rawUrl.replace(/^(https:\/\/[^.]+).*$/, '$1.supabase.co'),
      mode: 'supabase-free'
    });
  } else {
    console.warn(
      '[Supabase] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is not configured. Running storefront on built-in Z10–Z19 defaults until Supabase environment variables are added.'
    );
  }
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    })
  : null;

export function assertSupabaseConfigured(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment secrets.'
    );
  }
  return supabase;
}
