"use client"

import { useState } from "react"
import { Check, Copy, Eye, KeyRound, Link2, Monitor, Shield, Unlink } from "lucide-react"
import { CODE_LENGTH, CODE_MINUTES, RECOVERY_LENGTH, cleanCode, formatRecovery, type Member } from "@kulliyat/core"
import { ConfirmDialog, type Confirmation } from "@/components/confirm-dialog"
import { PageHeader } from "@/components/page-header"
import type { ShowToast, useTracker } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

type Invite = { code: string; role: "editor" | "observer" }
const ROLES = { editor: "Yoldaş", observer: "Gözlemci" }
const DEVICES: Record<string, string> = { web: "Web", desktop: "Masaüstü", mobile: "Telefon" }
const messageOf = (error: unknown) => (error instanceof Error ? error.message : "Bir sorun oluştu.")

export function CoopView({ state, showToast }: { state: ReturnType<typeof useTracker>; showToast: ShowToast }) {
  const connected = state.worldId !== null && state.worldId !== state.ownId
  return (
    <div className="flex-1 overflow-y-auto">
      <PageHeader title="Ruh çağırma" description="Dünyanı başka bir cihaza ya da arkadaşına aç, istersen onların dünyasına katıl." />
      <div className="grid grid-cols-2 items-start gap-6 px-8 py-6">
        {connected ? (
          <section className="panel col-span-2 mx-auto w-full max-w-xl text-center">
            <Link2 className="mx-auto mb-3 h-7 w-7 text-online" aria-hidden />
            <h2 className="text-lg font-semibold">Başka bir dünyaya bağlısın</h2>
            <p className="mt-1 mb-6 text-sm text-muted-foreground">
              {state.role === "editor" ? "Yoldaş olarak birlikte ekleyip işaretliyorsunuz." : "Gözlemci olarak ilerlemeyi canlı izliyorsun."} Kendi kayıtların duruyor.
            </p>
            <button
              type="button"
              className="button-danger"
              onClick={async () => {
                await tracker.disconnect()
                showToast({ type: "info", message: "Kendi dünyandasın." })
              }}
            >
              <Unlink className="h-4 w-4" aria-hidden /> Bağlantıyı kes
            </button>
          </section>
        ) : (
          <>
            <Share members={state.members} ready={state.status === "ready"} />
            <Connect ready={state.status === "ready"} showToast={showToast} />
            <Recovery ready={state.status === "ready"} count={state.bosses.length} showToast={showToast} />
          </>
        )}
      </div>
    </div>
  )
}

function Share({ members, ready }: { members: Member[]; ready: boolean }) {
  const [invite, setInvite] = useState<Invite | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [copied, setCopied] = useState(false)

  const share = async (role: Invite["role"]) => {
    setBusy(true)
    setError("")
    setCopied(false)
    try {
      setInvite(await tracker.share(role))
    } catch (problem) {
      setError(messageOf(problem))
    }
    setBusy(false)
  }

  return (
    <section className="panel">
      <h2 className="mb-1 font-semibold">Kendi dünyanı paylaş</h2>
      {invite ? (
        <div className="flex flex-col items-center gap-4 pt-3 text-center">
          <p className="text-sm text-gold">{ROLES[invite.role]} daveti</p>
          <output className="rounded-xl border border-gold/40 bg-black/40 px-6 py-4 font-mono text-3xl tracking-[0.25em] select-all">{invite.code}</output>
          <button
            type="button"
            className="button-gold"
            onClick={() => navigator.clipboard.writeText(invite.code).then(() => setCopied(true), () => setError("Kod kopyalanamadı. Elle yazabilirsin."))}
          >
            {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? "Kopyalandı" : "Kodu kopyala"}
          </button>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Diğer cihazda “Mühre bağlan” bölümüne bu kodu gir. Kod {CODE_MINUTES} dakika geçerlidir; kurulan bağlantı sen kaldırana kadar sürer.
          </p>
          <button type="button" onClick={() => setInvite(null)} className="button-plain">Başka bir davet oluştur</button>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-muted-foreground">Karşı tarafın ne yapabileceğini seç.</p>
          <div className="flex flex-col gap-3">
            <InviteButton icon={Shield} title="Yoldaş daveti" detail="Seninle birlikte ekler ve işaretler" disabled={busy || !ready} onClick={() => share("editor")} />
            <InviteButton icon={Eye} title="Gözlemci daveti" detail="Yalnız izler, değiştiremez" disabled={busy || !ready} onClick={() => share("observer")} />
          </div>
        </>
      )}
      <p role="alert" className="mt-3 text-center text-sm text-danger empty:hidden">{error}</p>

      {members.length > 0 && (
        <div className="mt-6 border-t pt-5">
          <h3 className="mb-3 text-sm font-semibold">Dünyana bağlı cihazlar</h3>
          <ul className="space-y-2">
            {members.map((member) => (
              <li key={member.uid} className="flex items-center justify-between gap-3 rounded-xl border bg-black/20 py-1.5 pr-1.5 pl-4 text-sm">
                <span>
                  {DEVICES[member.device] ?? "Cihaz"} · {ROLES[member.role]}
                  <span className="text-muted-foreground"> · {new Date(member.joinedAt).toLocaleDateString("tr-TR")}</span>
                </span>
                <button type="button" onClick={() => tracker.removeMember(member.uid)} className="button-danger px-3 py-1.5 text-xs">Kaldır</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

type InviteButtonProps = { icon: typeof Eye; title: string; detail: string; disabled: boolean; onClick: () => void }

function InviteButton({ icon: Icon, title, detail, disabled, onClick }: InviteButtonProps) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="button-gold justify-start gap-4 text-left">
      <Icon className="h-5 w-5 shrink-0" aria-hidden />
      <span>
        <span className="block">{title}</span>
        <span className="block text-xs font-normal text-muted-foreground">{detail}</span>
      </span>
    </button>
  )
}

function Connect({ ready, showToast }: { ready: boolean; showToast: ShowToast }) {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const { role } = await tracker.connect(code)
      showToast({ type: "info", message: `Bağlandın: ${role === "editor" ? "yoldaş" : "gözlemci"}.` })
    } catch (problem) {
      setError(messageOf(problem))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="panel flex flex-col gap-4">
      <div>
        <h2 className="mb-1 font-semibold">Mühre bağlan</h2>
        <label htmlFor="pair-code" className="text-sm text-muted-foreground">Sana verilen {CODE_LENGTH} karakterli kodu gir.</label>
      </div>
      <input
        id="pair-code"
        autoComplete="off"
        spellCheck={false}
        value={code}
        onChange={(event) => setCode(cleanCode(event.target.value))}
        placeholder={"•".repeat(CODE_LENGTH)}
        aria-invalid={Boolean(error)}
        aria-describedby="pair-error"
        className="field py-4 text-center font-mono text-3xl tracking-[0.25em]"
      />
      <button type="submit" disabled={!ready || busy || code.length !== CODE_LENGTH} className="button-gold py-3">
        <Monitor className="h-4 w-4" aria-hidden /> {busy ? "Bağlanıyor…" : "Bağlan"}
      </button>
      <p id="pair-error" role="alert" className="min-h-5 text-center text-sm text-danger">{error}</p>
    </form>
  )
}

function Recovery({ ready, count, showToast }: { ready: boolean; count: number; showToast: ShowToast }) {
  const [saved, setSaved] = useState("")
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)

  const run = async (action: () => Promise<void>) => {
    setBusy(true)
    setError("")
    try {
      await action()
    } catch (problem) {
      setError(messageOf(problem))
    }
    setBusy(false)
  }
  const recover = () =>
    run(async () => {
      await tracker.recover(code)
      setCode("")
      setSaved("")
      showToast({ type: "info", message: "Kayıtların bu bilgisayara taşındı." })
    })

  return (
    <section className="panel col-span-2">
      <h2 className="mb-1 font-semibold">Kayıtlarını kaybetme</h2>
      <p className="mb-4 text-sm text-muted-foreground">
        Bilgisayarı değiştirirsen ya da uygulamanın verisi silinirse listen kurtarma koduyla geri gelir. Kodu bir yere yaz ve kimseyle paylaşma.
      </p>
      <div className="grid grid-cols-2 gap-6">
        {saved ? (
          <div className="flex items-center gap-3">
            <output className="field flex-1 text-center font-mono text-lg select-all">{formatRecovery(saved)}</output>
            <button type="button" className="button-gold" onClick={() => navigator.clipboard.writeText(formatRecovery(saved)).then(() => showToast({ type: "info", message: "Kurtarma kodu kopyalandı." }), () => setError("Kod kopyalanamadı. Elle yazabilirsin."))}>
              <Copy className="h-4 w-4" aria-hidden /> Kopyala
            </button>
          </div>
        ) : (
          <button type="button" disabled={busy || !ready} onClick={() => run(async () => setSaved(await tracker.recoveryCode()))} className="button-gold">
            <KeyRound className="h-4 w-4" aria-hidden /> Kurtarma kodumu göster
          </button>
        )}
        <form
          className="flex items-center gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!count) return void recover()
            setConfirmation({
              title: "Kayıtlar taşınsın mı?",
              message: `Koddaki liste bu bilgisayara taşınır. Buradaki ${count} boss kaydının yerine geçer ve o kayıtlara bir daha dönülemez.`,
              action: "Taşı",
              onConfirm: recover,
            })
          }}
        >
          <input
            aria-label="Kurtarma kodu"
            autoComplete="off"
            spellCheck={false}
            value={formatRecovery(code)}
            onChange={(event) => setCode(cleanCode(event.target.value, RECOVERY_LENGTH))}
            placeholder="Kurtarma kodun varsa yaz"
            className="field flex-1 font-mono"
          />
          <button type="submit" disabled={busy || !ready || code.length !== RECOVERY_LENGTH} className="button-gold">Geri getir</button>
        </form>
      </div>
      <p role="alert" className="mt-3 text-center text-sm text-danger empty:hidden">{error}</p>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </section>
  )
}
