export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

/**
 * Ustawia is_active: false dla zalogowanego użytkownika (gdy node jest wyłączony w rozszerzeniu).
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

    const supabase = serviceKey
      ? createClient(url, serviceKey, { auth: { persistSession: false } })
      : supabaseAnon

    await supabase
      .from("profiles")
      .update({ is_active: false })
      .eq("id", user.id)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("node-pause:", err)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
