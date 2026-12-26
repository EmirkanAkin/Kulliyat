"use client"

import { Library, ChartColumn, Users, Settings } from "lucide-react"

const NAV = [
  { id: "library", label: "Kütüphane", icon: Library },
  { id: "stats", label: "İstatistikler", icon: ChartColumn },
  { id: "coop", label: "Eşleşme / Co-op", icon: Users },
  { id: "management", label: "Yönetim Paneli", icon: Settings },
] as const

export type NavId = (typeof NAV)[number]["id"]

export function AppSidebar({
  active,
  onChange,
}: {
  active: NavId
  onChange: (id: NavId) => void
}) {
  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-border bg-sidebar/70 backdrop-blur-xl">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="grid h-9 w-9 place-items-center rounded-md border border-gold/30 bg-gold/10">
          <span className="font-serif text-lg font-bold text-gold">K</span>
        </div>
        <div className="leading-tight">
          <p className="font-semibold tracking-[0.2em] text-foreground">KÜLLİYAT</p>
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
            v1.0.0 - Stable
          </p>
        </div>
      </div>

      <nav className="flex flex-col gap-1 px-3 py-2">
        {NAV.map((item) => {
          const Icon = item.icon
          const isActive = active === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChange(item.id)}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all ${
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              }`}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-gold" />
              )}
              <Icon className={`h-[18px] w-[18px] ${isActive ? "text-gold" : ""}`} />
              <span className="font-medium">{item.label}</span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
