"use client"

import { useEffect, useState, useRef } from "react"
import { TrendingUp } from "lucide-react"

export function PointsCounter() {
  const [points, setPoints] = useState(1_284_739)
  const prevPoints = useRef(points)
  const [animatingDigits, setAnimatingDigits] = useState<Set<number>>(new Set())

  useEffect(() => {
    const interval = setInterval(() => {
      prevPoints.current = points
      setPoints((p) => {
        const increment = Math.floor(Math.random() * 15) + 3
        return p + increment
      })
    }, 2000)
    return () => clearInterval(interval)
  }, [points])

  useEffect(() => {
    const prevStr = prevPoints.current.toLocaleString()
    const currStr = points.toLocaleString()
    const changed = new Set<number>()
    for (let i = 0; i < currStr.length; i++) {
      if (prevStr[i] !== currStr[i]) changed.add(i)
    }
    setAnimatingDigits(changed)
    const timer = setTimeout(() => setAnimatingDigits(new Set()), 150)
    return () => clearTimeout(timer)
  }, [points])

  const formatted = points.toLocaleString()

  return (
    <div className="relative overflow-hidden rounded-xl border border-border bg-card p-6 md:p-8">
      {/* Subtle scan line effect */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.03]">
        <div
          className="absolute inset-x-0 h-px bg-primary"
          style={{
            animation: "scan-line 4s linear infinite",
          }}
        />
      </div>

      <div className="relative">
        <div className="mb-2 flex items-center gap-2">
          <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Accumulated Points
          </span>
          <TrendingUp className="h-3.5 w-3.5 text-primary" />
        </div>

        <div className="flex items-baseline gap-1">
          <span className="glow-emerald font-mono text-5xl font-bold tracking-tight text-primary md:text-7xl">
            {formatted.split("").map((char, i) => (
              <span
                key={`${i}-${char}`}
                className={
                  animatingDigits.has(i)
                    ? "counter-digit inline-block"
                    : "inline-block"
                }
              >
                {char}
              </span>
            ))}
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-xs text-primary">
            +12.4%
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            vs. last 24h
          </span>
        </div>
      </div>
    </div>
  )
}
