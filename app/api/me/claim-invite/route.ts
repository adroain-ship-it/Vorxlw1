export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

const MAX_INVITES = 5

function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

/**
 * Invite-only join. Creates user profile when a valid invite code is provided
 * i referrer ma mniej niż 5 wykorzystanych zaproszeń.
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

    const body = await request.json().catch(() => ({}))
    const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : ""

    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

    // Czy użytkownik ma już profil?
    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle()

    if (existing) {
      return NextResponse.json({ ok: true, alreadyClaimed: true })
    }

    // Pierwszy użytkownik w systemie: dozwól bez kodu (bootstrap)
    const { count: totalProfiles } = await supabase
      .from("profiles")
      .select("id", { count: "exact", head: true })
    if (totalProfiles === 0 && !code) {
      let newCode = generateReferralCode()
      while (true) {
        const { data: clash } = await supabase.from("profiles").select("id").eq("referral_code", newCode).maybeSingle()
        if (!clash) break
        newCode = generateReferralCode()
      }
      const { error: insertErr } = await supabase.from("profiles").upsert({
        id: user.id,
        points: 0,
        last_ping: null,
        is_active: false,
        referral_code: newCode,
        invited_by: null,
        invite_uses: 0,
      }, { onConflict: "id" })
      if (insertErr) {
        console.error("claim-invite bootstrap:", insertErr)
        return NextResponse.json({ error: "Failed to create account" }, { status: 500 })
      }
      return NextResponse.json({ ok: true })
    }

    if (!code) {
      return NextResponse.json(
        { error: "You need an invite code to join" },
        { status: 400 }
      )
    }

    // Znajdź referrera po referral_code
    const { data: referrer, error: refError } = await supabase
      .from("profiles")
      .select("id, invite_uses")
      .eq("referral_code", code)
      .maybeSingle()

    if (refError || !referrer) {
      return NextResponse.json(
        { error: "Invalid or expired invite code" },
        { status: 400 }
      )
    }

    if (referrer.id === user.id) {
      return NextResponse.json(
        { error: "You cannot use your own code" },
        { status: 400 }
      )
    }

    if ((referrer.invite_uses ?? 0) >= MAX_INVITES) {
      return NextResponse.json(
        { error: "This invite link/code has already been used (max 5 invites)" },
        { status: 400 }
      )
    }

    let newCode = generateReferralCode()
    while (true) {
      const { data: clash } = await supabase.from("profiles").select("id").eq("referral_code", newCode).maybeSingle()
      if (!clash) break
      newCode = generateReferralCode()
    }

    const { error: insertErr } = await supabase.from("profiles").upsert(
      {
        id: user.id,
        points: 0,
        last_ping: null,
        is_active: false,
        referral_code: newCode,
        invited_by: referrer.id,
        invite_uses: 0,
      },
      { onConflict: "id" }
    )

    if (insertErr) {
      console.error("claim-invite insert:", insertErr)
      return NextResponse.json({ error: "Failed to create account" }, { status: 500 })
    }

    const { error: updateErr } = await supabase
      .from("profiles")
      .update({ invite_uses: (referrer.invite_uses ?? 0) + 1 })
      .eq("id", referrer.id)

    if (updateErr) {
      console.error("claim-invite update referrer:", updateErr)
      return NextResponse.json({ error: "Error saving invite" }, { status: 500 })
    }

    return NextResponse.json({ ok: true })
  } catch (e) {
    console.error("claim-invite:", e)
    return NextResponse.json({ error: "Server error" }, { status: 500 })
  }
}
