"use client"

import { useState, useEffect } from "react"
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts"
import { BarChart3 } from "lucide-react"
import { cn } from "@/lib/utils"
import { useSupabase } from "@/lib/supabase-provider"

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

const placeholderData = DAY_NAMES.map((day, i) => ({ day, points: 0 }))

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{ value: number }>
  label?: string
}) {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
        <p className="font-mono text-xs text-muted-foreground">{label}</p>
        <p className="font-mono text-sm font-bold text-primary">
          {payload[0].value.toLocaleString()} pts
        </p>
      </div>
    )
  }
  return null
}

type Range = "1d" | "7d" | "30d"

interface EarningsChartProps {
  userId?: string | null
  /** Changing value forces data refresh (e.g. after adding points). */
  refreshTrigger?: number
}

export function EarningsChart({ userId, refreshTrigger }: EarningsChartProps) {
  const supabase = useSupabase()
  const [range, setRange] = useState<Range>("7d")
  const [data, setData] = useState<{ day: string; points: number }[]>(placeholderData)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return
    supabase.auth.getSession().then(({ data: { session } }) => {
      setToken(session?.access_token ?? null)
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      setToken(session?.access_token ?? null)
    })
    return () => subscription.unsubscribe()
  }, [supabase])

  useEffect(() => {
    if (!userId && !token) {
      setData(placeholderData)
      return
    }
    let cancelled = false
    const url = `/api/earnings-history?range=${encodeURIComponent(range)}${userId ? `&userId=${encodeURIComponent(userId)}` : ""}`
    const headers: HeadersInit = { "Content-Type": "application/json" }
    if (token) headers["Authorization"] = `Bearer ${token}`
    fetch(url, { cache: "no-store", headers })
      .then((res) => {
        if (!res.ok) return { data: [] }
        return res.json()
      })
      .then((body) => {
        if (cancelled) return
        if (Array.isArray(body.data) && body.data.length > 0) {
          setData(
            body.data.map((d: { day: string; points: number }) => ({
              day: d.day,
              points: Number(d.points) || 0,
            }))
          )
        } else {
          const empty = range === "1d"
            ? [{ day: "Today", points: 0 }]
            : range === "30d"
              ? Array.from({ length: 30 }, (_, i) => {
                  const d = new Date()
                  d.setDate(d.getDate() - (29 - i))
                  return { day: DAY_NAMES[d.getDay()], points: 0 }
                })
              : placeholderData
          setData(empty)
        }
      })
      .catch(() => {
        if (!cancelled) {
          const empty = range === "1d" ? [{ day: "Today", points: 0 }] : range === "30d" ? [] : placeholderData
          if (empty.length) setData(empty)
          else setData(placeholderData)
        }
      })
    return () => {
      cancelled = true
    }
  }, [userId, token, range, refreshTrigger])

  const total = data.reduce((s, d) => s + d.points, 0)
  const rangeLabel = range === "1d" ? "1 day" : range === "7d" ? "7 days" : "30 days"

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Earnings
          </h3>
        </div>
        <div className="flex items-center gap-1">
          {(["1d", "7d", "30d"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={cn(
                "rounded px-2 py-1 font-mono text-[10px] uppercase transition-colors",
                range === r
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary/50 text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              {r === "1d" ? "1d" : r === "7d" ? "7d" : "30d"}
            </button>
          ))}
        </div>
      </div>
      <div className="flex flex-col items-end gap-0.5">
        <span className="font-mono text-xs text-muted-foreground">
          Total ({rangeLabel}):{" "}
          <span className="text-foreground">{total.toLocaleString()} pts</span>
        </span>
        <span className="font-mono text-[10px] text-muted-foreground/70">
          Dane: points_history
        </span>
      </div>

      <div className="mt-4 h-52 w-full" key={`earnings-${range}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="hsl(145, 95%, 65%)"
                  stopOpacity={0.3}
                />
                <stop
                  offset="100%"
                  stopColor="hsl(145, 95%, 65%)"
                  stopOpacity={0}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsl(0, 0%, 12%)"
              vertical={false}
            />
            <XAxis
              dataKey="day"
              tick={{
                fontSize: 11,
                fill: "hsl(0, 0%, 50%)",
                fontFamily: "var(--font-geist-mono)",
              }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{
                fontSize: 11,
                fill: "hsl(0, 0%, 50%)",
                fontFamily: "var(--font-geist-mono)",
              }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="points"
              stroke="hsl(145, 95%, 65%)"
              strokeWidth={2}
              fill="url(#emeraldGradient)"
              dot={false}
              activeDot={{
                r: 4,
                fill: "hsl(145, 95%, 65%)",
                stroke: "hsl(0, 0%, 0%)",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
