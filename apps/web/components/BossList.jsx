import { useEffect, useRef, useState } from "react";
import { gameInfo, isCatalogBoss, isKnownGame } from "@kulliyat/core";
import Corners from "./Corners";
import { TrashIcon, UndoIcon } from "./icons";

const SLAY_MS = 800;
const REMOVE_MS = 450;
const CONFIRM_MS = 3500;

/** Bilinen adlar İngilizcedir; "I" harfi Türkçe kurala göre "I/İ" diye bozulmasın. */
const nameLang = (boss) => (isCatalogBoss(boss.game, boss.name) ? "en" : "tr");

const Swords = () => (
  <span aria-hidden="true" className="animate-sword-swing absolute -top-2 left-0 z-20" style={{ transformOrigin: "bottom center" }}>
    <svg width="24" height="24" viewBox="0 0 100 100" fill="none" style={{ filter: "drop-shadow(0 0 4px rgba(212,175,55,.6))" }}>
      <path d="M45 10 50 0l5 10v55H45Z" fill="#E6DFC8" />
      <rect x="30" y="65" width="40" height="6" fill="#B4943C" />
      <rect x="42" y="71" width="16" height="20" fill="#332b1f" />
      <circle cx="50" cy="95" r="5" fill="#B4943C" />
    </svg>
  </span>
);

/** Silme iki dokunuşta olur: ilki sorar, ikincisi siler. */
function RemoveButton({ boss, onConfirm }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return undefined;
    const timer = setTimeout(() => setAsking(false), CONFIRM_MS);
    return () => clearTimeout(timer);
  }, [asking]);
  return (
    <button
      type="button"
      onClick={() => (asking ? onConfirm() : setAsking(true))}
      onBlur={() => setAsking(false)}
      aria-label={asking ? `${boss.name} silinsin, onayla` : `${boss.name} kaydını sil`}
      title={asking ? "Onayla" : "Sil"}
      className={`flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center border px-2 text-[11px] font-semibold transition-colors ${
        asking ? "border-[#a33] bg-[#3a0f0f] text-[#ff9a8f]" : "border-[#332b1f] bg-[#0a0907] text-[#9a8d68] hover:border-[#4a3f2d] hover:text-[#d8c684]"
      }`}
    >
      {asking ? "Sil?" : <TrashIcon />}
    </button>
  );
}

function BossRow({ boss, canEdit, kindled, isNew, actions }) {
  const [phase, setPhase] = useState(null); // "slay" | "remove"
  const [hit, setHit] = useState(0);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const later = (next, wait, run) => {
    setPhase(next);
    timer.current = setTimeout(() => { run(); setPhase(null); }, wait);
  };
  const game = gameInfo(boss.game, boss.gameTitle);
  const slain = boss.slain;

  return (
    <li
      className={`relative flex flex-col gap-2 border px-4 py-3 transition-all duration-500 md:flex-row md:items-center md:gap-4 md:py-2 ${
        slain ? "border-[#2a2214] bg-[#080704]/90" : "border-[#332b1f] bg-[#0c0a07]/95 hover:bg-[#110e0a]"
      } ${phase === "slay" ? "scale-[0.98] border-[#3a7a3a]/50 bg-[#0f2a0f]/40 opacity-60" : ""} ${phase === "remove" ? "animate-burn-away" : isNew ? "animate-summon-sign" : ""}`}
    >
      {hit > 0 && <span key={hit} aria-hidden="true" className="animate-blood-flash pointer-events-none absolute inset-0 bg-[#7a1a1a]" />}
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-[2px] ${slain ? "bg-[#AC8A34]/25" : "bg-[#AC8A34]/60"}`} />
      <Corners at={["tl", "br"]} className={slain ? "border-[#AC8A34]/25" : "border-[#AC8A34]/60"} />

      <div className="flex min-w-0 items-center gap-3 md:flex-1">
        <span lang={isKnownGame(boss.game) ? "en" : "tr"} className={`w-24 shrink-0 truncate text-[10px] tracking-[0.1em] uppercase ${slain ? "text-[#8f8360]" : "text-[#b3a26c]"}`}>{game.title}</span>
        <span className="relative min-w-0 flex-1">
          {phase === "slay" && <Swords />}
          <span
            lang={nameLang(boss)}
            title={boss.name}
            className={`block font-serif text-[14px] break-words md:truncate tracking-[0.05em] uppercase ${
              slain ? "text-[#a79f88] line-through decoration-[#a79f88]/60" : kindled ? "font-semibold text-white" : "text-stone-200"
            }`}
          >
            {boss.name}
          </span>
          <span aria-hidden="true" className="absolute top-1/2 left-0 h-[1.5px] bg-gradient-to-r from-transparent to-[#E6DFC8] transition-[width] duration-500" style={{ width: phase === "slay" ? "100%" : 0 }} />
        </span>
        <span className="flex shrink-0 items-center gap-1.5" title="Ölüm sayısı">
          {/* eslint-disable-next-line @next/next/no-img-element -- 2 KB'lık yerel SVG */}
          <img src={slain ? "/whitedeath-icon.svg" : "/death-icon.svg"} alt="Ölüm" width={15} height={15} className={slain ? "opacity-50" : "opacity-80"} />
          <span className={`min-w-7 text-right text-[16px] tabular-nums ${slain ? "text-[#a79f88]" : "text-[#E6DFC8]"}`}>{boss.deaths}</span>
        </span>
      </div>

      {(canEdit || slain) && (
        <div className="flex items-center gap-2">
          {slain ? (
            <>
              <span className="flex flex-1 items-center gap-2 font-serif text-[11px] tracking-[0.15em] text-[#c26a5a] uppercase md:w-[118px] md:flex-none">
                {/* eslint-disable-next-line @next/next/no-img-element -- 2 KB'lık yerel SVG */}
                <img src="/slain.svg" alt="" width={24} height={24} /> Kesildi
              </span>
              {canEdit && (
                <button type="button" onClick={() => actions.restore(boss)} className="action border-[#332b1f] bg-[#0a0907] text-[#b3a26c] hover:border-[#4a3f2d] hover:text-[#d8c684]">
                  <UndoIcon /> Geri al
                </button>
              )}
            </>
          ) : (
            <>
              <button type="button" disabled={phase === "slay"} onClick={() => { actions.slash(); later("slay", SLAY_MS, () => actions.slay(boss)); }} className="action chamfer border-[#3a7a3a] bg-[#0f2a0f] text-[#7cc77c] hover:border-[#4a9a4a] hover:bg-[#153015] hover:text-[#98e098]">
                Kesildi
              </button>
              <button type="button" onClick={() => { setHit(hit + 1); actions.die(boss); }} className="action chamfer border-[#8a3838] bg-[#2a0f0f] text-[#e58080] hover:border-[#a84a4a] hover:bg-[#351515] hover:text-[#ff9f9f]">
                Öldün
              </button>
              <button type="button" disabled={boss.deaths === 0} onClick={() => actions.undoDeath(boss)} aria-label={`${boss.name}: son ölümü geri al`} title="Son ölümü geri al" className="flex h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center border border-[#332b1f] bg-[#0a0907] text-[#b3a26c] transition-colors hover:border-[#4a3f2d] hover:text-[#d8c684] disabled:cursor-default disabled:opacity-35">
                <UndoIcon />
              </button>
            </>
          )}
          {canEdit && <RemoveButton boss={boss} onConfirm={() => later("remove", REMOVE_MS, () => actions.remove(boss))} />}
        </div>
      )}
    </li>
  );
}

const Divider = () => (
  <div aria-hidden="true" className="flex h-9 w-full items-center gap-3">
    <span className="h-px flex-1 bg-gradient-to-r from-[#b4943c]/40 to-[#b4943c]/10" />
    <span className="size-2 rotate-45 border border-[#B4943C]/50" />
    <span className="h-px flex-1 bg-gradient-to-l from-[#b4943c]/40 to-[#b4943c]/10" />
  </div>
);

export default function BossList({ active, slain, ...props }) {
  const rows = (bosses) => bosses.map((boss) => <BossRow key={boss.id} boss={boss} isNew={boss.id === props.newId} {...props} />);
  return (
    <div className="mt-6 w-full max-w-5xl">
      {active.length > 0 && <ul aria-label="Süren savaşlar" className="flex flex-col gap-1">{rows(active)}</ul>}
      {active.length > 0 && slain.length > 0 && <Divider />}
      {slain.length > 0 && <ul aria-label="Kesilenler" className="flex flex-col gap-1">{rows(slain)}</ul>}
    </div>
  );
}
