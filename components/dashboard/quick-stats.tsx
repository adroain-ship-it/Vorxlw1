"use client"

import { Cpu, HardDrive, Thermometer, Gauge } from "lucide-react"

const stats = [
  { icon: Cpu, label: "CPU Usage" },
  { icon: HardDrive, label: "Storage" },
  { icon: Thermometer, label: "Temp" },
  { icon: Gauge, label: "Bandwidth" },
]

export function QuickStats() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-xl border border-border bg-card p-4"
        >
          <div className="mb-2 flex items-center gap-2">
            <stat.icon className="h-3.5 w-3.5 text-muted-foreground" />
            <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
              {stat.label}
            </span>
          </div>
          <span className="font-mono text-lg font-bold text-muted-foreground">—</span>
        </div>
      ))}
    </div>
  )
}
