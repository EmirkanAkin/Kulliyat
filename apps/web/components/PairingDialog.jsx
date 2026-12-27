import { useEffect, useRef, useState } from "react";
import { CODE_LENGTH, CODE_MINUTES, RECOVERY_LENGTH, cleanCode, formatDate, formatRecovery } from "@kulliyat/core";
import { BackupBox, StreamBox, useT } from "@kulliyat/ui";
import { tracker, whenReady } from "../lib/tracker";
import { BackIcon, CloseIcon, CopyIcon } from "./icons";

const ROLES = { editor: "Yoldaş", observer: "Gözlemci" };
const INVITES = { editor: "Yoldaş kodu", observer: "Gözlemci kodu" };
const DEVICES = { web: "Web", desktop: "Masaüstü", mobile: "Telefon" };
const TITLES = { menu: "Birlikte say", recover: "Kurtarma kodu", stream: "Yayın ekranı", backup: "Yedek dosyası", erase: "Her şeyi sil" };
const codeField = "w-full rounded-xl border border-line bg-panel text-center font-mono text-ink placeholder:text-muted/60 focus:border-accent focus:outline-none";

const Option = ({ title, note, ...props }) => (
  <button type="button" className="flex min-h-16 w-full flex-col justify-center rounded-xl border border-edge bg-raised px-4 py-2.5 text-left transition-colors hover:border-ink disabled:opacity-50" {...props}>
    <span className="font-semibold">{title}</span>
    <span className="text-[15px] text-muted">{note}</span>
  </button>
);
const Label = ({ children }) => <h3 className="mb-2 font-semibold">{children}</h3>;
const Problem = ({ id, children }) => <p id={id} role="alert" className="text-[15px] text-accent empty:hidden">{children}</p>;

/** Sunucuya giden işlemlerin bekleme ve hata durumu. */
function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const run = async (action) => {
    setBusy(true);
    setError("");
    try {
      await whenReady();
      await action();
    } catch (problem) {
      setError(problem.message);
    }
    setBusy(false);
  };
  return { busy, error, run };
}

function CopyButton({ text }) {
  const t = useT();
  const [note, setNote] = useState("");
  const copy = () => navigator.clipboard.writeText(text).then(() => setNote(t("Kopyalandı")), () => setNote(t("Kopyalanamadı, elle yaz")));
  return <button type="button" onClick={copy} className="button-raised w-full"><CopyIcon /> <span role="status">{note || t("Kodu kopyala")}</span></button>;
}

function Connect({ onConnected }) {
  const t = useT();
  const [code, setCode] = useState("");
  const { busy, error, run } = useTask();
  const submit = (event) => {
    event.preventDefault();
    run(async () => onConnected((await tracker.connect(code)).role));
  };
  return (
    <form onSubmit={submit}>
      <Label><label htmlFor="pair-code">{t("Sana verilen kodu gir")}</label></Label>
      <div className="flex gap-2.5">
        <input
          id="pair-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} placeholder={"•".repeat(CODE_LENGTH)}
          onChange={(event) => setCode(cleanCode(event.target.value))} aria-invalid={Boolean(error)} aria-describedby="pair-error"
          className={`${codeField} h-13 min-w-0 flex-1 text-2xl tracking-[0.25em]`}
        />
        <button type="submit" disabled={busy || code.length !== CODE_LENGTH} className="button-accent h-13">{busy ? t("Bağlanıyor…") : t("Bağlan")}</button>
      </div>
      <div className="mt-2"><Problem id="pair-error">{error}</Problem></div>
    </form>
  );
}

function Menu({ members, canDelete, onConnected, onInvite, onOpen }) {
  const t = useT();
  const { busy, error, run } = useTask();
  const share = (role) => run(async () => onInvite(await tracker.share(role)));
  return (
    <>
      <Connect onConnected={onConnected} />
      <section className="flex flex-col gap-2">
        <Label>{t("Kendi listeni paylaş")}</Label>
        <Option disabled={busy} onClick={() => share("editor")} title={t("Birlikte sayalım")} note={t("Telefonun ya da arkadaşın da ekler ve sayar")} />
        <Option disabled={busy} onClick={() => share("observer")} title={t("Yalnız izlesin")} note={t("Canlı görür, değiştiremez")} />
        <Problem>{error}</Problem>
      </section>
      <section>
        <Label>{t("Yayın yapıyorsan")}</Label>
        <Option onClick={() => onOpen("stream")} title={t("Yayın ekranı")} note={t("Ölüm sayın OBS'te kendiliğinden değişir")} />
      </section>
      <section className="flex flex-col gap-2">
        <Label>{t("Kayıtların kaybolmasın")}</Label>
        <Option onClick={() => onOpen("recover")} title={t("Kurtarma kodu")} note={t("Cihaz değişse de listen bu kodla geri gelir")} />
        <Option onClick={() => onOpen("backup")} title={t("Yedek dosyası")} note={t("Bütün listeni dosya olarak al ya da geri yükle")} />
      </section>
      {members.length > 0 && (
        <section>
          <Label>{t("Listene bağlı cihazlar")}</Label>
          <ul>
            {members.map((member) => (
              <li key={member.uid} className="flex items-center justify-between gap-3 border-t py-1">
                <span>{t(DEVICES[member.device] ?? "Cihaz")}, {t(ROLES[member.role])} <span className="text-muted">({formatDate(member.joinedAt, "date")})</span></span>
                <button type="button" onClick={() => tracker.removeMember(member.uid)} className="min-h-11 px-2 font-semibold text-accent">{t("Kaldır")}</button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {canDelete && <button type="button" onClick={() => onOpen("erase")} className="-my-2 min-h-11 text-left text-[15px] text-muted underline-offset-4 hover:underline">{t("Bütün kayıtlarımı sil")}</button>}
    </>
  );
}

function Invite({ invite }) {
  const t = useT();
  return (
    <>
      <output className={`${codeField} block py-5 text-[40px] tracking-[0.25em] select-all`}>{invite.code}</output>
      <CopyButton text={invite.code} />
      <p className="text-muted">{t("Öteki cihazda “Kodla bağlan”a bu kodu yaz. Kod {n} dakika geçerli; kurulan bağlantı sen kaldırana kadar sürer.", { n: CODE_MINUTES })}</p>
    </>
  );
}

function Recovery({ count, onRecovered }) {
  const t = useT();
  const [saved, setSaved] = useState("");
  const [code, setCode] = useState("");
  const [asking, setAsking] = useState(false);
  const { busy, error, run } = useTask();
  const submit = (event) => {
    event.preventDefault();
    if (count && !asking) return setAsking(true);
    setAsking(false);
    run(async () => {
      await tracker.recover(code);
      onRecovered();
    });
  };
  return (
    <>
      <p className="text-muted">{t("Tarayıcı verin silinirse ya da cihaz değiştirirsen listen bu kodla geri gelir. Bir yere yaz ve kimseyle paylaşma.")}</p>
      {saved ? (
        <>
          <output className={`${codeField} block py-4 text-lg select-all`}>{formatRecovery(saved)}</output>
          <CopyButton text={formatRecovery(saved)} />
        </>
      ) : (
        <button type="button" disabled={busy} onClick={() => run(async () => setSaved(await tracker.recoveryCode()))} className="button-accent">{t("Kurtarma kodumu göster")}</button>
      )}
      <form onSubmit={submit} className="flex flex-col gap-3 border-t pt-5">
        <Label><label htmlFor="recovery-code">{t("Elinde bir kurtarma kodu mu var?")}</label></Label>
        <input
          id="recovery-code" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={formatRecovery(code)} placeholder="XXXX-XXXX-XXXX-XXXX"
          onChange={(event) => { setCode(cleanCode(event.target.value, RECOVERY_LENGTH)); setAsking(false); }}
          className={`${codeField} h-13 text-lg`}
        />
        {asking && <p role="alert" className="text-accent">{t("Koddaki liste, buradaki {n} kaydın yerine geçer ve o kayıtlara bir daha dönülemez.", { n: count })}</p>}
        <button type="submit" disabled={busy || code.length !== RECOVERY_LENGTH} className="button-raised">{asking ? t("Eminim, taşı") : t("Listemi geri getir")}</button>
      </form>
      <Problem>{error}</Problem>
    </>
  );
}

function Erase({ onCancel }) {
  const t = useT();
  const { busy, error, run } = useTask();
  const erase = () => run(async () => {
    await tracker.deleteEverything();
    localStorage.removeItem("selected_game");
    location.reload();
  });
  return (
    <>
      <p>{t("Oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu tarayıcıdan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz.")}</p>
      <div className="flex gap-2.5">
        <button type="button" disabled={busy} onClick={onCancel} className="button-raised flex-1">{t("Vazgeç")}</button>
        <button type="button" disabled={busy} onClick={erase} className="button-accent flex-1">{busy ? t("Siliniyor…") : t("Hepsini sil")}</button>
      </div>
      <Problem>{error}</Problem>
    </>
  );
}

export default function PairingDialog({ start, members, count, canEdit, canDelete, notify, onClose, onConnected, onRecovered }) {
  const t = useT();
  const [view, setView] = useState(start); // "menu" | "recover" | "stream" | "backup" | "erase" | { code, role }
  const dialog = useRef(null);
  useEffect(() => dialog.current.showModal(), []);

  return (
    <dialog
      ref={dialog} onClose={onClose} aria-labelledby="pair-title"
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      className="m-auto max-h-[94dvh] w-[calc(100%-1.5rem)] max-w-md rounded-[22px] bg-ground text-ink backdrop:bg-black/75"
    >
      <header className="flex items-center gap-1 pt-5 pr-4 pl-6">
        {view !== "menu" && <button type="button" onClick={() => setView("menu")} aria-label={t("Geri")} className="icon-button -ml-3"><BackIcon /></button>}
        <h2 id="pair-title" className="title flex-1 text-4xl">{t(TITLES[view] ?? INVITES[view.role])}</h2>
        <button type="button" onClick={() => dialog.current.close()} aria-label={t("Kapat")} className="icon-button"><CloseIcon /></button>
      </header>
      <div className="flex flex-col gap-6 p-6">
        {view === "menu" ? <Menu members={members} canDelete={canDelete} onConnected={onConnected} onInvite={setView} onOpen={setView} />
          : view === "recover" ? <Recovery count={count} onRecovered={onRecovered} />
            : view === "stream" ? <StreamBox tracker={tracker} prepare={whenReady} site={location.origin} />
            : view === "backup" ? <BackupBox tracker={tracker} canEdit={canEdit} count={count} notify={notify} />
            : view === "erase" ? <Erase onCancel={() => setView("menu")} />
              : <Invite invite={view} />}
      </div>
    </dialog>
  );
}
