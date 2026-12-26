"use client"

import { useEffect, useState } from "react"
import { ActionPanel } from "@/components/action-panel"
import { AppSidebar, type NavId } from "@/components/app-sidebar"
import { CoopView } from "@/components/coop-view"
import { LibraryView } from "@/components/library/library-view"
import { ManagementView } from "@/components/management/management-view"
import { StatsView } from "@/components/stats-view"
import { Toast } from "@/components/toast"
import { WindowTitlebar } from "@/components/window-titlebar"
import { useDesktop } from "@/lib/electron"
import { useToast, useTracker } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

export function DesktopClient() {
  const state = useTracker()
  const desktop = useDesktop()
  const [toast, showToast] = useToast()
  const [nav, setNav] = useState<NavId>("library")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const { library, canEdit } = state
  const { updated } = desktop
  useEffect(() => {
    if (updated?.ok) showToast({ type: "info", message: `Külliyat ${updated.version} sürümüne güncellendi.` })
    else if (updated) showToast({ type: "error", message: "Güncelleme kurulamadı, eski sürümle devam ediyorsun." })
  }, [updated, showToast])
  const selected = library.find((game) => game.id === selectedId) ?? library.find((game) => game.id === state.activeGame) ?? library[0]

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <WindowTitlebar />
      <div className="flex min-h-0 flex-1">
        <AppSidebar active={nav} onChange={setNav} role={state.role} version={desktop.version} update={desktop.update} />
        <main className="flex min-w-0 flex-1 flex-col">
          {state.status === "error" && (
            <div role="alert" className="flex items-center justify-between gap-4 border-b border-danger/30 bg-danger/10 px-8 py-2.5 text-sm text-danger">
              {state.error}
              <button type="button" onClick={tracker.start} className="font-semibold underline underline-offset-4">Şimdi dene</button>
            </div>
          )}
          <div className="flex min-h-0 flex-1">
            {nav === "library" && (
              <>
                <LibraryView state={state} selected={selected} onSelect={setSelectedId} onManage={() => setNav("management")} />
                {selected && <ActionPanel key={selected.id} game={selected} state={state} desktop={desktop} showToast={showToast} />}
              </>
            )}
            {nav === "stats" && <StatsView library={library} bosses={state.bosses} />}
            {nav === "coop" && <CoopView state={state} showToast={showToast} />}
            {nav === "management" && <ManagementView library={library} canEdit={canEdit} desktop={desktop} showToast={showToast} />}
          </div>
        </main>
      </div>
      <Toast toast={toast} />
    </div>
  )
}
