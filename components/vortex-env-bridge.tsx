"use client"

import { useEffect } from "react"

/**
 * Wysyła konfigurację Supabase do strony, aby content script rozszerzenia
 * mógł ją odebrać (postMessage) i zsynchronizować z Extension (te same dane co .env.local).
 */
export function VortexEnvBridge() {
  useEffect(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    const apiUrl = typeof window !== "undefined" ? window.location.origin : ""
    if (url && anonKey) {
      window.postMessage(
        { type: "VORTEX_SUPABASE_CONFIG", url, anonKey, apiUrl },
        window.location.origin
      )
    }
  }, [])
  return null
}
