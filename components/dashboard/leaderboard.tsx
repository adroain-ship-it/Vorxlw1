"use client"

import { useState, useEffect } from "react"
import { Trophy } from "lucide-react"

type Row = { rank: number; id: string; points: number }

export function Leaderboard() {
  const [data, setData] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    fetch("/api/leaderboard")
      .then((res) => (res.ok ? res.json() : { data: [] }))
      .then((body) => {
        if (!cancelled && Array.isArray(body?.data)) setData(body.data)
      })
      .catch(() => {
        if (!cancelled) setData([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => { cancelled = true }
  }, [])

  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Trophy className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Top Nodes
          </h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Global
        </span>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-lg bg-secondary/30 py-10">
          <p className="font-mono text-xs text-muted-foreground">Loading…</p>
        </div>
      ) : data.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg bg-secondary/30 py-10 text-center">
          <p className="font-mono text-sm text-muted-foreground">No data</p>
          <p className="mt-1 font-mono text-[10px] text-muted-foreground/80">
            Ranking will appear when users start earning points.
          </p>
        </div>
      ) : (
        <ul className="space-y-2">
          {data.map((row) => (
            <li
              key={row.id}
              className="flex items-center justify-between rounded-lg border border-border/50 bg-secondary/20 px-3 py-2"
            >
              <span className="font-mono text-xs text-muted-foreground">
                #{row.rank} <span className="text-foreground/80">{row.id.slice(0, 8)}…</span>
              </span>
              <span className="font-mono text-sm font-semibold text-primary">
                {row.points.toLocaleString()} pts
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
