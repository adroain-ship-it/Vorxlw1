"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import type { User } from "@supabase/supabase-js"
import { useSupabase } from "@/lib/supabase-provider"
import { RequireAuth } from "@/components/dashboard/require-auth"
import { cn } from "@/lib/utils"
import Link from "next/link"
import { ArrowLeft, Wifi, Database, Activity } from "lucide-react"

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? ""

interface AdminStats {
  total_users: number
  active_miners: number
  total_points_mined: number
  total_bandwidth_gbps: number
  daily_capacity_gb: number
}

function AdminInventoryContent() {
  const supabase = useSupabase()
  const [user, setUser] = useState<User | null>(null)
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const isAdmin = Boolean(
    ADMIN_EMAIL.trim() && user?.email && user.email.toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()
  )

  const fetchStats = useCallback(async () => {
    if (!supabase || !user) return
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) return
    try {
      const res = await fetch("/api/admin-stats", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        setError(body.error ?? res.statusText)
        setStats(null)
        return
      }
      const data = await res.json()
      setStats(data)
      setError(null)
    } catch (e) {
      setError("Failed to fetch")
      setStats(null)
    } finally {
      setLoading(false)
    }
  }, [supabase, user])

  const fetchRef = useRef(fetchStats)
  fetchRef.current = fetchStats

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getUser().then(({ data: { user: u } }) => setUser(u ?? null))
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      supabase.auth.getUser().then(({ data: { user: u } }) => setUser(u ?? null))
    })
    return () => subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!isAdmin || !supabase || !user) {
      setLoading(false)
      setStats(null)
      return
    }
    setLoading(true)
    fetchRef.current()
  }, [isAdmin, supabase, user])

  // Realtime: refetch when profiles change (new users or is_active toggles)
  useEffect(() => {
    if (!supabase || !isAdmin) return
    const channel = supabase
      .channel("admin-inventory-profiles")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => {
          fetchRef.current()
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, isAdmin])

  if (!isAdmin && user !== null) {
    return (
      <div className="mx-auto max-w-6xl">
        <p className="font-mono text-destructive">No admin permissions.</p>
        <Link href="/" className="mt-2 inline-block font-mono text-sm text-primary">
          ← Back
        </Link>
      </div>
    )
  }

  const dailyCapacityTb = stats ? stats.daily_capacity_gb / 1000 : 0
  const networkHealthPercent =
    stats && stats.total_users > 0
      ? Math.round((stats.active_miners / stats.total_users) * 100)
      : 0

  return (
    <div className="mx-auto max-w-6xl">
      <div className="mb-4 flex items-center gap-3">
        <Link
          href="/"
          className="flex items-center gap-1 font-mono text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Dashboard
        </Link>
      </div>
      <h1 className="font-mono text-2xl font-bold text-foreground">Admin · Inventory</h1>
      <p className="mt-1 font-mono text-sm text-muted-foreground">
        Total Bandwidth Available for proxy aggregators
      </p>

      {error && (
        <div className="mt-4 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3">
          <p className="font-mono text-sm text-destructive">{error}</p>
        </div>
      )}

      <section aria-label="Network Throughput" className="mt-6">
        <div
          className={cn(
            "rounded-xl border border-primary/25 p-6 md:p-8",
            "bg-primary/[0.04] backdrop-blur-xl",
            "min-h-[280px]"
          )}
        >
          <div className="mb-4 flex items-center gap-2 border-b border-primary/15 pb-3">
            <Wifi className="h-5 w-5 text-primary" />
            <span className="font-mono text-sm font-bold uppercase tracking-wider text-primary">
              Network Throughput
            </span>
          </div>

          {loading && !stats ? (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="h-24 animate-pulse rounded-lg bg-primary/10" />
              <div className="h-24 animate-pulse rounded-lg bg-primary/10" />
              <div className="h-4 w-full animate-pulse rounded bg-primary/10 md:col-span-2" />
            </div>
          ) : stats ? (
            <>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="rounded-lg border border-primary/15 bg-black/30 p-5">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Activity className="h-4 w-4" />
                    <span className="font-mono text-[10px] uppercase tracking-wider">
                      Total Bandwidth
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-primary md:text-4xl">
                    {stats.total_bandwidth_gbps < 0.001
                      ? stats.total_bandwidth_gbps.toFixed(4)
                      : stats.total_bandwidth_gbps.toFixed(2)}{" "}
                    <span className="text-lg font-normal text-muted-foreground">Gbps</span>
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    {stats.active_miners} active nodes × 5 Mbps
                  </p>
                </div>
                <div className="rounded-lg border border-primary/15 bg-black/30 p-5">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Database className="h-4 w-4" />
                    <span className="font-mono text-[10px] uppercase tracking-wider">
                      Daily Data Capacity
                    </span>
                  </div>
                  <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-primary md:text-4xl">
                    {dailyCapacityTb < 0.001
                      ? dailyCapacityTb.toFixed(4)
                      : dailyCapacityTb.toFixed(2)}{" "}
                    <span className="text-lg font-normal text-muted-foreground">TB</span>
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                    Your network can move {dailyCapacityTb >= 0.001 ? dailyCapacityTb.toFixed(2) : dailyCapacityTb.toFixed(4)} TB of data today
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-2 flex justify-between font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  <span>Network Health</span>
                  <span>
                    {stats.active_miners} / {stats.total_users} nodes ({networkHealthPercent}%)
                  </span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-primary/10">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500 ease-out"
                    style={{
                      width: `${Math.min(100, networkHealthPercent)}%`,
                      boxShadow: "0 0 12px hsl(var(--primary) / 0.6)",
                    }}
                  />
                </div>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </div>
  )
}

export default function AdminInventoryPage() {
  return (
    <RequireAuth>
      <AdminInventoryContent />
    </RequireAuth>
  )
}
