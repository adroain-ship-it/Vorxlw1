"use client"

import { Menu, Bell, Circle, LogOut } from "lucide-react"
import { useEffect, useState, useCallback, useRef } from "react"
import { useSupabase } from "@/lib/supabase-provider"
import { cn } from "@/lib/utils"

interface HeaderProps {
  onMenuClick: () => void
}

export function Header({ onMenuClick }: HeaderProps) {
  const supabase = useSupabase()
  const [myNodeActive, setMyNodeActive] = useState<boolean | null>(null)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const profileRef = useRef<HTMLDivElement>(null)

  const fetchProfile = useCallback(async () => {
    if (!supabase) return
    const { data: { session } } = await supabase.auth.getSession()
    const token = session?.access_token
    if (!token) {
      setMyNodeActive(false)
      return
    }
    try {
      const res = await fetch("/api/me/profile", { headers: { Authorization: `Bearer ${token}` } })
      if (res.ok) {
        const body = await res.json()
        setMyNodeActive(body?.is_active === true)
      } else setMyNodeActive(false)
    } catch {
      setMyNodeActive(false)
    }
  }, [supabase])

  useEffect(() => {
    if (!supabase) return
    let cancelled = false
    fetchProfile()
    const interval = setInterval(fetchProfile, 8_000)
    const onProfileUpdated = () => {
      if (!cancelled) fetchProfile()
    }
    window.addEventListener("profile-updated", onProfileUpdated)
    return () => {
      cancelled = true
      clearInterval(interval)
      window.removeEventListener("profile-updated", onProfileUpdated)
    }
  }, [supabase, fetchProfile])

  useEffect(() => {
    if (!profileOpen) return
    const close = (e: MouseEvent) => {
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) setProfileOpen(false)
    }
    document.addEventListener("click", close)
    return () => document.removeEventListener("click", close)
  }, [profileOpen])

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md md:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="text-muted-foreground hover:text-foreground lg:hidden"
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex items-center gap-2">
          <h1 className="font-mono text-sm font-medium tracking-wide text-foreground">
            Dashboard
          </h1>
          <span className="hidden rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-primary sm:inline-block">
            Alpha
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden items-center gap-2 rounded-lg bg-secondary/50 px-3 py-1.5 sm:flex">
          <Circle
            className={cn(
              "h-2 w-2",
              myNodeActive ? "fill-primary text-primary" : "fill-muted-foreground/50 text-muted-foreground"
            )}
          />
          <span className="font-mono text-xs text-muted-foreground">
            {myNodeActive === null ? "… Nodes" : myNodeActive ? "1 Node" : "0 Nodes"}
          </span>
        </div>

        <div className="relative">
          <button
            onClick={() => setNotificationsOpen((o) => !o)}
            className="relative text-muted-foreground transition-colors hover:text-foreground"
            aria-label="Notifications"
          >
            <Bell className="h-4.5 w-4.5" />
          </button>
          {notificationsOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                aria-hidden="true"
                onClick={() => setNotificationsOpen(false)}
              />
              <div className="absolute right-0 top-full z-50 mt-1 w-64 rounded-lg border border-border bg-card p-3 shadow-lg">
                <p className="font-mono text-xs text-muted-foreground">
                  No notifications
                </p>
              </div>
            </>
          )}
        </div>

        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((o) => !o)}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-secondary transition-colors hover:bg-secondary/80 focus:outline-none focus:ring-2 focus:ring-primary/50"
            aria-label="Profile"
            aria-expanded={profileOpen}
          >
            <span className="font-mono text-xs font-medium text-foreground">VX</span>
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-full z-50 mt-1 min-w-[140px] rounded-lg border border-border bg-card py-1 shadow-lg">
              <button
                type="button"
                onClick={async () => {
                  setProfileOpen(false)
                  await supabase?.auth.signOut()
                }}
                className="flex w-full items-center gap-2 px-3 py-2 font-mono text-xs text-foreground transition-colors hover:bg-secondary"
              >
                <LogOut className="h-3.5 w-3.5 shrink-0" />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
