"use client"

import { useState, useEffect, useCallback } from "react"
import { Copy, Check, Users, Gift } from "lucide-react"
import { useSupabase } from "@/lib/supabase-provider"

interface ReferralInfo {
  referral_code: string | null
  referral_link: string | null
  used_count: number
  max_invites: number
  can_invite: boolean
}

export function ReferralCard() {
  const supabase = useSupabase()
  const [info, setInfo] = useState<ReferralInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [apiError, setApiError] = useState<string | null>(null)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)

  const fetchInfo = useCallback(async () => {
    if (!supabase) return
    setApiError(null)
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) {
      setLoading(false)
      return
    }
    try {
      const res = await fetch("/api/me/referral-info", {
        headers: { Authorization: `Bearer ${token}` },
      })
      const data = await res.json().catch(() => ({}))
      if (res.ok && data) {
        const origin = typeof window !== "undefined" ? window.location.origin : ""
        const link = data.referral_code && origin ? `${origin}/invite/${data.referral_code}` : data.referral_link ?? null
        setInfo({
          referral_code: data.referral_code ?? null,
          referral_link: link ?? null,
          used_count: data.used_count ?? 0,
          max_invites: data.max_invites ?? 5,
          can_invite: data.can_invite !== false,
        })
        if (!data.referral_code && data.error) setApiError(data.error)
      } else {
        setApiError(data?.error || res.statusText || "Load error")
        setInfo((prev) => prev ?? {
          referral_code: null,
          referral_link: null,
          used_count: 0,
          max_invites: 5,
          can_invite: false,
        })
      }
    } catch (e) {
      setApiError("Connection error")
      setInfo(null)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    fetchInfo()
  }, [fetchInfo])

  const referralLink = info?.referral_link ?? (info?.referral_code && typeof window !== "undefined" ? `${window.location.origin}/invite/${info.referral_code}` : null) ?? "—"
  const referralCode = info?.referral_code ?? "—"
  const canCopy = (info?.can_invite ?? true) && referralLink !== "—"

  const handleCopyLink = async () => {
    if (referralLink === "—" || !canCopy) return
    try {
      await navigator.clipboard.writeText(referralLink)
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      setCopiedLink(true)
      setTimeout(() => setCopiedLink(false), 2000)
    }
  }

  const handleCopyCode = async () => {
    if (referralCode === "—" || !canCopy) return
    try {
      await navigator.clipboard.writeText(referralCode)
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    } catch {
      setCopiedCode(true)
      setTimeout(() => setCopiedCode(false), 2000)
    }
  }

  return (
    <div className="glass-card box-glow-emerald relative flex h-full flex-col overflow-hidden rounded-xl p-5">
      <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/5 blur-2xl" />

      <div className="relative">
        <div className="mb-4 flex items-center gap-2">
          <Gift className="h-4 w-4 text-primary" />
          <h3 className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            Invite friends
          </h3>
        </div>

        <div className="mb-4 rounded-lg bg-secondary/40 px-3 py-3 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-primary" />
            <span className="glow-emerald-sm font-mono text-2xl font-bold text-primary">
              {loading ? "…" : info ? `${info.used_count} / ${info.max_invites}` : "—"}
            </span>
          </div>
          <span className="mt-1 block font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Invites used (max 5)
          </span>
        </div>

        {info && info.used_count >= info.max_invites && (
          <p className="mb-3 font-mono text-[10px] text-muted-foreground">
            You have used all 5 invites. The link and code no longer accept new users.
          </p>
        )}
        {apiError && (
          <div className="mb-3 rounded border border-destructive/40 bg-destructive/10 px-3 py-2">
            <p className="font-mono text-[10px] text-destructive">{apiError}</p>
            <p className="mt-1 font-mono text-[10px] text-muted-foreground">
              Add <code className="rounded bg-muted px-1">SUPABASE_SERVICE_ROLE_KEY</code> to .env.local (from Supabase → Project Settings → API). Run <code className="rounded bg-muted px-1">add-invite-only.sql</code> in Supabase SQL Editor.
            </p>
            <button
              type="button"
              onClick={() => { setLoading(true); fetchInfo(); }}
              className="mt-2 font-mono text-xs text-primary underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}
        {info && info.used_count < info.max_invites && !info.referral_code && !apiError && !loading && (
          <div className="mb-3 flex items-center gap-2">
            <p className="font-mono text-[10px] text-muted-foreground">
              Link and code are not available.
            </p>
            <button
              type="button"
              onClick={() => { setLoading(true); fetchInfo(); }}
              className="font-mono text-xs text-primary underline hover:no-underline"
            >
              Retry
            </button>
          </div>
        )}
        {info && !info.referral_code && !apiError && loading && (
          <p className="mb-3 font-mono text-[10px] text-muted-foreground">
            Loading link and code…
          </p>
        )}

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex-1 overflow-hidden rounded-lg bg-secondary/60 px-3 py-2.5">
              <span className="block truncate font-mono text-xs text-muted-foreground">
                Link: {!apiError && loading && !info?.referral_code ? "loading…" : referralLink}
              </span>
            </div>
            <button
              onClick={handleCopyLink}
              disabled={!canCopy || referralLink === "—"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
              aria-label="Copy link"
            >
              {copiedLink ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 overflow-hidden rounded-lg bg-secondary/60 px-3 py-2.5">
              <span className="block truncate font-mono text-xs uppercase tracking-wider text-muted-foreground">
                Code: {!apiError && loading && !info?.referral_code ? "loading…" : referralCode}
              </span>
            </div>
            <button
              onClick={handleCopyCode}
              disabled={!canCopy || referralCode === "—"}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-50 disabled:pointer-events-none"
              aria-label="Copy code"
            >
              {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {(copiedLink || copiedCode) && (
          <span className="mt-2 block font-mono text-xs text-primary">Skopiowano do schowka</span>
        )}
      </div>
    </div>
  )
}
