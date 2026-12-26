import { CircleAlert, Info } from "lucide-react"
import type { Notice } from "@kulliyat/core"

export function Toast({ toast }: { toast: Notice | null }) {
  const Icon = toast?.type === "error" ? CircleAlert : Info
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {toast && (
        <p
          key={toast.message}
          className={`flex max-w-lg items-center gap-2.5 rounded-xl border bg-neutral-950 px-4 py-3 text-sm shadow-xl animate-in fade-in slide-in-from-bottom-2 ${
            toast.type === "error" ? "border-danger/40 text-danger" : "border-gold/40 text-gold"
          }`}
        >
          <Icon className="h-4 w-4 shrink-0" aria-hidden />
          {toast.message}
        </p>
      )}
    </div>
  )
}
