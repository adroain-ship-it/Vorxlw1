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
import { TrendingUp } from "lucide-react"
import { cn } from "@/lib/utils"

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const
const placeholderData = DAY_NAMES.map((day) => ({ day, points: 0 }))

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

interface ReferralEarningsChartProps {
  userId?: string | null
}

export function ReferralEarningsChart({ userId }: ReferralEarningsChartProps) {
  const [range, setRange] = useState<Range>("7d")
  const [data, setData] = useState<{ day: string; points: number }[]>(placeholderData)

  useEffect(() => {
    if (!userId) {
      setData(placeholderData)
      return
    }
    let cancelled = false
    fetch(
      `/api/referral/invited-earnings?userId=${encodeURIComponent(userId)}&range=${range}`
    )
      .then((res) => res.json())
      .then((body) => {
        if (cancelled) return
        if (body.data?.length) {
          setData(
            body.data.map((d: { day: string; points: number }) => ({
              day: d.day,
              points: d.points,
            }))
          )
        } else {
          setData(placeholderData)
        }
      })
      .catch(() => {
        if (!cancelled) setData(placeholderData)
      })
    return () => {
      cancelled = true
    }
  }, [userId, range])

  const total = data.reduce((s, d) => s + d.points, 0)
  const rangeLabel = range === "1d" ? "1 day" : range === "7d" ? "7 days" : "30 days"

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Zarobki zaproszonych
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
      <div className="flex justify-end">
        <span className="font-mono text-xs text-muted-foreground">
          Suma ({rangeLabel}):{" "}
          <span className="text-foreground">{total.toLocaleString()} pts</span>
        </span>
      </div>
      <div className="mt-4 h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="referralGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(145, 95%, 65%)" stopOpacity={0.3} />
                <stop offset="100%" stopColor="hsl(145, 95%, 65%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(0, 0%, 12%)" vertical={false} />
            <XAxis
              dataKey="day"
              tick={{ fontSize: 11, fill: "hsl(0, 0%, 50%)", fontFamily: "var(--font-geist-mono)" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "hsl(0, 0%, 50%)", fontFamily: "var(--font-geist-mono)" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="points"
              stroke="hsl(145, 95%, 65%)"
              strokeWidth={2}
              fill="url(#referralGradient)"
              dot={false}
              activeDot={{ r: 4, fill: "hsl(145, 95%, 65%)", stroke: "hsl(0, 0%, 0%)", strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
