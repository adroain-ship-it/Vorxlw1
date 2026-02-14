import { NextRequest } from "next/server"

const CACHE_TTL_MS = 60 * 60 * 1000 // 1h
const ipCache = new Map<string, { code: string; ts: number }>()

/**
 * Pobiera adres IP klienta z nagłówków (za proxy/CDN).
 */
export function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for")
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim()
    if (first) return first
  }
  const real = request.headers.get("x-real-ip")
  if (real) return real.trim()
  return null
}

/**
 * Zwraca kod kraju (ISO 3166-1 alpha-2) dla IP.
 * Używa ip-api.com (darmowe, bez klucza; limit ~45/min).
 * Dla localhost/private IP zwraca "XX".
 */
export async function ipToCountryCode(ip: string | null): Promise<string> {
  if (!ip || ip === "127.0.0.1" || ip === "::1" || ip.startsWith("192.168.") || ip.startsWith("10.")) {
    return "XX"
  }
  const cached = ipCache.get(ip)
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) return cached.code
  try {
    const res = await fetch(`http://ip-api.com/json/${encodeURIComponent(ip)}?fields=countryCode`, {
      signal: AbortSignal.timeout(3000),
    })
    if (!res.ok) return "XX"
    const data = (await res.json()) as { countryCode?: string }
    const code = (data.countryCode ?? "XX").toUpperCase().slice(0, 2)
    ipCache.set(ip, { code, ts: Date.now() })
    return code
  } catch {
    return "XX"
  }
}

/**
 * Zamienia kod kraju (np. "PL") na emoji flagi (🇵🇱).
 */
export function countryCodeToFlag(code: string): string {
  if (!code || code === "XX" || code.length !== 2) return "🌐"
  const a = code.toUpperCase()
  return String.fromCodePoint(
    ...a.split("").map((c) => 0x1f1e6 - 65 + c.charCodeAt(0))
  )
}
