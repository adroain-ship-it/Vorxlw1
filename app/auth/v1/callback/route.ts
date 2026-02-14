import { NextResponse } from "next/server"
import { createServerClient } from "@supabase/auth-helpers-nextjs"
import { cookies } from "next/headers"

/**
 * Server-side OAuth callback. Exchanges the code for a session (sets cookies)
 * and redirects to / immediately. No client-side wait = błyskawiczne przekierowanie.
 */
export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const code = requestUrl.searchParams.get("code")
  const origin = requestUrl.origin
  const redirectTo = requestUrl.searchParams.get("next") ?? origin + "/"

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim()
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()

  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.redirect(origin + "/?error=missing_supabase_config")
  }

  if (!code) {
    return NextResponse.redirect(redirectTo)
  }

  const cookieStore = await cookies()
  const cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[] = []

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll: async () => cookieStore.getAll(),
      setAll: (cookieList) => {
        cookieList.forEach((c) => cookiesToSet.push({ name: c.name, value: c.value, options: c.options }))
      },
    },
  })

  const { error } = await supabase.auth.exchangeCodeForSession(code)

  const response = NextResponse.redirect(redirectTo)
  cookiesToSet.forEach((c) => {
    if (c.value) {
      response.cookies.set(c.name, c.value, (c.options as Record<string, unknown>) || {})
    } else {
      response.cookies.delete(c.name)
    }
  })

  if (error) {
    response.headers.set("Location", origin + "/?error=" + encodeURIComponent(error.message))
  }

  return response
}
