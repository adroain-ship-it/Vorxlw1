"use client"

import { RequireAuth } from "@/components/dashboard/require-auth"
import { Leaderboard } from "@/components/dashboard/leaderboard"

export default function LeaderboardPage() {
  return (
    <RequireAuth>
      <div className="mx-auto max-w-6xl">
        <h1 className="font-mono text-lg font-bold text-foreground">Leaderboard</h1>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
          User ranking by points
        </p>
        <section className="mt-4" aria-label="Leaderboard">
          <Leaderboard />
        </section>
      </div>
    </RequireAuth>
  )
}
