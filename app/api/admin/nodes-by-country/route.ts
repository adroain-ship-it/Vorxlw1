export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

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
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!url || !anonKey || !serviceKey) {
      return NextResponse.json({ error: "Missing config" }, { status: 500 })
    }

    const supabaseAnon = createClient(url, anonKey)
    const { data: { user }, error: userError } = await supabaseAnon.auth.getUser(token)
    if (userError || !user?.email) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 })
    }
    if (user.email.toLowerCase() !== adminEmail.trim().toLowerCase()) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

    const { data: rows, error } = await supabase
      .from("profiles")
      .select("country_code")
      .not("country_code", "is", null)
      .neq("country_code", "XX")

    if (error) {
      console.error("admin nodes-by-country:", error)
      return NextResponse.json({ by_country: [] })
    }

    const countByCode: Record<string, number> = {}
    for (const row of rows ?? []) {
      const code = (row.country_code ?? "").toString().toUpperCase().slice(0, 2)
      if (!code) continue
      countByCode[code] = (countByCode[code] ?? 0) + 1
    }

    const by_country = Object.entries(countByCode).map(([country_code, count]) => ({
      country_code,
      count,
    }))

    return NextResponse.json({ by_country })
  } catch (e) {
    console.error("admin nodes-by-country:", e)
    return NextResponse.json({ by_country: [] })
  }
}
