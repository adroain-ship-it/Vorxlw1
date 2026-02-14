import { createClient, SupabaseClient } from '@supabase/supabase-js'

const ENV_NAMES = {
  url: 'NEXT_PUBLIC_SUPABASE_URL',
  anonKey: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
} as const

const isDev = typeof process !== 'undefined' && process.env.NODE_ENV === 'development'

/**
 * Reads Supabase env vars (lazy). In dev, logs which vars are missing so you can
 * fix .env.local and restart the dev server.
 */
function getEnvVars(): { url: string; anonKey: string } | null {
  const url = (process.env[ENV_NAMES.url] ?? '').trim()
  const anonKey = (process.env[ENV_NAMES.anonKey] ?? '').trim()

  if (isDev && (!url || !anonKey)) {
    console.warn(
      '[Supabase] Missing env vars:',
      {
        [ENV_NAMES.url]: url ? `"${url.slice(0, 30)}..."` : 'undefined or empty',
        [ENV_NAMES.anonKey]: anonKey ? '(set, hidden)' : 'undefined or empty',
      },
      '— Add them to .env.local and restart the dev server (NEXT_PUBLIC_* are inlined at build/start).'
    )
  }

  if (!url || !anonKey) {
    return null
  }
  return { url, anonKey }
}

let clientInstance: SupabaseClient | null = null

/**
 * Returns the Supabase client, or null if NEXT_PUBLIC_SUPABASE_URL /
 * NEXT_PUBLIC_SUPABASE_ANON_KEY are missing. Does not throw.
 * In dev, missing vars are logged to the console.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (clientInstance) return clientInstance
  const env = getEnvVars()
  if (!env) return null
  clientInstance = createClient(env.url, env.anonKey)
  return clientInstance
}

/**
 * Use in client components to check if Supabase is configured (e.g. show
 * "Add .env.local and restart" instead of calling getSupabaseClient() and
 * handling null everywhere).
 */
export function isSupabaseConfigured(): boolean {
  return getEnvVars() !== null
}
