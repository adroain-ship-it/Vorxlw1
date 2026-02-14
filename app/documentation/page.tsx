"use client"

import { RequireAuth } from "@/components/dashboard/require-auth"
import { FileText } from "lucide-react"

export default function DocumentationPage() {
  return (
    <RequireAuth>
      <div className="mx-auto max-w-6xl">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          <h1 className="font-mono text-lg font-bold text-foreground">Documentation</h1>
        </div>
        <div className="mt-8 rounded-xl border border-border bg-card p-8 text-center">
          <p className="font-mono text-sm font-medium text-foreground">Coming soon</p>
          <p className="mt-2 font-mono text-xs text-muted-foreground">
            Documentation will appear in this section.
          </p>
        </div>
      </div>
    </RequireAuth>
  )
}
