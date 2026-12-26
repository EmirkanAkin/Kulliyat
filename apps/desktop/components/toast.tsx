import type { Notice } from "@kulliyat/core"

export function Toast({ toast }: { toast: Notice | null }) {
  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {toast && (
        <p key={toast.message} className={`max-w-lg animate-rise rounded-2xl px-5 py-3.5 font-medium shadow-2xl ${toast.type === "error" ? "border border-accent bg-panel text-ink" : "bg-ink text-ground"}`}>
          {toast.message}
        </p>
      )}
    </div>
  )
}
