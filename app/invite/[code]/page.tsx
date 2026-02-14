"use client"

import { useEffect } from "react"
import { useRouter, useParams } from "next/navigation"

const REF_STORAGE_KEY = "vortex_invite_ref"

/**
 * /invite/[code] – zapisuje kod w localStorage i przekierowuje na stronę główną z ?ref=...
 * Dzięki temu po OAuth redirect użytkownik nadal ma dostęp do kodu.
 */
export default function InvitePage() {
  const router = useRouter()
  const params = useParams()
  const code = typeof params?.code === "string" ? params.code.trim() : ""

  useEffect(() => {
    if (typeof window === "undefined" || !code) {
      router.replace("/")
      return
    }
    try {
      localStorage.setItem(REF_STORAGE_KEY, code.toUpperCase())
    } catch {
      // ignore
    }
    router.replace(`/?ref=${encodeURIComponent(code)}`)
  }, [code, router])

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="font-mono text-sm text-muted-foreground">Redirecting…</p>
    </div>
  )
}
