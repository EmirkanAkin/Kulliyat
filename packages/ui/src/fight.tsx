"use client"

import { useEffect, useState } from "react"
import { formatDate, formatDuration, isCatalogBoss, isRoad, titleOf, type BossRef, type LibraryBoss, type LibraryGame } from "../../core/src/index.js"
import { ConfirmDialog, type Confirmation } from "./confirm-dialog"
import { CountDialog } from "./count-dialog"
import { HistoryButton } from "./history-button"
import { Icon } from "./icon"
import { useT } from "./language"
import { nameLang } from "./look"
import { NoteField } from "./note-field"

const ASK_MS = 3500

/** Listeyi değiştiren işler; her uygulama kendi takipçisine bağlar. */
export type BossActions = {
  die: (boss: BossRef) => void
  undo: (boss: BossRef) => void
  slay: (boss: BossRef) => void
  restore: (boss: BossRef) => void
  note: (boss: BossRef, text: string) => void
  count: (boss: BossRef, deaths: number) => void
  remove: (id: string) => void
  startRun: (game: LibraryGame) => void
}

export const refOf = (boss: BossRef, game: LibraryGame): BossRef => ({ id: boss.id, name: boss.name, game: boss.game, gameTitle: game.custom ? game.title : null })

/** Süre yalnız dakika olarak gösterilir; bir dakikadan kısaysa boştur. */
export const minutes = (seconds: number) => (seconds >= 60 ? formatDuration(Math.floor(seconds / 60) * 60) : "")

/** Yeni tur başlatmadan önce sorar. */
export function useRunQuestion(game: LibraryGame, startRun: BossActions["startRun"]) {
  const t = useT()
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const ask = () => setConfirmation({
    title: t("Yeni tur başlasın mı?"),
    message: t("Şimdiki sayılar {n}. tur olarak durur. Bosslar sıfırdan başlar, notların kalır.", { n: game.runs.length + 1 }),
    action: t("Başlat"),
    onConfirm: () => startRun(game),
  })
  return { ask, dialog: <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} /> }
}

type Props = { boss: LibraryBoss; next: LibraryBoss | null; game: LibraryGame; canEdit: boolean; actions: BossActions; onSelect: (id: string) => void }

/** Şu an savaşılan boss: ad, ölüm sayısı ve büyük düğmeler. Kesilince sonucu ve sıradaki bossu gösterir. */
export function Fight({ boss, next, game, canEdit, actions, onSelect }: Props) {
  const t = useT()
  const run = useRunQuestion(game, actions.startRun)
  const target = refOf(boss, game)
  const road = isRoad(boss)
  const [counting, setCounting] = useState(false)
  const { title, epithet } = titleOf(boss)
  const time = minutes(boss.seconds)
  const earlier = game.runs.at(-1)
  const before = earlier?.bosses.find((item) => item.id === boss.id)?.deaths
  const details = [
    time && t(boss.slain ? "{time} sürdü" : "{time} savaştın", { time }),
    boss.slain && boss.slainAt && formatDate(boss.slainAt),
    before && t("{run}. turda {n} ölüm", { run: earlier!.number, n: before }),
  ].filter(Boolean).join(", ")
  const size = title.length > 22 ? "text-[30px] md:text-[clamp(48px,5.2vw,72px)]" : "text-4xl md:text-[clamp(64px,7.5vw,104px)]"
  const history = <HistoryButton key={`gecmis-${boss.id}`} boss={boss} className="icon-raised size-12 md:size-14" />
  return (
    <section aria-label={t("Seçili boss")} className="group/hero flex min-h-[190px] flex-col justify-end md:min-h-[340px]">
      <div className="flex items-end justify-between gap-4 md:block">
        <div className="min-w-0">
          <h1 lang={nameLang(game, boss)} className={`title max-w-[820px] text-balance break-words text-shadow-[0_2px_28px_var(--ground)] ${size}`}>{title}</h1>
          {(epithet || road) && <p lang={road ? undefined : "en"} className="mt-1.5 font-display text-lg font-semibold text-muted md:text-2xl">{road ? t("Boss dışındaki ölümler") : epithet}</p>}
          {boss.slain && (
            <p role="status" className="mt-2.5 flex items-center gap-2 text-accent md:mt-4 md:gap-3">
              <span className="grid size-6 place-items-center rounded-full bg-accent text-on-accent md:size-[34px]"><Icon name="check" weight={3} className="size-3.5 md:size-5" /></span>
              <span className="title text-[26px] md:text-[38px]">{t("Kesildi")}</span>
            </p>
          )}
          {details && <p className="mt-1.5 text-sm text-muted md:hidden">{details}</p>}
        </div>
        <p className="shrink-0 text-right md:mt-6 md:flex md:items-end md:gap-4 md:text-left">
          <span key={boss.deaths} className={`title block text-[60px] leading-[0.9] text-accent md:text-[100px] md:leading-[0.76] ${boss.deaths ? "animate-pop" : ""}`}>{boss.deaths}</span>
          <span className="leading-snug">
            <span className="block max-md:text-sm max-md:text-muted md:font-semibold">{t("ölüm", { n: boss.deaths })}</span>
            <span className="text-muted max-md:hidden">{details}</span>
          </span>
        </p>
      </div>

      {canEdit && boss.slain && !next && <p className="mt-5 md:mt-7">{t("Bu oyunda kesilmeyen boss kalmadı.")}</p>}
      <div className={`flex items-center gap-2 empty:hidden md:gap-3 ${boss.slain ? "flex-wrap" : ""} ${canEdit && boss.slain && !next ? "mt-3" : "mt-4 md:mt-7"}`}>
        {!canEdit ? null : boss.slain ? (
          <>
            {next
              ? <button type="button" onClick={() => onSelect(next.id)} className="button-accent min-w-0 text-[17px] max-md:w-full md:min-h-14 md:max-w-[420px] md:px-8 md:text-lg"><span className="truncate">{t("Sıradaki: {name}", { name: titleOf(next).title })}</span></button>
              : <button type="button" onClick={run.ask} className="button-accent text-[17px] max-md:w-full md:min-h-14 md:px-8 md:text-lg">{t("Yeni tur başlat")}</button>}
            <button type="button" onClick={() => actions.restore(target)} className="button-raised max-md:flex-1 md:min-h-14 md:text-[17px]"><Icon name="undo" /> {t("Kesilmedi yap")}</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => actions.die(target)} className="button-accent px-3 text-lg max-md:flex-3 md:min-h-14 md:px-11">{t("Öldüm")}</button>
            {!road && <button type="button" onClick={() => actions.slay(target)} className="button-ink px-3 text-lg max-md:flex-2 md:min-h-14 md:px-8">{t("Kestim")}</button>}
            <button type="button" disabled={!boss.deaths} onClick={() => actions.undo(target)} aria-label={t("Son ölümü geri al")} title={t("Son ölümü geri al")} className="icon-raised size-12 md:size-14"><Icon name="undo" /></button>
          </>
        )}
        {canEdit && !boss.slain && <button type="button" onClick={() => setCounting(true)} aria-label={t("Ölüm sayısını yaz")} title={t("Ölüm sayısını yaz")} className="icon-raised size-12 md:size-14"><Icon name="pencil" /></button>}
        {history}
        {canEdit && boss.recorded && !road && <RemoveBoss key={boss.id} boss={boss} onRemove={actions.remove} className="max-md:hidden md:min-h-14 [@media(hover:hover)]:opacity-0 group-hover/hero:opacity-100 focus-visible:opacity-100" />}
      </div>
      {/* Kesilen bossta yalnız yazılmış not görünür; not eklemeye çağırmaz. */}
      {!road && (!boss.slain || boss.note) && (
        <div className="mt-3 flex items-start justify-between gap-3 text-shadow-[0_1px_12px_var(--ground)] md:mt-4 md:max-w-[620px]">
          <div className="flex min-w-0 flex-1 flex-col"><NoteField key={boss.id} value={boss.note} canEdit={canEdit} onSave={(text) => actions.note(target, text)} /></div>
          {canEdit && boss.recorded && <RemoveBoss key={boss.id} boss={boss} onRemove={actions.remove} className="md:hidden" />}
        </div>
      )}
      {run.dialog}
      {counting && <CountDialog name={title} deaths={boss.deaths} onSave={(deaths) => actions.count(target, deaths)} onClose={() => setCounting(false)} />}
    </section>
  )
}

/** Listedeki boss sıfırlanır, elle eklenen boss silinir; ikisi de iki tıkla olur. */
function RemoveBoss({ boss, onRemove, className }: { boss: LibraryBoss; onRemove: (id: string) => void; className: string }) {
  const t = useT()
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!asking) return
    const timer = setTimeout(() => setAsking(false), ASK_MS)
    return () => clearTimeout(timer)
  }, [asking])
  const reset = isCatalogBoss(boss.game, boss.name)
  const label = reset ? t("Kaydı sıfırla") : t("Bossu sil")
  return (
    <button
      type="button" aria-label={asking ? undefined : label} title={label} onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) onRemove(boss.id)
        setAsking(!asking)
      }}
      className={asking ? `button-accent min-h-11 shrink-0 px-5 text-shadow-none ${className.replace("[@media(hover:hover)]:opacity-0", "")}` : `icon-raised min-h-11 w-11 md:w-14 ${className}`}
    >
      {asking ? (reset ? t("Sıfırlansın mı?") : t("Silinsin mi?")) : <Icon name="trash" />}
    </button>
  )
}

/** Oyunda daha hiç boss yokken savaşılan bossun yerinde durur. */
export function EmptyGame({ game }: { game: LibraryGame }) {
  const t = useT()
  return (
    <section className="flex min-h-[190px] flex-col justify-end md:min-h-[340px] md:justify-center">
      <h1 lang={nameLang(game)} className="title max-w-[760px] text-5xl text-balance break-words md:text-[clamp(64px,7.5vw,104px)]">{game.title}</h1>
      <p className="mt-3 text-muted md:mt-4 md:text-lg">{t("Henüz boss yok. İlkini aşağıdaki “Boss ekle” düğmesiyle ekle.")}</p>
    </section>
  )
}
