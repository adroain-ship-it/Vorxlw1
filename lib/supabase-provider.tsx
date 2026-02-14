"use client"

import {
  createContext,
  useMemo,
  useContext,
  type ReactNode,
} from "react"
import { createClient, type SupabaseClient } from "@supabase/supabase-js"

type SupabaseContextValue = SupabaseClient | null

const SupabaseContext = createContext<SupabaseContextValue>(null)

type SupabaseProviderProps = {
  url: string
  anonKey: string
  children: ReactNode
}

/**
 * Client provider: creates Supabase client from url/anonKey passed by the server.
 * Server (layout) reads .env.local and passes these props so they are always
 * available after OAuth redirects.
 */
export function SupabaseProvider({ url, anonKey, children }: SupabaseProviderProps) {
  const value = useMemo<SupabaseContextValue>(() => {
    const u = (url ?? "").trim()
    const k = (anonKey ?? "").trim()
    if (!u || !k) return null
    return createClient(u, k)
  }, [url, anonKey])

  return (
    <SupabaseContext.Provider value={value}>
      {children}
    </SupabaseContext.Provider>
  )
}

export function useSupabase(): SupabaseClient | null {
  return useContext(SupabaseContext)
}
