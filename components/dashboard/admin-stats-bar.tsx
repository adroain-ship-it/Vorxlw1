"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import Link from "next/link"
import { useSupabase } from "@/lib/supabase-provider"
import type { User } from "@supabase/supabase-js"
import { Users, Activity, Coins, Package } from "lucide-react"
import { cn } from "@/lib/utils"
import { AdminWorldMap } from "@/components/dashboard/admin-world-map"

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? ""

function formatSupply(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, "") + "M"
  if (n >= 1_000) return (n / 1_000).toFixed(1).replace(/\.0$/, "") + "K"
  return n.toLocaleString()
}

export function AdminStatsBar({ user }: { user: User | null }) {
  const supabase = useSupabase()
  const [stats, setStats] = useState<{
    total_users: number
    active_miners: number
    total_points_mined: number
  } | null>(null)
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

  const fetchStatsRef = useRef(fetchStats)
  fetchStatsRef.current = fetchStats

  useEffect(() => {
    if (!isAdmin || !supabase || !user) {
      setLoading(false)
      setStats(null)
      return
    }
    setLoading(true)
    fetchStatsRef.current()
    const interval = setInterval(() => fetchStatsRef.current(), 4_000)
    return () => clearInterval(interval)
  }, [isAdmin, supabase, user])

  if (!isAdmin) return null

  return (
    <div
      className={cn(
        "mb-6 rounded-xl border border-primary/20 p-4 md:p-5",
        "glass-card",
        "bg-primary/[0.03] backdrop-blur-xl"
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-primary/10 pb-2">
        <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-primary/80">
          Admin · System stats
        </span>
        <Link
          href="/admin/inventory"
          className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-primary/80 transition-colors hover:text-primary"
        >
          <Package className="h-3.5 w-3.5" />
          Inventory
        </Link>
      </div>
      {error && (
        <p className="mb-3 font-mono text-xs text-destructive">{error}</p>
      )}
      {loading && !stats ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-lg bg-primary/10" />
          ))}
        </div>
      ) : stats ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-lg border border-primary/15 bg-black/30 px-4 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Users
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums text-primary md:text-3xl">
                {stats.total_users.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-primary/15 bg-black/30 px-4 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Activity
                className={cn("h-5 w-5 text-primary", "animate-pulse")}
                style={{
                  filter: "drop-shadow(0 0 6px hsl(145 95% 65% / 0.8))",
                }}
              />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Live Nodes
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums text-primary md:text-3xl glow-emerald-sm">
                {stats.active_miners.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-lg border border-primary/15 bg-black/30 px-4 py-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-500/20">
              <Coins className="h-5 w-5 text-cyan-400" />
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Total Mined
              </p>
              <p className="font-mono text-2xl font-bold tabular-nums text-cyan-400 md:text-3xl">
                {formatSupply(stats.total_points_mined)}
              </p>
            </div>
          </div>
        </div>
      ) : null}
      <AdminWorldMap user={user} />
      <p className="mt-3 font-mono text-[10px] text-muted-foreground">
        System status: Stable. Your DePIN empire is growing, Boss.
      </p>
    </div>
  )
}
