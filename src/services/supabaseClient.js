import { createClient } from '@supabase/supabase-js';

/**
 * CampusVoice — Official Supabase Client Configuration
 * Connected to https://ydswwrpbdzrdwxkzefas.supabase.co
 */

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://ydswwrpbdzrdwxkzefas.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_q4zSHS_0Ed-FbegIkBfhaw_JPJ1JTHW';

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export const supabaseConfig = {
  url: SUPABASE_URL,
  anonKey: SUPABASE_ANON_KEY,
  bucketName: 'complaint-evidence',
  maxUploadBytes: 2 * 1024 * 1024, // 2 MB
};
