"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import type { User, Session } from "@supabase/supabase-js"
import { useSupabase } from "@/lib/supabase-provider"
import { DashboardShell } from "@/components/dashboard/dashboard-shell"

interface RequireAuthProps {
  children: React.ReactNode
}

export function RequireAuth({ children }: RequireAuthProps) {
  const supabase = useSupabase()
  const router = useRouter()
  const [user, setUser] = useState<User | null | undefined>(undefined)

  useEffect(() => {
    if (!supabase) {
      setUser(null)
      return
    }
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user))
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event: string, session: Session | null) => {
        setUser(session?.user ?? null)
      }
    )
    return () => subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (user === undefined) return
    if (user === null) {
      router.replace("/")
    }
  }, [user, router])

  if (supabase === null || user === undefined || user === null) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="font-mono text-sm text-muted-foreground">Loading…</p>
      </div>
    )
  }

  return <DashboardShell>{children}</DashboardShell>
}
