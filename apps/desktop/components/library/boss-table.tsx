"use client"

import { memo, useState } from "react"
import { Check, Minus, Plus, RotateCcw, Swords, Trash2 } from "lucide-react"
import { isCatalogBoss, type LibraryBoss, type LibraryGame } from "@kulliyat/core"
import { tracker } from "@/lib/tracker"

const REVEAL = "opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"

export function BossTable({ game, canEdit }: { game: LibraryGame; canEdit: boolean }) {
  if (!game.bosses.length) return <p className="py-6 text-center text-sm text-muted-foreground">Bu oyuna henüz boss eklenmedi.</p>
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="border-b text-xs text-muted-foreground">
          <th className="py-3 font-medium">Boss</th>
          <th className="w-32 py-3 text-center font-medium">Ölüm</th>
          <th className="w-32 py-3 text-right font-medium">Durum</th>
          <th className="w-14 py-3"><span className="sr-only">Kayıt</span></th>
        </tr>
      </thead>
      <tbody>
        {game.bosses.map((boss) => <BossRow key={boss.id} boss={boss} gameTitle={game.custom ? game.title : null} canEdit={canEdit} />)}
      </tbody>
    </table>
  )
}

const same = (a: LibraryBoss, b: LibraryBoss) => a.id === b.id && a.deaths === b.deaths && a.slain === b.slain && a.recorded === b.recorded

const BossRow = memo(function BossRow({ boss, gameTitle, canEdit }: { boss: LibraryBoss; gameTitle: string | null; canEdit: boolean }) {
  const [confirming, setConfirming] = useState(false)
  const target = { id: boss.id, name: boss.name, game: boss.game, gameTitle }
  const catalog = isCatalogBoss(boss.game, boss.name)
  const StatusIcon = boss.slain ? Check : Swords

  if (confirming) {
    return (
      <tr className="border-b bg-danger/5">
        <td colSpan={4} className="px-3 py-2.5">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm">
              <span className="font-semibold text-danger">{boss.name}</span> {catalog ? "kaydı sıfırlansın mı?" : "silinsin mi?"}
            </p>
            <div className="flex gap-2">
              <button type="button" autoFocus onClick={() => setConfirming(false)} className="button-plain px-3 py-1.5 text-xs">Vazgeç</button>
              <button
                type="button"
                className="button-danger px-3 py-1.5 text-xs"
                onClick={() => {
                  setConfirming(false)
                  tracker.removeBoss(boss.id)
                }}
              >
                {catalog ? "Sıfırla" : "Sil"}
              </button>
            </div>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="group border-b transition-colors last:border-0 hover:bg-muted/30">
      <td className="py-3 font-medium">
        <span className="flex items-center gap-3">
          <StatusIcon className={`h-4 w-4 shrink-0 ${boss.slain ? "text-online" : "text-gold/70"}`} aria-hidden />
          <span lang={catalog ? "en" : "tr"}>{boss.name}</span>
        </span>
      </td>
      <td className="py-3">
        <div className="flex items-center justify-center gap-2">
          {canEdit && (
            <button type="button" disabled={boss.deaths === 0} aria-label={`${boss.name}: bir ölüm geri al`} title="Yanlış sayılan ölümü geri al"
              onClick={() => tracker.correctDeaths(target, -1)}
              className={`grid h-7 w-7 place-items-center rounded-md bg-muted text-muted-foreground hover:text-foreground disabled:invisible ${REVEAL}`}>
              <Minus className="h-3.5 w-3.5" />
            </button>
          )}
          <span className="min-w-6 text-center font-mono text-base font-bold text-danger tabular-nums">{boss.deaths}</span>
          {canEdit && (
            <button type="button" aria-label={`${boss.name}: ölüm ekle`} title="+1 ölüm" onClick={() => tracker.addDeath(target)}
              className={`grid h-7 w-7 place-items-center rounded-md bg-danger/15 text-danger hover:bg-danger/25 ${REVEAL}`}>
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </td>
      <td className="py-3 text-right">
        <button
          type="button"
          disabled={!canEdit}
          aria-pressed={boss.slain}
          aria-label={`${boss.name}: ${boss.slain ? "kesildi, geri al" : "kesildi olarak işaretle"}`}
          title={boss.slain ? "Geri al" : "Kesildi olarak işaretle"}
          onClick={() => (boss.slain ? tracker.restore(target) : tracker.slay(target))}
          className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors disabled:cursor-default ${
            boss.slain ? "border-online/35 bg-online/10 text-online not-disabled:hover:bg-online/20" : "border-gold/40 bg-gold/10 text-gold not-disabled:hover:bg-gold/20"
          }`}
        >
          {boss.slain ? "Kesildi" : "Yaşıyor"}
        </button>
      </td>
      <td className="py-3 text-right">
        {canEdit && boss.recorded && (
          <button type="button" onClick={() => setConfirming(true)} aria-label={`${boss.name}: ${catalog ? "kaydı sıfırla" : "sil"}`}
            title={catalog ? "Kaydı sıfırla" : "Sil"} className={`rounded-md p-2 text-muted-foreground hover:bg-danger/15 hover:text-danger ${REVEAL}`}>
            {catalog ? <RotateCcw className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
          </button>
        )}
      </td>
    </tr>
  )
}, (a, b) => a.canEdit === b.canEdit && a.gameTitle === b.gameTitle && same(a.boss, b.boss))
