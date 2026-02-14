import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const

export const dynamic = "force-dynamic"

/**
 * Zwraca zagregowane zarobki (punkty) zaproszonych użytkowników w wybranym okresie.
 * Gdy w bazie będzie tabela referrals + points_history zaproszonych, można tu
 * zsumować punkty po referred_user_id gdzie referrer_id = userId.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("userId")
    const range = searchParams.get("range") || "7d"

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 })
    }

    const now = new Date()
    let daysBack = 7
    if (range === "1d") daysBack = 1
    else if (range === "30d") daysBack = 30
    const since = new Date(now)
    since.setDate(since.getDate() - daysBack)
    const sinceIso = since.toISOString()

    // Placeholder: no referrals / invited earnings table – return zeros
    const byDay: Record<string, number> = {}
    const today = new Date()
    for (let i = 0; i < daysBack; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - (daysBack - 1 - i))
      byDay[d.toISOString().slice(0, 10)] = 0
    }
    const orderedKeys = Object.keys(byDay).sort()
    const data = orderedKeys.map((dateKey) => {
      const d = new Date(dateKey)
      return {
        day: DAY_NAMES[d.getDay()],
        date: dateKey,
        points: 0,
      }
    })

    return NextResponse.json({ data })
  } catch (error) {
    console.error("referral invited-earnings:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
