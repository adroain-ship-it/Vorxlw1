export const dynamic = 'force-dynamic'
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

function getSupabase(service = false): SupabaseClient {
  if (service && serviceKey) {
    return createClient(url, serviceKey, { auth: { persistSession: false } })
  }
  return createClient(url, anonKey)
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    let userId = searchParams.get('userId')
    const range = (searchParams.get('range') || '7d').toLowerCase() as string

    const authHeader = request.headers.get('authorization')
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
    if (token && !userId) {
      const supabaseAnon = createClient(url, anonKey)
      const { data: { user } } = await supabaseAnon.auth.getUser(token)
      if (user?.id) userId = user.id
    }

    if (!userId) {
      return NextResponse.json({ error: 'Missing userId or token' }, { status: 400 })
    }

    const supabase = getSupabase(true)

    const now = new Date()
    let daysBack = 7
    if (range === '1d') daysBack = 1
    else if (range === '30d') daysBack = 30
    const since = new Date(now)
    since.setHours(0, 0, 0, 0)
    since.setDate(since.getDate() - (daysBack - 1))
    const sinceIso = since.toISOString()

    const { data: rows, error } = await supabase
      .from('points_history')
      .select('points, created_at')
      .eq('user_id', userId)
      .gte('created_at', sinceIso)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('earnings-history: points_history error', error.message, error.code)
      return NextResponse.json({ data: [] })
    }

    const byDay: Record<string, number> = {}
    const today = new Date()
    for (let i = 0; i < daysBack; i++) {
      const d = new Date(today)
      d.setDate(d.getDate() - (daysBack - 1 - i))
      const key = d.toISOString().slice(0, 10)
      byDay[key] = 0
    }

    for (const row of rows ?? []) {
      const rawAt = row?.created_at
      const dateKey = typeof rawAt === 'string' ? rawAt.slice(0, 10) : rawAt ? new Date(rawAt).toISOString().slice(0, 10) : null
      if (dateKey && dateKey in byDay) {
        byDay[dateKey] += Number(row?.points) || 0
      }
    }

    const orderedKeys = Object.keys(byDay).sort()
    const todayKey = today.toISOString().slice(0, 10)
    const data = orderedKeys.map((dateKey) => {
      const d = new Date(dateKey)
      const isToday = dateKey === todayKey
      return {
        day: daysBack === 1 && isToday ? "Today" : DAY_NAMES[d.getDay()],
        date: dateKey,
        points: byDay[dateKey],
      }
    })

    return NextResponse.json({ data })
  } catch (err) {
    console.error('earnings-history:', err)
    return NextResponse.json({ data: [] })
  }
}
