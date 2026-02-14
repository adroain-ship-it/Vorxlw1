export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"
import { computeThroughput } from "@/lib/throughput"

const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? process.env.ADMIN_EMAIL ?? ""

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    const token = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null
    if (!token || !adminEmail.trim()) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !anonKey) {
      return NextResponse.json({ error: "Missing Supabase config" }, { status: 500 })
    }

    const supabaseAnon = createClient(url, anonKey)
    const { data: { user }, error: userError } = await supabaseAnon.auth.getUser(token)
    if (userError || !user?.email) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }
    if (user.email.toLowerCase() !== adminEmail.trim().toLowerCase()) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    if (!serviceRoleKey) {
      return NextResponse.json(
        { error: "Admin stats require SUPABASE_SERVICE_ROLE_KEY in .env.local" },
        { status: 503 }
      )
    }

    const supabaseAdmin = createClient(url, serviceRoleKey, { auth: { persistSession: false } })

    const [profilesRes, activeRes, pointsRes] = await Promise.all([
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("is_active", true),
      supabaseAdmin.from("profiles").select("points"),
    ])

    const total_users = typeof profilesRes.count === "number" ? profilesRes.count : 0
    const active_miners = typeof activeRes.count === "number" ? activeRes.count : 0
    const total_points_mined = (pointsRes.data ?? []).reduce((sum, row) => sum + (Number(row.points) || 0), 0)

    const throughput = computeThroughput(active_miners)

    return NextResponse.json({
      total_users,
      active_miners,
      total_points_mined,
      total_bandwidth_gbps: throughput.total_bandwidth_gbps,
      daily_capacity_gb: throughput.daily_capacity_gb,
    })
  } catch (e) {
    console.error("admin-stats:", e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
