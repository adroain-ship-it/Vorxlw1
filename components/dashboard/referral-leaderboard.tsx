"use client"

import { Trophy, Gift } from "lucide-react"

export function ReferralLeaderboard() {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Gift className="h-4 w-4 text-muted-foreground" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Top 10 Referral
          </h3>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
          Kto najlepiej zarabia na zaproszeniach
        </span>
      </div>
      <div className="flex flex-col items-center justify-center rounded-lg bg-secondary/30 py-10 text-center">
        <Trophy className="h-8 w-8 text-muted-foreground/50" />
        <p className="mt-2 font-mono text-sm text-muted-foreground">No data</p>
        <p className="mt-1 font-mono text-[10px] text-muted-foreground/80">
          Ranking will appear when users start earning points from invites.
        </p>
      </div>
    </div>
  )
}
