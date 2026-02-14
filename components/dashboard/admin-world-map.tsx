"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { useSupabase } from "@/lib/supabase-provider"
import type { User } from "@supabase/supabase-js"
import { getCountryCenter } from "@/lib/country-coordinates"
import { cn } from "@/lib/utils"

type CountryCount = { country_code: string; count: number }

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? ""

/** Nazwy krajów po angielsku (ISO2 -> nazwa) – skrócona lista */
const countryNames: Record<string, string> = {
  PL: "Poland", DE: "Germany", GB: "United Kingdom", US: "United States", FR: "France",
  ES: "Spain", IT: "Italy", NL: "Netherlands", UA: "Ukraine", RU: "Russia", IN: "India",
  CN: "China", BR: "Brazil", CA: "Canada", AU: "Australia", JP: "Japan", KR: "South Korea",
  CZ: "Czechia", SK: "Slovakia", AT: "Austria", CH: "Switzerland", SE: "Sweden", NO: "Norway",
  PT: "Portugal", GR: "Greece", RO: "Romania", HU: "Hungary", TR: "Turkey", IE: "Ireland",
  BE: "Belgium", AR: "Argentina", MX: "Mexico", CO: "Colombia", CL: "Chile", PE: "Peru",
  ZA: "South Africa", NG: "Nigeria", EG: "Egypt", IL: "Israel", SA: "Saudi Arabia", AE: "UAE",
  SG: "Singapore", MY: "Malaysia", TH: "Thailand", VN: "Vietnam", ID: "Indonesia", PH: "Philippines",
}

function getCountryName(code: string): string {
  return countryNames[code.toUpperCase()] ?? code
}

/** Projekcja [lat, lng] na procenty (equirectangular): left %, top % */
function project(lat: number, lng: number): { left: number; top: number } {
  const left = ((lng + 180) / 360) * 100
  const top = ((90 - lat) / 180) * 100
  return { left, top }
}

export function AdminWorldMap({ user }: { user: User | null }) {
  const supabase = useSupabase()
  const [byCountry, setByCountry] = useState<CountryCount[]>([])
  const [loading, setLoading] = useState(true)
  const [tooltip, setTooltip] = useState<{ name: string; count: number; x: number; y: number } | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const isAdmin = Boolean(
    ADMIN_EMAIL.trim() && user?.email && user.email.toLowerCase() === ADMIN_EMAIL.trim().toLowerCase()
  )

  const fetchData = useCallback(async () => {
    if (!supabase || !user) return
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) return
    try {
      const res = await fetch("/api/admin/nodes-by-country", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) return
      const body = await res.json()
      setByCountry(Array.isArray(body.by_country) ? body.by_country : [])
    } catch {
      setByCountry([])
    } finally {
      setLoading(false)
    }
  }, [supabase, user])

  useEffect(() => {
    if (!isAdmin || !supabase || !user) {
      setLoading(false)
      return
    }
    fetchData()
    const interval = setInterval(fetchData, 15_000)
    return () => clearInterval(interval)
  }, [isAdmin, supabase, user, fetchData])

  if (!isAdmin) return null

  const markers = byCountry
    .map(({ country_code, count }) => {
      const center = getCountryCenter(country_code)
      if (!center) return null
      const [lat, lng] = center
      const { left, top } = project(lat, lng)
      return { country_code, count, left, top, name: getCountryName(country_code) }
    })
    .filter(Boolean) as { country_code: string; count: number; left: number; top: number; name: string }[]

  const maxCount = Math.max(1, ...markers.map((m) => m.count))

  return (
    <div className="mt-4 rounded-xl border border-primary/15 bg-black/30 p-3">
      <p className="mb-2 font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
        Nodes by country · hover for count
      </p>
      <div
        ref={containerRef}
        className="relative h-[280px] w-full overflow-hidden rounded-lg bg-[#0d1117]"
        style={{ aspectRatio: "2/1" }}
      >
        {/* World map background (equirectangular) */}
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/8/83/Equirectangular_projection_SW.jpg"
          alt=""
          className="absolute inset-0 h-full w-full object-cover opacity-20"
        />

        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center font-mono text-xs text-muted-foreground">
            Loading…
          </div>
        ) : (
          <>
            {markers.map((m) => {
              const r = 4 + (m.count / maxCount) * 8
              return (
                <div
                  key={m.country_code}
                  className="absolute -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-2 border-primary/80 bg-primary shadow-lg transition-transform hover:scale-125"
                  style={{
                    left: `${m.left}%`,
                    top: `${m.top}%`,
                    width: r * 2,
                    height: r * 2,
                    minWidth: 8,
                    minHeight: 8,
                  }}
                  onMouseEnter={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect()
                    if (rect) {
                      setTooltip({
                        name: m.name,
                        count: m.count,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      })
                    }
                  }}
                  onMouseMove={(e) => {
                    const rect = containerRef.current?.getBoundingClientRect()
                    if (rect)
                      setTooltip((t) =>
                        t ? { ...t, x: e.clientX - rect.left, y: e.clientY - rect.top } : null
                      )
                  }}
                  onMouseLeave={() => setTooltip(null)}
                />
              )
            })}
            {tooltip && (
              <div
                className="pointer-events-none absolute z-10 rounded border border-primary/30 bg-card px-2 py-1.5 font-mono text-xs text-foreground shadow-lg"
                style={{
                  left: tooltip.x + 12,
                  top: tooltip.y + 8,
                }}
              >
                <span className="font-semibold text-primary">{tooltip.name}</span>
                <span className="ml-1.5 text-muted-foreground">
                  {tooltip.count} node{tooltip.count !== 1 ? "s" : ""}
                </span>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
