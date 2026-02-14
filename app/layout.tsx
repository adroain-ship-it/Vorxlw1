import type { Metadata, Viewport } from "next"
import { Geist, Geist_Mono } from "next/font/google"

import { SupabaseProvider } from "@/lib/supabase-provider"
import { VortexEnvBridge } from "@/components/vortex-env-bridge"
import "./globals.css"

const geistSans = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
})

const geistMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
})

export const metadata: Metadata = {
  title: "Vortex Network | DePIN Dashboard",
  description:
    "Decentralized Physical Infrastructure Network - Monitor your nodes, earnings, and network status.",
}

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
  userScalable: false,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? ""

  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <SupabaseProvider url={supabaseUrl} anonKey={supabaseAnonKey}>
          <VortexEnvBridge />
          {children}
        </SupabaseProvider>
      </body>
    </html>
  )
}
