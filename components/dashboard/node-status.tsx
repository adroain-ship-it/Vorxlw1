"use client"

import { useState, useEffect, useCallback } from "react"
import { useSupabase } from "@/lib/supabase-provider"
import { Wifi, Monitor, Circle } from "lucide-react"
import { cn } from "@/lib/utils"

type DeviceRow = {
  id: string
  name: string
  online: boolean
  last_seen: string | null
  total_earned: number
  country_code: string | null
  blocked_same_network?: boolean
}

/** Country code (e.g. PL) → flag emoji 🇵🇱 */
function countryCodeToFlag(code: string | null): string {
  if (!code || code === "XX" || code.length !== 2) return "🌐"
  const a = code.toUpperCase()
  return String.fromCodePoint(...a.split("").map((c) => 0x1f1e6 - 65 + c.charCodeAt(0)))
}

function formatLastSeen(lastSeen: string | null): string {
  if (!lastSeen) return "Never"
  const now = new Date()
  const then = new Date(lastSeen)
  const minutes = Math.floor((now.getTime() - then.getTime()) / 60_000)
  if (minutes < 1) return "Now"
  if (minutes === 1) return "1 min ago"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  if (hours === 1) return "1 hr ago"
  if (hours < 24) return `${hours} hr ago`
  const days = Math.floor(hours / 24)
  if (days === 1) return "1 day ago"
  return `${days} days ago`
}

interface NodeStatusProps {
  /** From profiles or extension – when true, treat as at least one node online */
  isActive?: boolean
  /** When true, add "Dashboard mining" row to device list */
  dashboardMiningEnabled?: boolean
  /** Total points (shown next to dashboard mining row) */
  points?: number
}

export function NodeStatus({ isActive = false, dashboardMiningEnabled = false, points = 0 }: NodeStatusProps) {
  const supabase = useSupabase()
  const [devices, setDevices] = useState<DeviceRow[]>([])
  const [loading, setLoading] = useState(true)

  const fetchDevices = useCallback(async () => {
    if (!supabase) return
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) {
      setDevices([])
      setLoading(false)
      return
    }
    try {
      const res = await fetch("/api/me/devices", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        setDevices([])
        return
      }
      const body = await res.json()
      setDevices(Array.isArray(body.devices) ? body.devices : [])
    } catch {
      setDevices([])
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    fetchDevices()
    const interval = setInterval(fetchDevices, 8_000)
    return () => clearInterval(interval)
  }, [supabase, fetchDevices])

  const dashboardMinerRow: DeviceRow | null = dashboardMiningEnabled
    ? {
        id: "dashboard-miner",
        name: "Dashboard mining",
        online: true,
        last_seen: new Date().toISOString(),
        total_earned: points,
        country_code: null,
        blocked_same_network: false,
      }
    : null

  const displayDevices = dashboardMinerRow ? [dashboardMinerRow, ...devices] : devices
  const anyOnline = isActive || displayDevices.some((d) => d.online)
  const hasDevices = displayDevices.length > 0

  return (
    <div className="flex h-full flex-col rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Wifi className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Network Connectivity
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "h-2.5 w-2.5 rounded-full",
              anyOnline ? "bg-primary pulse-dot" : "bg-muted-foreground/50"
            )}
          />
          <span
            className={cn(
              "font-mono text-xs",
              anyOnline ? "text-primary" : "text-muted-foreground"
            )}
          >
            {anyOnline ? "Node Online" : "NO NODE"}
          </span>
        </div>
      </div>

      {loading && !hasDevices ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg bg-secondary/30 py-8 text-center">
          <p className="font-mono text-[10px] text-muted-foreground">Loading devices…</p>
        </div>
      ) : hasDevices ? (
        <div className="flex flex-1 flex-col rounded-lg bg-secondary/30">
          <div className="grid grid-cols-12 gap-2 border-b border-border/50 px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            <div className="col-span-4 sm:col-span-3">Device</div>
            <div className="col-span-3 sm:col-span-2">Status</div>
            <div className="col-span-5 sm:col-span-4">Last activity</div>
            <div className="col-span-12 sm:col-span-3 text-right">Earned</div>
          </div>
          {displayDevices.map((device) => (
            <div
              key={device.id}
              className="grid grid-cols-12 gap-2 border-b border-border/30 px-3 py-3 font-mono last:border-b-0"
            >
              <div className="col-span-4 sm:col-span-3 flex items-center gap-2">
                <span className="text-base leading-none" title={device.country_code ?? undefined}>
                  {countryCodeToFlag(device.country_code)}
                </span>
                <Monitor className="h-4 w-4 shrink-0 text-muted-foreground" />
                <span className="text-xs text-foreground truncate">{device.name}</span>
              </div>
              <div className="col-span-3 sm:col-span-2 flex items-center gap-1.5">
                <Circle
                  className={cn(
                    "h-2 w-2 shrink-0",
                    device.online ? "fill-primary text-primary" : "fill-muted-foreground/50 text-muted-foreground"
                  )}
                />
                <span className={cn("text-xs", device.online ? "text-primary" : "text-muted-foreground")}>
                  {device.blocked_same_network
                    ? "Blocked (same network)"
                    : device.online
                      ? "Online"
                      : "Offline"}
                </span>
              </div>
              <div className="col-span-5 sm:col-span-4 flex items-center text-xs text-muted-foreground">
                {formatLastSeen(device.last_seen)}
              </div>
              <div className="col-span-12 sm:col-span-3 text-right">
                <span className="font-mono text-sm font-semibold tabular-nums text-primary">
                  {device.total_earned.toLocaleString()} pt
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg bg-secondary/30 py-8 text-center">
          {isActive ? (
            <>
              <p className="font-mono text-sm text-primary">Node active</p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground/80">
                Sign in to see device list and earnings.
              </p>
            </>
          ) : (
            <>
              <p className="font-mono text-sm text-muted-foreground">
                No node connected.
              </p>
              <p className="mt-1 font-mono text-[10px] text-muted-foreground/80">
                Data will appear when you connect a device.
              </p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
