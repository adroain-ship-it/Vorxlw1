export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

/**
 * Zwraca liczbę aktywnych node'ów z unikalnych IP (1 node = 1 ruter).
 * Tylko node'e z różnych IP są liczone – z tej samej sieci nie dodajemy.
 */
export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null
    if (!token) {
      return NextResponse.json({ count: 0 })
    }

    const supabaseAnon = createClient(url, anonKey)
    const { data: { user }, error: userError } = await supabaseAnon.auth.getUser(token)
    if (userError || !user?.id) {
      return NextResponse.json({ count: 0 })
    }

    const supabase = serviceKey
      ? createClient(url, serviceKey, { auth: { persistSession: false } })
      : supabaseAnon

    const { data: profile, error } = await supabase
      .from("profiles")
      .select("is_active, last_ping")
      .eq("id", user.id)
      .maybeSingle()

    if (error || !profile) {
      return NextResponse.json({ count: 0 })
    }

    const now = new Date()
    const lastPing = profile.last_ping ? new Date(profile.last_ping) : null
    const lastSeenMinutesAgo = lastPing
      ? Math.floor((now.getTime() - lastPing.getTime()) / 60_000)
      : null
    const online =
      profile.is_active === true &&
      (lastSeenMinutesAgo !== null && lastSeenMinutesAgo < 10)

    let blockedSameNetwork = false
    try {
      const { data: fullProfile } = await supabase
        .from("profiles")
        .select("last_ip")
        .eq("id", user.id)
        .maybeSingle()
      if (fullProfile?.last_ip) {
        const { data: other } = await supabase
          .from("profiles")
          .select("id")
          .eq("last_ip", fullProfile.last_ip)
          .neq("id", user.id)
          .limit(1)
        blockedSameNetwork = Boolean(other && other.length > 0)
      }
    } catch {
      // kolumny mogą nie istnieć
    }

    const count = online && !blockedSameNetwork ? 1 : 0
    return NextResponse.json({ count })
  } catch (err) {
    console.error("active-nodes-count:", err)
    return NextResponse.json({ count: 0 })
  }
}
