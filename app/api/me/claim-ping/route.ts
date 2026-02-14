export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import { getClientIp, ipToCountryCode } from "@/lib/geo"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const MIN_SECONDS_BETWEEN_PINGS = 55
const POINTS_PER_PING = 10

/**
 * Claim points from the dashboard (when extension is connected or dashboard mining is on).
 * Does not depend on extension calling /api/ping.
 */
export async function POST(request: NextRequest) {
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

    const userId = user.id
    if (!serviceKey) {
      console.error("claim-ping: missing SUPABASE_SERVICE_ROLE_KEY – points require Service Role")
      return NextResponse.json(
        { success: false, pointsAdded: 0, points: 0, error: "Missing config. Add SUPABASE_SERVICE_ROLE_KEY to .env.local and restart the server." },
        { status: 503 }
      )
    }
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

    const clientIp = getClientIp(request)
    const countryCode = clientIp ? await ipToCountryCode(clientIp) : "XX"

    if (clientIp) {
      const { data: other } = await supabase
        .from("profiles")
        .select("id")
        .eq("last_ip", clientIp)
        .neq("id", userId)
        .limit(1)
      if (other && other.length > 0) {
        await supabase
          .from("profiles")
          .update({
            last_ip: clientIp,
            country_code: countryCode,
            last_ping: new Date().toISOString(),
            is_active: false,
          })
          .eq("id", userId)
        const { data: p } = await supabase.from("profiles").select("points").eq("id", userId).single()
        return NextResponse.json({
          success: false,
          pointsAdded: 0,
          points: p?.points ?? 0,
          blocked: "same_network",
        })
      }
    }

    let { data: profile, error: fetchError } = await supabase
      .from("profiles")
      .select("id, points, last_ping")
      .eq("id", userId)
      .single()

    if (fetchError || !profile) {
      return NextResponse.json(
        { success: false, pointsAdded: 0, points: 0, error: "You need an invite. Join via invite link or code." },
        { status: 403 }
      )
    }

    const now = new Date()
    const lastPing = profile.last_ping ? new Date(profile.last_ping) : null
    const secondsSinceLastPing = lastPing
      ? (now.getTime() - lastPing.getTime()) / 1000
      : Infinity

    if (secondsSinceLastPing > MIN_SECONDS_BETWEEN_PINGS) {
      const newPoints = (profile.points ?? 0) + POINTS_PER_PING

      const { error: historyError } = await supabase
        .from("points_history")
        .insert({
          user_id: userId,
          points: POINTS_PER_PING,
          created_at: now.toISOString(),
        })

      if (historyError) {
        console.warn("claim-ping: points_history (does not block points)", historyError.message)
      }

      const updatePayload: Record<string, unknown> = {
        points: newPoints,
        last_ping: now.toISOString(),
        is_active: true,
      }
      if (clientIp) {
        updatePayload.last_ip = clientIp
        updatePayload.country_code = countryCode
      }
      const { data: updated, error: updateError } = await supabase
        .from("profiles")
        .update(updatePayload)
        .eq("id", userId)
        .select("points")
        .single()

      if (updateError) {
        console.error("claim-ping: profile update", updateError.message, updateError.code)
        const errMsg = updateError.message || "Unknown database error"
        return NextResponse.json(
          { success: false, pointsAdded: 0, points: profile.points ?? 0, error: `Save error: ${errMsg}. Add columns to profiles table (run supabase-migrations/add-profiles-mining.sql in Supabase SQL Editor).` },
          { status: 500 }
        )
      }

      return NextResponse.json({
        success: true,
        pointsAdded: POINTS_PER_PING,
        points: updated?.points ?? newPoints,
      })
    }

    const throttlePayload: Record<string, unknown> = {
      last_ping: now.toISOString(),
      is_active: true,
    }
    if (clientIp) {
      throttlePayload.last_ip = clientIp
      throttlePayload.country_code = countryCode
    }
    const { error: throttleError } = await supabase
      .from("profiles")
      .update(throttlePayload)
      .eq("id", userId)

    if (throttleError) {
      console.error("claim-ping: throttle update", throttleError.message)
      return NextResponse.json(
        { success: false, pointsAdded: 0, points: profile.points ?? 0, error: `Save error (throttle): ${throttleError.message}` },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      pointsAdded: 0,
      points: profile.points ?? 0,
    })
  } catch (err) {
    console.error("claim-ping:", err)
    return NextResponse.json({ success: false, pointsAdded: 0, points: 0 })
  }
}
