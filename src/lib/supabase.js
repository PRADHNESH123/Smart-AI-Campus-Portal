import { createClient } from '@supabase/supabase-js';

// Public Supabase client configuration (publishable key is safe for browser clients with RLS enabled)
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://ykwtzklzkwpiegzrfeqm.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_SvPQZjGID9JP9ylKmk0E7Q_34X5LI8P';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        // PKCE uses ?code= query param instead of #access_token= so hash routing (#/student/dashboard) stays intact
        flowType: 'pkce',
        detectSessionInUrl: true,
        persistSession: true,
        autoRefreshToken: true
      },
      realtime: {
        params: {
          eventsPerSecond: 10
        }
      }
    })
  : null;
