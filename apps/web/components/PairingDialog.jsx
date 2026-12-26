import { useEffect, useRef, useState } from "react";
import { CODE_LENGTH, CODE_MINUTES, RECOVERY_LENGTH, cleanCode, formatRecovery } from "@kulliyat/core";
import { tracker } from "../lib/tracker";
import Corners from "./Corners";
import { BackIcon, CloseIcon, CopyIcon } from "./icons";

const ROLES = { editor: "Yoldaş", observer: "Gözlemci" };
const DEVICES = { web: "Web", desktop: "Masaüstü", mobile: "Telefon" };
const option = "flex w-full cursor-pointer flex-col items-center gap-1 border border-[#4a3f2d] bg-[#181208] px-4 py-3 text-[#cdb978] transition-colors hover:border-[#b8a665] hover:bg-[#221a0c] hover:text-[#E6DFC8] disabled:cursor-wait disabled:opacity-60";

function Menu({ members, busy, onShare, onConnect, onRecover }) {
  return (
    <>
      <p className="text-center text-[13px] leading-relaxed text-[#cdbb80]">Dünyanı bir arkadaşına ya da başka bir cihazına aç; istersen onların dünyasına katıl.</p>
      <section className="flex w-full flex-col gap-2 border border-[#332b1f] bg-[#0f0c08] p-3">
        <h3 className="mb-1 text-center font-serif text-[12px] tracking-widest text-[#E6DFC8] uppercase">Kendi dünyanı paylaş</h3>
        <button type="button" disabled={busy} onClick={() => onShare("editor")} className={option}>
          <span className="font-serif text-[13px] tracking-wider">Yoldaş daveti</span>
          <span className="text-[11px] text-[#a09060]">Seninle birlikte ekler ve işaretler</span>
        </button>
        <button type="button" disabled={busy} onClick={() => onShare("observer")} className={option}>
          <span className="font-serif text-[13px] tracking-wider">Gözlemci daveti</span>
          <span className="text-[11px] text-[#a09060]">Yalnız izler, değiştiremez</span>
        </button>
      </section>
      <button type="button" onClick={onConnect} className={option}>
        <span className="font-serif text-[13px] tracking-wider">Mühre bağlan</span>
        <span className="text-[11px] text-[#a09060]">Sana verilen kodu gir</span>
      </button>
      <button type="button" onClick={onRecover} className={option}>
        <span className="font-serif text-[13px] tracking-wider">Kurtarma kodu</span>
        <span className="text-[11px] text-[#a09060]">Cihaz değişse de kayıtların geri gelsin</span>
      </button>
      {members.length > 0 && (
        <section className="w-full">
          <h3 className="mb-2 font-serif text-[12px] tracking-widest text-[#E6DFC8] uppercase">Dünyana bağlı cihazlar</h3>
          <ul className="flex flex-col gap-1">
            {members.map((member) => (
              <li key={member.uid} className="flex items-center justify-between gap-3 border border-[#332b1f] px-3 py-1 text-[12px] text-[#cdbb80]">
                <span>{DEVICES[member.device] ?? "Cihaz"} · {ROLES[member.role]} · {new Date(member.joinedAt).toLocaleDateString("tr-TR")}</span>
                <button type="button" onClick={() => tracker.removeMember(member.uid)} className="min-h-9 cursor-pointer px-2 text-[#e58080] hover:text-[#ff9f9f]">Kaldır</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

function Invite({ invite }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(invite.code);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };
  return (
    <>
      <p className="text-[12px] tracking-wider text-[#cdbb80]">{ROLES[invite.role]} daveti</p>
      <output className="border border-[#b8a665] bg-[#1a1508]/50 px-5 py-4 font-mono text-[32px] tracking-[0.25em] text-[#E6DFC8] shadow-[0_0_20px_rgba(180,148,60,0.2)] select-all">{invite.code}</output>
      <button type="button" onClick={copy} className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-[13px] text-[#d8c684] hover:text-white"><CopyIcon /> {copied ? "Kopyalandı" : "Kodu kopyala"}</button>
      <p className="max-w-[290px] text-center text-[12px] leading-relaxed text-[#cdbb80]">Diğer cihazda “Mühre bağlan”a bu kodu gir. Kod {CODE_MINUTES} dakika geçerlidir; kurulan bağlantı sen kaldırana kadar sürer.</p>
    </>
  );
}

function Connect({ onConnected }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      onConnected((await tracker.connect(code)).role);
    } catch (problem) {
      setError(problem.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="flex w-full flex-col items-center gap-5">
      <label htmlFor="pair-code" className="text-[13px] text-[#cdbb80]">6 karakterli mühür kodu</label>
      <input
        id="pair-code" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false}
        value={code} onChange={(event) => setCode(cleanCode(event.target.value))} placeholder={"•".repeat(CODE_LENGTH)}
        aria-invalid={Boolean(error)} aria-describedby="pair-error"
        className="w-56 border-b-2 border-[#8a7440] bg-[#050505] px-2 py-2 text-center font-mono text-[28px] tracking-[0.25em] text-[#E6DFC8] placeholder:text-[#5a5040] focus:border-[#d4af37] focus:outline-none"
      />
      <p id="pair-error" role="alert" className="min-h-5 text-center text-[13px] text-[#f08a7d]">{error}</p>
      <button type="submit" disabled={busy || code.length !== CODE_LENGTH} className={`${option} max-w-[220px] font-serif text-[13px] tracking-[0.2em] uppercase disabled:cursor-not-allowed`}>{busy ? "Bağlanıyor…" : "Bağlan"}</button>
    </form>
  );
}

function Recovery({ count, onRecovered }) {
  const [saved, setSaved] = useState("");
  const [code, setCode] = useState("");
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState({ error: false, text: "" });
  const run = async (action) => {
    setBusy(true);
    setNote({ error: false, text: "" });
    try {
      await action();
    } catch (problem) {
      setNote({ error: true, text: problem.message });
    }
    setBusy(false);
  };
  const submit = (event) => {
    event.preventDefault();
    if (count && !asking) return setAsking(true);
    setAsking(false);
    run(async () => {
      await tracker.recover(code);
      onRecovered();
    });
  };
  const copy = () => navigator.clipboard.writeText(formatRecovery(saved)).then(
    () => setNote({ error: false, text: "Kopyalandı." }),
    () => setNote({ error: true, text: "Kopyalanamadı. Elle yazabilirsin." }),
  );
  return (
    <>
      <p className="text-center text-[13px] leading-relaxed text-[#cdbb80]">Tarayıcı verin silinirse ya da cihaz değiştirirsen listen bu kodla geri gelir. Kodu bir yere yaz ve kimseyle paylaşma.</p>
      {saved ? (
        <>
          <output className="w-full border border-[#b8a665] bg-[#1a1508]/50 px-2 py-3 text-center font-mono text-[17px] text-[#E6DFC8] select-all">{formatRecovery(saved)}</output>
          <button type="button" onClick={copy} className="flex min-h-11 cursor-pointer items-center gap-2 px-3 text-[13px] text-[#d8c684] hover:text-white"><CopyIcon /> Kodu kopyala</button>
        </>
      ) : (
        <button type="button" disabled={busy} onClick={() => run(async () => setSaved(await tracker.recoveryCode()))} className={option}>Kurtarma kodumu göster</button>
      )}
      <form onSubmit={submit} className="flex w-full flex-col gap-3 border-t border-[#332b1f] pt-5">
        <label htmlFor="recovery-code" className="text-center text-[13px] text-[#cdbb80]">Elinde bir kurtarma kodu mu var?</label>
        <input
          id="recovery-code" autoComplete="off" autoCapitalize="characters" spellCheck={false}
          value={formatRecovery(code)} onChange={(event) => { setCode(cleanCode(event.target.value, RECOVERY_LENGTH)); setAsking(false); }}
          placeholder="XXXX-XXXX-XXXX-XXXX"
          className="w-full border-b-2 border-[#8a7440] bg-[#050505] px-2 py-2 text-center font-mono text-[17px] text-[#E6DFC8] placeholder:text-[#6f6450] focus:border-[#d4af37] focus:outline-none"
        />
        {asking && <p role="alert" className="text-center text-[13px] text-[#f0a99f]">Koddaki liste, buradaki {count} kaydın yerine geçer ve o kayıtlara bir daha dönülemez.</p>}
        <button type="submit" disabled={busy || code.length !== RECOVERY_LENGTH} className={`${option} disabled:cursor-not-allowed`}>{asking ? "Eminim, taşı" : "Kayıtlarımı geri getir"}</button>
      </form>
      <p role="status" className={`min-h-5 text-center text-[13px] ${note.error ? "text-[#f08a7d]" : "text-[#cdbb80]"}`}>{note.text}</p>
    </>
  );
}

export default function PairingDialog({ members, count, onClose, onConnected, onRecovered }) {
  const [view, setView] = useState("menu"); // "menu" | "connect" | "recover" | { code, role }
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);

  useEffect(() => {
    dialog.current.showModal();
  }, []);

  const share = async (role) => {
    setBusy(true);
    setError("");
    try {
      setView(await tracker.share(role));
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
      aria-labelledby="pair-title"
      className="m-auto w-[calc(100%-2rem)] max-w-md border border-[#6a5a38] bg-[#0c0a07] text-[#E6DFC8] shadow-[0_0_50px_rgba(180,148,60,0.15)] backdrop:bg-black/80 backdrop:backdrop-blur-sm"
    >
      <Corners className="border-[#AC8A34]" />
      <header className="flex items-center justify-between border-b border-[#2a2214] py-2 pr-2 pl-4">
        <h2 id="pair-title" className="font-serif text-[15px] tracking-[0.15em] uppercase">Ruh çağırma ayini</h2>
        <button type="button" onClick={() => dialog.current.close()} aria-label="Kapat" className="icon-button"><CloseIcon /></button>
      </header>
      <div className="flex min-h-[260px] flex-col items-center justify-center gap-5 p-6">
        {view === "menu" ? <Menu members={members} busy={busy} onShare={share} onConnect={() => { setError(""); setView("connect"); }} onRecover={() => { setError(""); setView("recover"); }} /> : view === "recover" ? <Recovery count={count} onRecovered={onRecovered} /> : view === "connect" ? <Connect onConnected={onConnected} /> : <Invite invite={view} />}
        {error && <p role="alert" className="text-center text-[13px] text-[#f08a7d]">{error}</p>}
      </div>
      {view !== "menu" && (
        <button type="button" onClick={() => setView("menu")} className="flex min-h-11 cursor-pointer items-center gap-1 px-4 text-[12px] text-[#b3a26c] hover:text-[#E6DFC8]"><BackIcon /> Geri</button>
      )}
    </dialog>
  );
}
