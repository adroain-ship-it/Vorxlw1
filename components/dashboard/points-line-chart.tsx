"use client"

import { useState, useEffect } from "react"
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts"
import { TrendingUp, Inbox } from "lucide-react"

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

function buildEmptyData() {
  const out: { day: string; dayName: string; points: number }[] = []
  const today = new Date()
  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    const dateKey = d.toISOString().slice(0, 10)
    out.push({
      day: dateKey,
      dayName: DAY_NAMES[d.getDay()],
      points: 0,
    })
  }
  return out
}

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ value: number; payload?: { day?: string; dayName?: string } }>
  label?: string
}) {
  if (active && payload && payload.length) {
    const p = payload[0]
    const dateLabel = p.payload?.day ?? p.payload?.dayName ?? ""
    return (
      <div className="rounded-lg border border-border bg-card px-3 py-2 shadow-lg">
        <p className="font-mono text-xs text-muted-foreground">{dateLabel}</p>
        <p className="font-mono text-sm font-bold text-primary">
          {p.value.toLocaleString()} pts
        </p>
      </div>
    )
  }
  return null
}

interface PointsLineChartProps {
  userId?: string | null
}

export function PointsLineChart({ userId }: PointsLineChartProps) {
  const [data, setData] = useState<{ day: string; dayName: string; points: number }[]>(
    buildEmptyData()
  )
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) {
      setData(buildEmptyData())
      setLoading(false)
      return
    }
    setLoading(true)
    let cancelled = false
    fetch(`/api/earnings-history?userId=${encodeURIComponent(userId)}&range=7d`)
      .then((res) => {
        if (!res.ok) return { data: [] }
        return res.json()
      })
      .then((body) => {
        if (cancelled) return
        if (body.data?.length) {
          setData(
            body.data.map((d: { day: string; date?: string; points: number }) => {
              const dateKey = d.date ?? d.day
              const dayIndex = dateKey ? new Date(dateKey).getDay() : 0
              return {
                day: dateKey,
                dayName: DAY_NAMES[dayIndex],
                points: d.points ?? 0,
              }
            })
          )
        } else {
          setData(buildEmptyData())
        }
      })
      .catch(() => {
        if (!cancelled) setData(buildEmptyData())
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const total = data.reduce((s, d) => s + d.points, 0)
  const hasData = data.some((d) => d.points > 0)

  if (loading) {
    return (
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Points (last 7 days)
          </h3>
        </div>
        <div className="mt-4 flex h-52 items-center justify-center rounded-lg bg-secondary/20">
          <p className="font-mono text-xs text-muted-foreground">Loading…</p>
        </div>
      </div>
    )
  }

  if (!hasData) {
    return (
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Points (last 7 days)
          </h3>
        </div>
        <div className="mt-4 flex h-52 flex-col items-center justify-center rounded-lg bg-secondary/20 py-8 text-center">
          <Inbox className="h-10 w-10 text-muted-foreground/60" />
          <p className="mt-3 font-mono text-sm text-muted-foreground">
            Run the Extension to start earning points
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Points (last 7 days)
          </h3>
        </div>
        <span className="font-mono text-xs text-muted-foreground">
          Suma: <span className="font-semibold text-foreground">{total.toLocaleString()} pts</span>
        </span>
      </div>

      <div className="mt-4 h-52 w-full min-h-[12rem]">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={data}
            margin={{ top: 4, right: 4, left: -20, bottom: 0 }}
          >
            <defs>
              <linearGradient id="pointsLineGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(145, 95%, 65%)" stopOpacity={0.35} />
                <stop offset="100%" stopColor="hsl(145, 95%, 65%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="hsl(0, 0%, 12%)"
              vertical={false}
            />
            <XAxis
              dataKey="dayName"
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
            <Tooltip content={<ChartTooltip />} />
            <Area
              type="monotone"
              dataKey="points"
              fill="url(#pointsLineGradient)"
              stroke="none"
            />
            <Line
              type="monotone"
              dataKey="points"
              stroke="hsl(145, 95%, 65%)"
              strokeWidth={2}
              dot={{
                r: 3,
                fill: "hsl(145, 95%, 65%)",
                stroke: "hsl(0, 0%, 0%)",
                strokeWidth: 2,
              }}
              activeDot={{
                r: 5,
                fill: "hsl(145, 95%, 65%)",
                stroke: "hsl(0, 0%, 0%)",
                strokeWidth: 2,
              }}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
