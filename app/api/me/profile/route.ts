export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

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

    if (error) {
      console.error("api/me/profile:", error.message)
      return NextResponse.json({ points: 0, is_active: false, needsInvite: false })
    }

    if (!profile) {
      return NextResponse.json({
        points: 0,
        is_active: false,
        needsInvite: true,
      })
    }

    const now = Date.now()
    const lastPingMs = profile.last_ping ? new Date(profile.last_ping).getTime() : null
    const lastPingMinutesAgo = lastPingMs != null ? (now - lastPingMs) / 60_000 : null
    const consideredActive =
      profile.is_active === true &&
      (lastPingMinutesAgo == null || lastPingMinutesAgo < 10)

    return NextResponse.json({
      points: profile?.points ?? 0,
      is_active: consideredActive,
      needsInvite: false,
    })
  } catch (err) {
    console.error("api/me/profile:", err)
    return NextResponse.json({ points: 0, is_active: false })
  }
}
