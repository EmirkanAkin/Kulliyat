"use client"

import { useState, type FormEvent, type ReactNode } from "react"
import { CODE_LENGTH, CODE_MINUTES, cleanCode, formatDate, type Member, type TrackerState, type TrackerStore } from "../../core/src/index.js"
import { Icon, type IconName } from "./icon"
import { useT } from "./language"
import { StreamBox } from "./stream-box"
import { useTask, type Notify } from "./task"

type Role = "editor" | "observer"
type Invite = { code: string; role: Role }
const ROLES = { editor: "Yoldaş", observer: "Gözlemci" }
const CODES = { editor: "Yoldaş kodu", observer: "Gözlemci kodu" }
const DEVICES: Record<string, string> = { web: "Web", desktop: "Masaüstü", mobile: "Telefon" }

/** `prepare`: işlemden önce oturumu açar; web'de oturum ancak ilk işlemde açılır. */
type Common = { tracker: TrackerStore; ready: boolean; notify: Notify; prepare?: () => Promise<unknown> }
type Props = Common & {
  state: Pick<TrackerState, "members" | "role" | "ownId" | "worldId">
  /** Yayın adresinin sitesi; verilmezse yayındaki site. */
  site?: string
  onConnected?: () => void
  children?: ReactNode
}

/** Birlikte oyna sayfası: listeyi paylaşma, kodla bağlanma, yayın ekranı. `children` kartların altına eklenir. */
export function Coop({ state, site, onConnected, children, ...common }: Props) {
  const t = useT()
  const { tracker, ready, notify, prepare } = common
  const connected = state.worldId !== null && state.worldId !== state.ownId
  return (
    <>
      <h1 className="title text-[44px] md:text-[64px]">{t("Birlikte oyna")}</h1>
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
              notify("info", t("Kendi listene döndün."))
            }}
          >
            {t("Bağlantıyı kes")}
          </button>
        </section>
      ) : (
        <>
          <p className="mt-3 mb-5 text-muted md:mb-7 md:text-lg">{t("Telefonunu ya da arkadaşını listene bağla; sayılar iki tarafta da aynı anda değişir.")}</p>
          <div className="grid items-start gap-4 md:grid-cols-2 md:gap-6">
            <Share members={state.members} {...common} />
            <div className="grid gap-4 md:gap-6">
              <Connect onConnected={onConnected} {...common} />
              <section className="card">
                <h2 className="title mb-2 text-[30px]">{t("Yayın ekranı")}</h2>
                <StreamBox tracker={tracker} disabled={!ready} prepare={prepare} site={site} />
              </section>
            </div>
            {children}
          </div>
        </>
      )}
    </>
  )
}

function Share({ tracker, members, ready, prepare }: Common & { members: Member[] }) {
  const t = useT()
  const [invite, setInvite] = useState<Invite | null>(null)
  const [note, setNote] = useState("")
  const { busy, error, run } = useTask()
  const share = (role: Role) =>
    run(async () => {
      setNote("")
      await prepare?.()
      setInvite(await tracker.share(role))
    })
  const copy = () => navigator.clipboard.writeText(invite!.code).then(() => setNote(t("Kopyalandı")), () => setNote(t("Kopyalanamadı, elle yaz")))

  return (
    <section className="card">
      <h2 className="title text-[30px]">{t("Listeni paylaş")}</h2>
      {invite ? (
        <div className="mt-4 flex flex-col gap-4">
          <h3 className="font-semibold">{t(CODES[invite.role])}</h3>
          <p className="-mt-3 text-muted">{t("Öteki cihazda “Kodla bağlan”a bu kodu yaz. Kod {n} dakika geçerli; kurulan bağlantı sen kaldırana kadar sürer.", { n: CODE_MINUTES })}</p>
          <output className="rounded-xl bg-ground py-5 text-center font-mono text-4xl tracking-[0.25em] select-all">{invite.code}</output>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="button-accent flex-1 px-4" onClick={copy}><Icon name="copy" size={16} /> <span role="status">{note || t("Kodu kopyala")}</span></button>
            <button type="button" onClick={() => setInvite(null)} className="button-raised">{t("Yeni kod")}</button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-col gap-3">
          <InviteButton icon="users" title={t("Birlikte sayalım")} detail={t("Telefonun ya da arkadaşın da ekler ve sayar")} disabled={busy || !ready} onClick={() => share("editor")} />
          <InviteButton icon="eye" title={t("Yalnız izlesin")} detail={t("Canlı görür, değiştiremez")} disabled={busy || !ready} onClick={() => share("observer")} />
        </div>
      )}
      <p role="alert" className="mt-3 text-accent empty:hidden">{error}</p>

      {members.length > 0 && (
        <div className="mt-6">
          <h3 className="mb-2 font-semibold">{t("Listene bağlı cihazlar")}</h3>
          <ul>
            {members.map((member) => (
              <li key={member.uid} className="flex items-center justify-between gap-3 border-t py-2">
                <span>
                  {t(DEVICES[member.device] ?? "Cihaz")}, {t(ROLES[member.role])} <span className="text-muted">({formatDate(member.joinedAt)})</span>
                </span>
                <button type="button" onClick={() => tracker.removeMember(member.uid)} className="button-raised min-h-11 px-4">{t("Kaldır")}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

type InviteButtonProps = { icon: IconName; title: string; detail: string; disabled: boolean; onClick: () => void }

function InviteButton({ icon, title, detail, disabled, onClick }: InviteButtonProps) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="button-raised min-h-16 justify-start gap-4 px-4 py-2.5 text-left font-normal">
      <Icon name={icon} className="text-accent" />
      <span>
        <span className="block font-semibold">{title}</span>
        <span className="block text-[15px] text-ink/80">{detail}</span>
      </span>
    </button>
  )
}

function Connect({ tracker, ready, notify, prepare, onConnected }: Common & { onConnected?: () => void }) {
  const t = useT()
  const [code, setCode] = useState("")
  const { busy, error, run } = useTask()
  const submit = (event: FormEvent) => {
    event.preventDefault()
    run(async () => {
      await prepare?.()
      const { role } = await tracker.connect(code)
      notify("info", role === "editor" ? t("Bağlandın, birlikte sayıyorsunuz.") : t("Bağlandın, listeyi canlı izliyorsun."))
      onConnected?.()
    })
  }

  return (
    <form onSubmit={submit} className="card">
      <h2 className="title text-[30px]">{t("Kodla bağlan")}</h2>
      <label htmlFor="pair-code" className="mt-2 mb-4 block text-muted">{t("Sana verilen {n} karakterli kodu yaz.", { n: CODE_LENGTH })}</label>
      <div className="flex gap-3">
        <input
          id="pair-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={(event) => setCode(cleanCode(event.target.value))}
          placeholder={"•".repeat(CODE_LENGTH)} aria-invalid={Boolean(error)} aria-describedby="pair-error"
          className="field flex-1 bg-ground px-2 text-center font-mono text-2xl tracking-[0.25em]"
        />
        <button type="submit" disabled={!ready || busy || code.length !== CODE_LENGTH} className="button-accent h-13 px-5">{busy ? t("Bağlanıyor…") : t("Bağlan")}</button>
      </div>
      <p id="pair-error" role="alert" className="mt-3 text-accent empty:hidden">{error}</p>
    </form>
  )
}
