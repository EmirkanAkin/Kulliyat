"use client"

import { ChartColumn, Library, Settings, Users } from "lucide-react"
import type { Role } from "@kulliyat/core"
import { UpdateCard } from "@/components/update-card"
import type { UpdateState } from "@/lib/electron"

const NAV = [
  { id: "library", label: "Kütüphane", icon: Library },
  { id: "stats", label: "İstatistikler", icon: ChartColumn },
  { id: "coop", label: "Ruh çağırma", icon: Users },
  { id: "management", label: "Yönetim", icon: Settings },
] as const

export type NavId = (typeof NAV)[number]["id"]

const ROLE_TEXT = { editor: "Yoldaş olarak birlikte düzenliyorsun.", observer: "Gözlemci olarak yalnız izliyorsun." }

type Props = { active: NavId; onChange: (id: NavId) => void; role: Role; version: string; update: UpdateState }

export function AppSidebar({ active, onChange, role, version, update }: Props) {
  return (
    <aside className="flex w-56 shrink-0 flex-col border-r bg-sidebar">
      <div className="flex items-center gap-3 px-5 py-6">
        <div className="grid h-9 w-9 place-items-center rounded-md border border-gold/30 bg-gold/10 font-serif text-lg font-bold text-gold" aria-hidden>
          K
        </div>
        <div className="leading-tight">
          <p className="font-semibold tracking-[0.2em]">KÜLLİYAT</p>
          {version && <p className="font-mono text-[11px] text-muted-foreground">sürüm {version}</p>}
        </div>
      </div>

      <nav className="flex flex-col gap-1 px-3 py-2">
        {NAV.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            aria-current={active === id ? "page" : undefined}
            onClick={() => onChange(id)}
            className={`relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active === id ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"
            }`}
          >
            {active === id && <span className="absolute top-1/2 left-0 h-5 w-0.5 -translate-y-1/2 rounded-full bg-gold" />}
            <Icon className={`h-[18px] w-[18px] ${active === id ? "text-gold" : ""}`} aria-hidden />
            {label}
          </button>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-3 px-3 pb-4">
        {update.status !== "none" && <UpdateCard update={update} />}
        {role !== "owner" && (
          <div className="rounded-xl border border-online/25 bg-online/5 p-3 text-xs leading-relaxed">
            <p className="font-semibold text-online">Başka bir dünyadasın</p>
            <p className="mt-0.5 text-muted-foreground">{ROLE_TEXT[role]}</p>
          </div>
        )}
      </div>
    </aside>
  )
}
