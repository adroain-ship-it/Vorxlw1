export const dynamic = "force-dynamic"
import { createClient } from "@supabase/supabase-js"
import { NextRequest, NextResponse } from "next/server"

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

const MAX_INVITES = 5

function generateReferralCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  let code = ""
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)]
  }
  return code
}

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

    // Musimy użyć Service Role, żeby odczytać/zaktualizować profil (RLS może blokować anon)
    if (!serviceKey) {
      console.error("referral-info: missing SUPABASE_SERVICE_ROLE_KEY – set in .env.local")
      return NextResponse.json(
        {
          error: "Missing config (SUPABASE_SERVICE_ROLE_KEY). Set in .env.local and restart the server.",
          referral_code: null,
          used_count: 0,
          max_invites: MAX_INVITES,
          can_invite: false,
        },
        { status: 503 }
      )
    }

    const supabase = createClient(url, serviceKey, { auth: { persistSession: false } })

    let { data: profile, error } = await supabase
      .from("profiles")
      .select("referral_code, invite_uses")
      .eq("id", user.id)
      .maybeSingle()

    if (error) {
      console.error("referral-info select:", error.message, error.code)
      const hint = error.message?.includes("referral_code") || error.message?.includes("invite_uses")
        ? " Run Supabase SQL migration: add-invite-only.sql"
        : ""
      return NextResponse.json(
        {
          error: (error.message || "Database error") + hint,
          referral_code: null,
          used_count: 0,
          max_invites: MAX_INVITES,
          can_invite: false,
        },
        { status: 500 }
      )
    }

    if (!profile) {
      return NextResponse.json({
        referral_code: null,
        invite_uses: 0,
        referral_link: null,
        can_invite: false,
        used_count: 0,
        max_invites: MAX_INVITES,
      })
    }

    const existingCode = profile?.referral_code != null ? String(profile.referral_code).trim() : ""

    // Backfill: jeśli profil istnieje ale brak referral_code, wygeneruj i zapisz
    if (!existingCode) {
      let newCode = generateReferralCode()
      for (let attempt = 0; attempt < 20; attempt++) {
        try {
          const { data: clash } = await supabase.from("profiles").select("id").eq("referral_code", newCode).maybeSingle()
          if (!clash) break
        } catch {
          // ignore
        }
        newCode = generateReferralCode()
      }
      const { error: updateErr } = await supabase
        .from("profiles")
        .update({ referral_code: newCode })
        .eq("id", user.id)

      if (updateErr) {
        console.error("referral-info backfill update:", updateErr.message, updateErr.code)
        return NextResponse.json(
          {
            error: "Failed to save code. Run add-invite-only.sql migration in Supabase SQL Editor (columns: referral_code, invite_uses, invited_by).",
            referral_code: null,
            used_count: 0,
            max_invites: MAX_INVITES,
            can_invite: false,
          },
          { status: 500 }
        )
      }
      profile = { ...profile, referral_code: newCode }
    }

    const inviteUsesRaw = profile?.invite_uses
    const used = Math.min(Number(inviteUsesRaw) || 0, MAX_INVITES)
    const canInvite = used < MAX_INVITES
    const origin = request.headers.get("x-forwarded-host") || request.headers.get("host") || ""
    const protocol = request.headers.get("x-forwarded-proto") || "https"
    const baseUrl = origin ? `${protocol === "https" ? "https" : "http"}://${origin}` : ""
    const referralLink = profile.referral_code && baseUrl
      ? `${baseUrl}/invite/${profile.referral_code}`
      : null

    return NextResponse.json({
      referral_code: profile.referral_code ?? null,
      invite_uses: used,
      referral_link: referralLink,
      can_invite: canInvite,
      used_count: used,
      max_invites: MAX_INVITES,
    })
  } catch (e) {
    console.error("referral-info:", e)
    return NextResponse.json(
      { error: "Server error", referral_code: null, invite_uses: 0, referral_link: null, can_invite: false, used_count: 0, max_invites: MAX_INVITES },
      { status: 500 }
    )
  }
}
