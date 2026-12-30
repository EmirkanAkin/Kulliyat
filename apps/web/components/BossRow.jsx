import { useEffect, useRef, useState } from "react";
import { formatDuration, kindNote, splitName } from "@kulliyat/core";
import { HistoryButton, NoteField, nameLang, useT } from "@kulliyat/ui";
import { useConfirm } from "../lib/hooks";
import { NoteIcon, TrashIcon, UndoIcon } from "./icons";

const SLAY_MS = 450;

export default function BossRow({ boss, canEdit, actions }) {
  const t = useT();
  const [slaying, setSlaying] = useState(false);
  const [asking, setAsking] = useConfirm();
  const [noting, setNoting] = useState(false);
  /** Çizgi animasyonu bitince kaydeden iş. Oyun ya da süzgeç o arada değişip satır kapanırsa beklemeden kaydedilir. */
  const pending = useRef(null);
  useEffect(() => () => pending.current?.(), []);

  const { slain, deaths } = boss;
  const { title, epithet } = splitName(boss.name);
  const details = [kindNote(boss), boss.seconds >= 60 && t("{time} savaştın", { time: formatDuration(boss.seconds) })].filter(Boolean).join(", ");
  const slay = () => {
    actions.slash();
    setSlaying(true);
    const timer = setTimeout(() => pending.current?.(), SLAY_MS);
    pending.current = () => {
      pending.current = null;
      clearTimeout(timer);
      actions.slay(boss);
      setSlaying(false);
    };
  };

  return (
    <li className={`group flex animate-rise flex-wrap items-center gap-x-4.5 gap-y-2.5 rounded-2xl border border-edge/60 bg-panel/70 px-4 py-3 transition-opacity md:px-5 duration-300 ${slaying && !slain ? "opacity-40" : ""}`}>
      <span aria-label={t("{n} ölüm", { n: deaths })} className={`title min-w-[52px] text-5xl md:min-w-[74px] leading-[0.9] ${slain ? "text-muted" : "text-accent"}`}>
        <span key={deaths} className={`inline-block ${deaths ? "animate-pop" : ""}`}>{deaths}</span>
      </span>
      <span className="min-w-0 flex-1 basis-32">
        <span lang={nameLang(boss, boss)} className={`relative inline-block text-[19px] leading-tight font-semibold ${slain ? "text-muted" : ""}`}>
          {title}
          <span aria-hidden="true" className={`absolute top-1/2 left-0 h-0.5 bg-ink transition-[width] duration-300 ${slaying && !slain ? "w-full" : "w-0"}`} />
        </span>
        {(epithet || details) && <span className="block text-[15px] text-muted">{epithet && <span lang="en">{epithet}</span>}{epithet && details && ", "}{details}</span>}
      </span>
      <span className="-mr-2 flex md:hidden">
        <HistoryButton boss={boss} className="icon-button" />
        {canEdit && !boss.note && (
          <button type="button" onClick={() => setNoting(true)} aria-label={t("{title}: not ekle", { title })} title={t("Not ekle")} className="icon-button"><NoteIcon /></button>
        )}
      </span>
      {!canEdit && <HistoryButton boss={boss} className="icon-raised quiet size-11 max-md:hidden" />}
      {canEdit && (
        <span className="flex w-full items-center gap-2 md:w-auto">
          <HistoryButton boss={boss} className="icon-raised quiet size-11 max-md:hidden" />
          {!boss.note && (
            <button type="button" onClick={() => setNoting(true)} aria-label={t("{title}: not ekle", { title })} title={t("Not ekle")} className="icon-raised quiet size-11 max-md:hidden"><NoteIcon /></button>
          )}
          <button type="button" disabled={slain || deaths === 0} onClick={() => actions.undoDeath(boss)} aria-label={t("{title}: son ölümü geri al", { title })} title={t("Son ölümü geri al")} className={`icon-raised quiet size-11 order-last md:order-none ${slain ? "hidden" : ""}`}>
            <UndoIcon />
          </button>
          <button
            type="button"
            onClick={() => (asking ? actions.remove(boss) : setAsking(true))}
            onBlur={() => setAsking(false)}
            aria-label={asking ? t("{title} silinsin, onayla", { title }) : t("{title} kaydını sil", { title })}
            title={asking ? t("Onayla") : t("Sil")}
            className={`icon-raised h-11 order-last md:order-none ${asking ? "w-auto border-accent bg-accent px-3 font-semibold text-on-accent" : "quiet w-11"}`}
          >
            {asking ? t("Silinsin mi?") : <TrashIcon />}
          </button>
          {slain ? (
            <button type="button" onClick={() => actions.restore(boss)} className="button-raised flex-1 md:w-[236px] md:flex-none">{t("Kesilmedi yap")}</button>
          ) : (
            <>
              <button type="button" onClick={() => actions.die(boss)} className="button-accent flex-1 px-4 text-[17px] md:w-[114px] md:flex-none">{t("Öldüm")}</button>
              <button type="button" disabled={slaying} onClick={slay} className="button-ink flex-1 px-4 text-[17px] md:w-[114px] md:flex-none">{t("Kestim")}</button>
            </>
          )}
        </span>
      )}
      {(boss.note || noting) && (
        <div className="flex w-full flex-col md:-mt-1 md:pl-[92px]">
          <NoteField value={boss.note} canEdit={canEdit} startOpen={noting} onSave={(text) => actions.note(boss, text)} onClose={() => setNoting(false)} />
        </div>
      )}
    </li>
  );
}
