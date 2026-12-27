"use client"

import { useState } from "react"
import { Copy, Eye, Users } from "lucide-react"
import { CODE_LENGTH, CODE_MINUTES, RECOVERY_LENGTH, cleanCode, formatDate, formatRecovery, t as translate, type Member } from "@kulliyat/core"
import { StreamBox, useT } from "@kulliyat/ui"
import { ConfirmDialog, type Confirmation } from "@/components/confirm-dialog"
import type { ShowToast, useTracker } from "@/lib/hooks"
import { tracker } from "@/lib/tracker"

type Invite = { code: string; role: "editor" | "observer" }
const ROLES = { editor: "Yoldaş", observer: "Gözlemci" }
const CODES = { editor: "Yoldaş kodu", observer: "Gözlemci kodu" }
const DEVICES: Record<string, string> = { web: "Web", desktop: "Masaüstü", mobile: "Telefon" }
const messageOf = (error: unknown) => (error instanceof Error ? error.message : translate("Bir sorun oluştu."))

export function CoopView({ state, showToast }: { state: ReturnType<typeof useTracker>; showToast: ShowToast }) {
  const t = useT()
  const connected = state.worldId !== null && state.worldId !== state.ownId
  return (
    <main className="min-h-0 flex-1 overflow-y-auto px-16 pt-8 pb-12">
      <h1 className="title text-[64px]">{t("Birlikte oyna")}</h1>
      {connected ? (
        <section className="mt-5 max-w-xl">
          <p className="text-lg text-muted">
            {state.role === "editor" ? t("Yoldaşının listesindesin; ikiniz de ekleyip sayabilirsiniz.") : t("Yoldaşının listesini canlı izliyorsun, değiştiremezsin.")} {t("Kendi listen duruyor.")}
          </p>
          <button
            type="button"
            className="button-raised mt-6"
            onClick={async () => {
              await tracker.disconnect()
              showToast({ type: "info", message: t("Kendi listene döndün.") })
            }}
          >
            {t("Bağlantıyı kes")}
          </button>
        </section>
      ) : (
        <>
          <p className="mt-3 mb-7 text-lg text-muted">{t("Telefonunu ya da arkadaşını listene bağla; sayılar iki tarafta da aynı anda değişir.")}</p>
          <div className="grid grid-cols-2 items-start gap-6">
            <Share members={state.members} ready={state.status === "ready"} />
            <div className="grid gap-6">
              <Connect ready={state.status === "ready"} showToast={showToast} />
              <section className="card">
                <h2 className="title mb-2 text-[30px]">{t("Yayın ekranı")}</h2>
                <StreamBox tracker={tracker} disabled={state.status !== "ready"} />
              </section>
            </div>
            <Recovery ready={state.status === "ready"} count={state.bosses.length + state.past.length} showToast={showToast} />
          </div>
        </>
      )}
    </main>
  )
}

function Share({ members, ready }: { members: Member[]; ready: boolean }) {
  const t = useT()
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
    <section className="card">
      <h2 className="title text-[30px]">{t("Listeni paylaş")}</h2>
      {invite ? (
        <div className="mt-4 flex flex-col gap-4">
          <h3 className="font-semibold">{t(CODES[invite.role])}</h3>
          <p className="-mt-3 text-muted">{t("Öteki cihazda “Kodla bağlan”a bu kodu yaz. Kod {n} dakika geçerli; kurulan bağlantı sen kaldırana kadar sürer.", { n: CODE_MINUTES })}</p>
          <output className="rounded-xl bg-ground py-5 text-center font-mono text-4xl tracking-[0.25em] select-all">{invite.code}</output>
          <div className="flex gap-3">
            <button type="button" className="button-accent flex-1" onClick={() => navigator.clipboard.writeText(invite.code).then(() => setCopied(true), () => setError(t("Kopyalanamadı, elle yaz")))}>
              <Copy className="size-4" aria-hidden /> {copied ? t("Kopyalandı") : t("Kodu kopyala")}
            </button>
            <button type="button" onClick={() => setInvite(null)} className="button-raised">{t("Yeni kod")}</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <InviteButton icon={Users} title={t("Birlikte sayalım")} detail={t("Telefonun ya da arkadaşın da ekler ve sayar")} disabled={busy || !ready} onClick={() => share("editor")} />
          <InviteButton icon={Eye} title={t("Yalnız izlesin")} detail={t("Canlı görür, değiştiremez")} disabled={busy || !ready} onClick={() => share("observer")} />
        </div>
      )}
      <p role="alert" className="mt-3 text-accent empty:hidden">{error}</p>

      {members.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 font-semibold">{t("Listene bağlı cihazlar")}</h3>
          <ul>
            {members.map((member) => (
              <li key={member.uid} className="flex items-center justify-between gap-3 border-t py-1.5">
                <span>
                  {t(DEVICES[member.device] ?? "Cihaz")}, {t(ROLES[member.role])} <span className="text-muted">({formatDate(member.joinedAt)})</span>
                </span>
                <button type="button" onClick={() => tracker.removeMember(member.uid)} className="min-h-11 px-2 font-semibold text-accent">{t("Kaldır")}</button>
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
    <button type="button" disabled={disabled} onClick={onClick} className="flex min-h-16 items-center gap-4 rounded-xl border border-edge bg-raised px-4 py-2.5 text-left not-disabled:hover:border-ink disabled:opacity-50">
      <Icon className="size-5 shrink-0 text-accent" aria-hidden />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-[15px] text-ink/80">{detail}</span>
      </span>
    </button>
  )
}

function Connect({ ready, showToast }: { ready: boolean; showToast: ShowToast }) {
  const t = useT()
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError("")
    try {
      const { role } = await tracker.connect(code)
      showToast({ type: "info", message: role === "editor" ? t("Bağlandın, birlikte sayıyorsunuz.") : t("Bağlandın, listeyi canlı izliyorsun.") })
    } catch (problem) {
      setError(messageOf(problem))
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="card">
      <h2 className="title text-[30px]">{t("Kodla bağlan")}</h2>
      <label htmlFor="pair-code" className="mt-2 mb-4 block text-muted">{t("Sana verilen {n} karakterli kodu yaz.", { n: CODE_LENGTH })}</label>
      <div className="flex gap-3">
        <input
          id="pair-code" autoComplete="off" spellCheck={false} value={code} onChange={(event) => setCode(cleanCode(event.target.value))}
          placeholder={"•".repeat(CODE_LENGTH)} aria-invalid={Boolean(error)} aria-describedby="pair-error"
          className="field flex-1 bg-ground text-center font-mono text-2xl tracking-[0.25em]"
        />
        <button type="submit" disabled={!ready || busy || code.length !== CODE_LENGTH} className="button-accent h-13">{busy ? t("Bağlanıyor…") : t("Bağlan")}</button>
      </div>
      <p id="pair-error" role="alert" className="mt-3 text-accent empty:hidden">{error}</p>
    </form>
  )
}

function Recovery({ ready, count, showToast }: { ready: boolean; count: number; showToast: ShowToast }) {
  const t = useT()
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
      showToast({ type: "info", message: t("Kayıtların bu bilgisayara taşındı.") })
    })

  return (
    <section className="card col-span-2">
      <h2 className="title text-[30px]">{t("Kayıtların kaybolmasın")}</h2>
      <p className="mt-2 mb-4 text-muted">
        {t("Bilgisayarı değiştirirsen ya da uygulamanın verisi silinirse listen kurtarma koduyla geri gelir. Kodu bir yere yaz ve kimseyle paylaşma.")}
      </p>
      <div className="grid grid-cols-2 gap-6">
        {saved ? (
          <div className="flex items-center gap-3">
            <output className="flex h-13 flex-1 items-center justify-center rounded-xl bg-ground font-mono text-lg select-all">{formatRecovery(saved)}</output>
            <button type="button" className="button-raised h-13" onClick={() => navigator.clipboard.writeText(formatRecovery(saved)).then(() => showToast({ type: "info", message: t("Kurtarma kodu kopyalandı.") }), () => setError(t("Kod kopyalanamadı. Elle yazabilirsin.")))}>
              <Copy className="size-4" aria-hidden /> {t("Kopyala")}
            </button>
          </div>
        ) : (
          <button type="button" disabled={busy || !ready} onClick={() => run(async () => setSaved(await tracker.recoveryCode()))} className="button-accent h-13">
            {t("Kurtarma kodumu göster")}
          </button>
        )}
        <form
          className="flex items-center gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            if (!count) return void recover()
            setConfirmation({
              title: t("Kayıtlar taşınsın mı?"),
              message: t("Koddaki liste bu bilgisayara taşınır. Buradaki {n} boss kaydının yerine geçer ve o kayıtlara bir daha dönülemez.", { n: count }),
              action: t("Taşı"),
              onConfirm: recover,
            })
          }}
        >
          <input
            aria-label={t("Kurtarma kodu")}
            autoComplete="off"
            spellCheck={false}
            value={formatRecovery(code)}
            onChange={(event) => setCode(cleanCode(event.target.value, RECOVERY_LENGTH))}
            placeholder={t("Kurtarma kodun varsa yaz")}
            className="field flex-1 bg-ground font-mono"
          />
          <button type="submit" disabled={busy || !ready || code.length !== RECOVERY_LENGTH} className="button-raised h-13">{t("Geri getir")}</button>
        </form>
      </div>
      <p role="alert" className="mt-3 text-accent empty:hidden">{error}</p>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </section>
  )
}
