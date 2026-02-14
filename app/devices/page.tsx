"use client"

import { useState, useEffect } from "react"
import type { User } from "@supabase/supabase-js"
import { useSupabase } from "@/lib/supabase-provider"
import { RequireAuth } from "@/components/dashboard/require-auth"
import { NodeStatus } from "@/components/dashboard/node-status"

function DevicesContent() {
  const supabase = useSupabase()
  const [user, setUser] = useState<User | null>(null)
  const [isActive, setIsActive] = useState(false)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user ?? null))
  }, [supabase])

  useEffect(() => {
    if (!supabase || !user) {
      setIsActive(false)
      return
    }
    supabase
      .from("profiles")
      .select("is_active")
      .eq("id", user.id)
      .single()
      .then(({ data }) => {
        setIsActive(data?.is_active === true)
      })
  }, [supabase, user])

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="font-mono text-lg font-bold text-foreground">Devices</h1>
      <p className="mt-1 font-mono text-xs text-muted-foreground">
        Your node and devices status
      </p>
      <section className="mt-4" aria-label="Node Status">
        <NodeStatus isActive={isActive} />
      </section>
    </div>
  )
}

export default function DevicesPage() {
  return (
    <RequireAuth>
      <DevicesContent />
    </RequireAuth>
  )
}
