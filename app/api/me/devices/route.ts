export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import { getClientIp, ipToCountryCode } from "@/lib/geo"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

/** User device/node: online, last activity, total earned, country (IP) */
export type DeviceRow = {
  id: string
  name: string
  online: boolean
  last_seen: string | null
  total_earned: number
  country_code: string | null
  blocked_same_network?: boolean
}

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabaseAnon = createClient(url, anonKey)
    const { data: { user }, error: userError } = await supabaseAnon.auth.getUser(token)
    if (userError || !user?.id) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }

    const supabase = serviceKey
      ? createClient(url, serviceKey, { auth: { persistSession: false } })
      : supabaseAnon

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("points, is_active, last_ping")
      .eq("id", user.id)
      .maybeSingle()

    if (error || !profile) {
      return NextResponse.json({ devices: [] })
    }

    const now = new Date()
    const lastPing = profile.last_ping ? new Date(profile.last_ping) : null
    const lastSeenMinutesAgo = lastPing
      ? Math.floor((now.getTime() - lastPing.getTime()) / 60_000)
      : null
    const online =
      profile.is_active === true &&
      (lastSeenMinutesAgo !== null && lastSeenMinutesAgo < 10)

    let countryCode: string | null = null
    let blockedSameNetwork = false
    let lastIp: string | null = null
    try {
      const { data: fullProfile } = await supabase
        .from("profiles")
        .select("country_code, last_ip")
        .eq("id", user.id)
        .maybeSingle()
      if (fullProfile?.country_code && fullProfile.country_code !== "XX") {
        countryCode = fullProfile.country_code
      }
      if (fullProfile?.last_ip) {
        lastIp = fullProfile.last_ip
        const { data: other } = await supabase
          .from("profiles")
          .select("id")
          .eq("last_ip", fullProfile.last_ip)
          .neq("id", user.id)
          .limit(1)
        blockedSameNetwork = Boolean(other && other.length > 0)
      }
    } catch {
      // Kolumny country_code / last_ip mogą nie istnieć (migracja nie uruchomiona)
    }

    // Gdy mamy IP (z profilu lub z bieżącego requestu) ale brak kraju – rozwiąż z IP, żeby flaga się pokazała
    const ipToResolve = lastIp || getClientIp(request)
    if (ipToResolve && (!countryCode || countryCode === "XX")) {
      const resolved = await ipToCountryCode(ipToResolve)
      if (resolved !== "XX") {
        countryCode = resolved
        if (lastIp) {
          try {
            await supabase
              .from("profiles")
              .update({ country_code: resolved })
              .eq("id", user.id)
          } catch {
            // kolumna może nie istnieć
          }
        }
      }
    }

    const devices: DeviceRow[] = [
      {
        id: "node-1",
        name: "Node 1",
        online: online && !blockedSameNetwork,
        last_seen: profile.last_ping ?? null,
        total_earned: Number(profile.points) || 0,
        country_code: countryCode,
        blocked_same_network: blockedSameNetwork,
      },
    ]

    return NextResponse.json({ devices })
  } catch (err) {
    console.error("api/me/devices:", err)
    return NextResponse.json({ devices: [] })
  }
}
