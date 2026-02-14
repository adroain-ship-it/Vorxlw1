export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextResponse } from "next/server"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const LIMIT = 10

export async function GET() {
  try {
    const supabase = serviceKey
      ? createClient(url, serviceKey, { auth: { persistSession: false } })
      : createClient(url, anonKey)

    const { data: rows, error } = await supabase
      .from("profiles")
      .select("id, points")
      .order("points", { ascending: false })
      .limit(LIMIT)

    if (error) {
      console.error("leaderboard:", error.message)
      return NextResponse.json({ data: [] })
    }

    const data = (rows ?? []).map((row, i) => ({
      rank: i + 1,
      id: row.id,
      points: Number(row.points) ?? 0,
    }))

    return NextResponse.json({ data })
  } catch (err) {
    console.error("leaderboard:", err)
    return NextResponse.json({ data: [] })
  }
}
