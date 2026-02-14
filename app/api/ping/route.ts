export const dynamic = 'force-dynamic';
import { createClient, SupabaseClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { getClientIp, ipToCountryCode } from '@/lib/geo'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

function getSupabase(): SupabaseClient {
  if (serviceKey) {
    return createClient(url, serviceKey, { auth: { persistSession: false } });
  }
  return createClient(url, anonKey);
}

const MIN_SECONDS_BETWEEN_PINGS = 55
const POINTS_PER_PING = 10

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function POST(request: NextRequest) {
  const supabase = getSupabase();
  try {
    const clientIp = getClientIp(request)
    const countryCode = clientIp ? await ipToCountryCode(clientIp) : 'XX'

    const body = await request.json().catch(() => ({}));
    const userId = body.userId

    if (!userId || typeof userId !== 'string') {
      return NextResponse.json(
        { error: 'Missing or invalid userId' },
        { status: 400, headers: corsHeaders() }
      )
    }

    if (clientIp) {
      const { data: other } = await supabase
        .from('profiles')
        .select('id')
        .eq('last_ip', clientIp)
        .neq('id', userId)
        .limit(1)
      if (other && other.length > 0) {
        await supabase
          .from('profiles')
          .update({
            last_ip: clientIp,
            country_code: countryCode,
            last_ping: new Date().toISOString(),
            is_active: false,
          })
          .eq('id', userId)
        return NextResponse.json(
          { success: true, pointsAdded: 0, points: (await supabase.from('profiles').select('points').eq('id', userId).single()).data?.points ?? 0, blocked: 'same_network' },
          { headers: corsHeaders() }
        )
      }
    }

    let { data: profile, error: fetchError } = await supabase
      .from('profiles')
      .select('id, points, last_ping')
      .eq('id', userId)
      .single()

    if (fetchError || !profile) {
      return NextResponse.json(
        { error: 'You need an invite. Join via invite link or code on the dashboard.' },
        { status: 403, headers: corsHeaders() }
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
        .from('points_history')
        .insert({
          user_id: userId,
          points: POINTS_PER_PING,
          created_at: now.toISOString(),
        })

      if (historyError) {
        console.error('points_history save error:', historyError)
        return NextResponse.json(
          { error: 'Failed to save points history' },
          { status: 500, headers: corsHeaders() }
        )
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
        .from('profiles')
        .update(updatePayload)
        .eq('id', userId)
        .select('points')
        .single()

      if (updateError) {
        console.error('Profile update error:', updateError)
        return NextResponse.json(
          { error: 'Failed to update profile' },
          { status: 500, headers: corsHeaders() }
        )
      }

      return NextResponse.json(
        { success: true, pointsAdded: POINTS_PER_PING, points: updated.points },
        { headers: corsHeaders() }
      )
    }

    const throttlePayload: Record<string, unknown> = { last_ping: now.toISOString(), is_active: true }
    if (clientIp) {
      throttlePayload.last_ip = clientIp
      throttlePayload.country_code = countryCode
    }
    await supabase
      .from('profiles')
      .update(throttlePayload)
      .eq('id', userId)

    return NextResponse.json(
      { success: true, pointsAdded: 0, points: profile.points ?? 0 },
      { headers: corsHeaders() }
    )
  } catch (error) {
    console.error('Request processing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500, headers: corsHeaders() }
    )
  }
}
