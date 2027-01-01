import { useState } from "react";
import { LANGUAGES, RECOVERY_LENGTH, cleanCode, formatRecovery } from "@kulliyat/core";
import { BackupBox, ConfirmDialog, Segment, useLanguage, useT } from "@kulliyat/ui";
import { SELECTION_KEY } from "@/lib/hooks";
import { chooseLanguage } from "@/lib/language";
import { tracker, whenReady } from "@/lib/tracker";
import { CopyIcon } from "@/components/icons";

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

/** Kartın içindeki bir ayar: solda adı ve ne işe yaradığı, sağda düğmesi, açılınca altında kendisi. */
const Row = ({ title, note, action, error, children }) => (
  <div className="border-t py-4 last:pb-0">
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <h3 className="font-semibold">{title}</h3>
        <p className="text-[15px] text-muted">{note}</p>
      </div>
      {action}
    </div>
    {children && <div className="mt-4">{children}</div>}
    <p role="alert" className="mt-3 text-[15px] text-accent empty:hidden">{error}</p>
  </div>
);
/** iPhone ya da iPad'de tarayıcıdan mı açıldı? `standalone` yalnız Safari'de vardır, ana ekrandan açılınca `true` olur. */
const inMobileSafari = () => navigator.standalone === false && navigator.maxTouchPoints > 1;
const Heading = ({ children }) => <h2 className="title mb-4 text-[30px]">{children}</h2>;
const codeField = "h-13 w-full min-w-0 rounded-xl bg-ground px-3 text-center font-mono md:text-lg";

function SavedCode({ ask }) {
  const t = useT();
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");
  const { busy, error, run } = useTask();
  const copy = () => navigator.clipboard.writeText(formatRecovery(code)).then(() => setNote(t("Kopyalandı")), () => setNote(t("Kopyalanamadı, elle yaz")));
  const renew = () => ask({
    title: t("Kod yenilensin mi?"), message: t("Eski kod bir daha çalışmaz. Yeni kodu bir yere yaz."), action: t("Yenile"),
    onConfirm: () => run(async () => {
      setNote("");
      setCode(await tracker.recoveryCode({ renew: true }));
    }),
  });
  return (
    <Row
      title={t("Kurtarma kodu")} note={t("Cihaz değişse de listen bu kodla geri gelir")} error={error}
      action={!code && <button type="button" disabled={busy} onClick={() => run(async () => setCode(await tracker.recoveryCode()))} className="button-accent min-h-11 shrink-0 px-5">{t("Kodumu göster")}</button>}
    >
      {code && (
        <>
          <output className={`${codeField} flex items-center justify-center select-all`}>{formatRecovery(code)}</output>
          <p className="mt-3 text-[15px] text-muted">{t("Tarayıcı verin silinirse ya da cihaz değiştirirsen listen bu kodla geri gelir. Bir yere yaz ve kimseyle paylaşma.")}</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" onClick={copy} className="button-raised min-h-11"><CopyIcon size={18} /> <span role="status">{note || t("Kodu kopyala")}</span></button>
            <button type="button" disabled={busy} onClick={renew} className="button-raised min-h-11">{t("Kodu yenile")}</button>
          </div>
        </>
      )}
    </Row>
  );
}

function Recover({ count, startOpen, ask, onRecovered }) {
  const t = useT();
  const [open, setOpen] = useState(startOpen);
  const [code, setCode] = useState("");
  const { busy, error, run } = useTask();
  const recover = () => run(async () => {
    await tracker.recover(code);
    onRecovered();
  });
  const submit = (event) => {
    event.preventDefault();
    if (!count) return recover();
    ask({ title: t("Kayıtlar taşınsın mı?"), message: t("Koddaki liste, buradaki {n} kaydın yerine geçer ve o kayıtlara bir daha dönülemez.", { n: count }), action: t("Taşı"), onConfirm: recover });
  };
  return (
    <Row title={t("Kodun varsa")} note={t("Eski listeni bu tarayıcıya getirir")} error={error} action={!open && <button type="button" onClick={() => setOpen(true)} className="button-raised min-h-11 shrink-0 px-5">{t("Kodu yaz")}</button>}>
      {open && (
        <form onSubmit={submit} className="flex flex-wrap gap-3">
          <input
            autoFocus aria-label={t("Kurtarma kodu")} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={formatRecovery(code)} placeholder="XXXX-XXXX-XXXX-XXXX"
            onChange={(event) => setCode(cleanCode(event.target.value, RECOVERY_LENGTH))}
            className={`${codeField} flex-1 basis-60 border border-edge placeholder:text-muted/60 focus:border-accent focus:outline-none`}
          />
          <button type="submit" disabled={busy || code.length !== RECOVERY_LENGTH} className="button-raised h-13 max-md:w-full">{t("Listemi geri getir")}</button>
        </form>
      )}
    </Row>
  );
}

function Backup({ canEdit, count, notify }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Row title={t("Yedek dosyası")} note={t("Bütün listeni dosya olarak al ya da geri yükle")} action={!open && <button type="button" onClick={() => setOpen(true)} className="button-raised min-h-11 shrink-0 px-5">{t("Aç")}</button>}>
      {open && <BackupBox tracker={tracker} canEdit={canEdit} count={count} notify={notify} />}
    </Row>
  );
}

function Sound({ sound }) {
  const t = useT();
  const on = sound.level > 0;
  return (
    <Row
      title={t("Ses")} note={t("Müzik ve kamp ateşi, boss kesince kılıç sesi")}
      action={(
        <button type="button" role="switch" aria-checked={on} aria-label={t("Ses")} onClick={sound.toggle} className={`h-8 w-14 shrink-0 rounded-full border p-[3px] transition-colors ${on ? "border-accent bg-accent" : "border-edge bg-raised"}`}>
          <span className={`block size-6 rounded-full transition-transform ${on ? "translate-x-6 bg-on-accent" : "bg-ink"}`} />
        </button>
      )}
    >
      {on && <input type="range" min="0.05" max="1" step="0.05" value={sound.level} aria-label={t("Ses düzeyi")} onChange={(event) => sound.setLevel(Number(event.target.value))} className="h-11 w-full cursor-pointer accent-(--accent)" />}
    </Row>
  );
}

/** `recovering`: kurtarma kodunu yazma yeri açık gelir. */
export default function SettingsView({ state, sound, notify, recovering, onRecovered }) {
  const t = useT();
  const language = useLanguage();
  const [confirmation, setConfirmation] = useState(null);
  const { busy, error, run } = useTask();
  const count = state.bosses.length + state.past.length;
  const erase = () => run(async () => {
    await tracker.deleteEverything();
    localStorage.removeItem(SELECTION_KEY);
    location.reload();
  });
  const askErase = () => setConfirmation({
    title: t("Her şey silinsin mi?"),
    message: t("Oyunların, bossların, ölümlerin ve kurtarma kodun sunucudan ve bu tarayıcıdan silinir. Listene bağlı cihazlar da ayrılır. Geri alınamaz."),
    action: t("Hepsini sil"),
    onConfirm: erase,
  });
  return (
    <>
      <h1 className="title text-[44px] md:text-[64px]">{t("Ayarlar")}</h1>
      <div className="mt-6 grid items-start gap-4 md:mt-8 md:grid-cols-2 md:gap-6">
        <section className="card">
          <Heading>{t("Kayıtların kaybolmasın")}</Heading>
          {state.connected ? (
            <p className="text-muted">{t("Kurtarma kodu ve kayıtları silme, yoldaşının listesinden ayrılınca burada çıkar.")}</p>
          ) : (
            <>
              <SavedCode ask={setConfirmation} />
              <Recover count={count} startOpen={recovering} ask={setConfirmation} onRecovered={onRecovered} />
              <Backup canEdit={state.canEdit} count={count} notify={notify} />
              {inMobileSafari() && <Row title={t("Ana ekrana ekle")} note={t("Safari'de Paylaş düğmesine, sonra “Ana Ekrana Ekle”ye bas. Külliyat uygulama gibi açılır. Listen oraya kurtarma kodunla taşınır.")} />}
            </>
          )}
        </section>
        <section className="card">
          <Heading>{t("Dil ve ses")}</Heading>
          <Row title={t("Dil")} note={t("Ekrandaki bütün yazılar")} action={<Segment label={t("Dil")} options={Object.entries(LANGUAGES)} value={language} onChange={chooseLanguage} />} />
          <Sound sound={sound} />
        </section>
        {state.ownId && !state.connected && (
          <section className="card">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="font-semibold">{t("Bütün kayıtlarımı sil")}</h2>
                <p className="text-[15px] text-muted">{t("Geri alınamaz, önce onay sorulur")}</p>
              </div>
              <button type="button" disabled={busy} onClick={askErase} className="button-raised min-h-11 shrink-0 px-5">{t(busy ? "Siliniyor…" : "Sil")}</button>
            </div>
            <p role="alert" className="mt-3 text-[15px] text-accent empty:hidden">{error}</p>
          </section>
        )}
      </div>
      <ConfirmDialog confirmation={confirmation} onClose={() => setConfirmation(null)} />
    </>
  );
}
