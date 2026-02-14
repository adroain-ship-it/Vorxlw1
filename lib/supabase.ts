import { createClient, SupabaseClient } from "@supabase/supabase-js"

/**
 * Klient Supabase – ta sama baza co w Dashboardzie (layout, API, auth).
 * Ustaw w .env.local:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 */
export const supabase: SupabaseClient = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
