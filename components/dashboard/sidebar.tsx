"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  Home,
  Monitor,
  Wallet,
  FileText,
  ChevronLeft,
  ChevronRight,
  Zap,
  X,
  Trophy,
  Gift,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { useSupabase } from "@/lib/supabase-provider"

const navItems = [
  { icon: Home, label: "Home", href: "/" },
  { icon: Monitor, label: "Devices", href: "/devices" },
  { icon: Trophy, label: "Leaderboard", href: "/leaderboard" },
  { icon: Gift, label: "Referral", href: "/referral" },
  { icon: Wallet, label: "Wallet", href: "#", comingSoon: true },
  { icon: FileText, label: "Documentation", href: "/documentation" },
]

interface SidebarProps {
  isOpen: boolean
  onClose: () => void
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()
  const supabase = useSupabase()
  const [collapsed, setCollapsed] = useState(false)
  const [myNodeActive, setMyNodeActive] = useState<boolean | null>(null)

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

  const handleNavClick = (item: (typeof navItems)[0]) => {
    if (item.comingSoon) return
    onClose()
  }

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={cn(
          "fixed top-0 left-0 z-50 flex h-full flex-col border-r border-border bg-sidebar transition-all duration-300",
          collapsed ? "w-16" : "w-60",
          isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2 overflow-hidden">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary">
              <Zap className="h-4 w-4 text-primary-foreground" />
            </div>
            {!collapsed && (
              <span className="whitespace-nowrap font-mono text-sm font-bold tracking-wider text-foreground">
                VORTEX
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Zamknij menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3">
          <ul className="flex flex-col gap-1">
            {navItems.map((item) => {
              const isActive = !item.comingSoon && pathname === item.href
              return (
              <li key={item.label}>
                <Link
                  href={item.comingSoon ? "#" : item.href}
                  onClick={(e) => {
                    if (item.comingSoon) e.preventDefault()
                    else handleNavClick(item)
                  }}
                  className={cn(
                    "group relative flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors",
                    "text-muted-foreground hover:bg-secondary hover:text-foreground",
                    item.comingSoon && "cursor-not-allowed opacity-50",
                    isActive && "bg-primary/10 text-primary"
                  )}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && (
                    <span className="whitespace-nowrap">{item.label}</span>
                  )}
                  {!collapsed && item.comingSoon && (
                    <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
                      SOON
                    </span>
                  )}
                </Link>
              </li>
            )})}
          </ul>
        </nav>

        <div className="hidden border-t border-border p-3 lg:block">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="flex w-full items-center justify-center rounded-md py-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            aria-label={collapsed ? "Expand menu" : "Collapse menu"}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {!collapsed && (
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  myNodeActive ? "bg-primary pulse-dot" : "bg-muted-foreground/50"
                )}
              />
              <span className="font-mono text-xs text-muted-foreground">
                {myNodeActive === null ? "…" : myNodeActive ? "NODE ACTIVE" : "NO NODE"}
              </span>
            </div>
          </div>
        )}
      </aside>
    </>
  )
}
