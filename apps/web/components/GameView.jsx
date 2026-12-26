import { useState } from "react";
import { isActive, isKnownGame, needsRecovery } from "@kulliyat/core";
import { paletteStyle } from "../lib/look";
import { useConfirm } from "../lib/hooks";
import { Cover } from "./Art";
import BossForm from "./BossForm";
import BossRow from "./BossRow";
import { ChevronIcon, PlusIcon } from "./icons";

function subtitle({ deaths, slain, bosses }) {
  if (!bosses.length) return "Henüz boss yok, ilkini aşağıya yaz";
  if (!deaths && !slain) return `${bosses.length} boss seni bekliyor`;
  return `${deaths} ölüm, ${bosses.length} bosstan ${slain || "hiçbiri"} ${slain ? "tanesi kesildi" : "kesilmedi"}`;
}

/** Oyunun kapakları; seçili olan parlak, ötekiler hafif soluk durur. */
function Rail({ library, selected, canEdit, onSelect, onAdd }) {
  return (
    <nav aria-label="Oyunlar" className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-3.5 md:-mx-1.5 md:px-0">
      {library.map((game) => (
        <button
          key={game.id} type="button" title={game.title} aria-label={game.title} aria-pressed={game.id === selected.id} style={paletteStyle(game)}
          onClick={(event) => { onSelect(game.id); event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" }); }}
          className={`shrink-0 rounded-[14px] border-2 p-[3px] transition-opacity ${game.id === selected.id ? "border-accent" : "border-transparent opacity-70 hover:opacity-100"}`}
        >
          <Cover game={game} className="block h-[114px] w-[78px] rounded-[9px]" />
        </button>
      ))}
      {canEdit && (
        <button type="button" aria-label="Oyun ekle" title="Oyun ekle" onClick={onAdd} className="m-[5px] grid h-[114px] w-[78px] shrink-0 place-items-center rounded-[9px] border border-muted/70 bg-ground/85 hover:border-ink">
          <PlusIcon size={26} />
        </button>
      )}
    </nav>
  );
}

const Heading = ({ children }) => <h2 className="title mb-2.5 text-[30px]">{children}</h2>;

/** Oyunun henüz kaydı olmayan bossları; dokunulan boss listeye geçer. */
function Remaining({ bosses, startOpen, canEdit, onStart }) {
  const [open, setOpen] = useState(startOpen);
  return (
    <section className="mt-9">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex items-baseline gap-3 text-left">
        <span className="title text-[30px]">Sırada bekleyenler</span>
        <span className="text-muted">{bosses.length}</span>
        <ChevronIcon className={`self-center text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="mt-3 grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {bosses.map((boss) => (
            <li key={boss.id} className="border-t">
              {canEdit ? (
                <button type="button" lang="en" onClick={() => onStart(boss)} className="group flex min-h-12 w-full items-center justify-between gap-3 py-2 text-left font-medium">
                  {boss.name} <PlusIcon size={18} className="shrink-0 text-muted group-hover:text-accent" />
                </button>
              ) : (
                <span lang="en" className="flex min-h-12 items-center font-medium">{boss.name}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function RemoveGame({ game, onRemove }) {
  const [asking, setAsking] = useConfirm(5000);
  const count = game.bosses.filter((boss) => boss.recorded).length;
  return (
    <button type="button" onBlur={() => setAsking(false)} onClick={() => (asking ? onRemove(game) : setAsking(true))} className={`mt-12 min-h-11 text-left text-[15px] underline-offset-4 hover:underline ${asking ? "text-accent" : "text-muted"}`}>
      {asking ? `Emin misin? ${count ? `${count} boss kaydı da silinir ve geri gelmez.` : "Oyun listenden çıkar."} Silmek için yeniden dokun` : "Bu oyunu listemden çıkar"}
    </button>
  );
}

/** Liste hesaba değil tarayıcıya bağlıdır: verisi silinirse yalnız kurtarma koduyla geri gelir. */
const RecoveryNote = ({ onShow, onLater }) => (
  <div role="status" className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-panel py-3 pr-3 pl-5">
    <p className="flex-1 basis-60">Listen yalnız bu tarayıcıda. Verisi silinirse kaybolmasın diye kurtarma kodunu al.</p>
    <button type="button" onClick={onLater} className="min-h-11 px-3 font-semibold text-muted hover:text-ink">Sonra</button>
    <button type="button" onClick={onShow} className="button-line min-h-11 px-4">Kodu al</button>
  </div>
);

export default function GameView({ state, game, prefer, onRecovery, onSelect, onAddGame, onAddBoss, onRemoveGame, actions }) {
  const { library, canEdit, status, tracked } = state;
  const active = game.bosses.filter((boss) => boss.recorded && isActive(boss, tracked)).sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  const slain = game.bosses.filter((boss) => boss.slain).sort((a, b) => b.deaths - a.deaths);
  const waiting = game.bosses.filter((boss) => !boss.slain && !active.includes(boss));
  const rows = (bosses) => <ul>{bosses.map((boss) => <BossRow key={boss.id} boss={boss} canEdit={canEdit} actions={actions} />)}</ul>;

  return (
    <main className="relative mx-auto max-w-[1200px] px-5 pt-6 pb-14 md:px-6 md:pt-11">
      <h1 lang={isKnownGame(game.id) ? "en" : "tr"} className="title text-[clamp(56px,8vw,104px)] leading-[0.9] text-balance break-words text-shadow-[0_2px_28px_var(--ground)]">{game.title}</h1>
      <p className="mt-4 mb-8 text-[19px]">{subtitle(game)}</p>
      <Rail library={library} selected={game} canEdit={canEdit} onSelect={onSelect} onAdd={onAddGame} />

      {status === "error" ? (
        <div role="alert" className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-panel p-5">
          <p className="flex-1 basis-52">{state.error}</p>
          <button type="button" onClick={actions.retry} className="button-line">Şimdi dene</button>
        </div>
      ) : status === "loading" ? (
        <p role="status" className="mt-8 text-muted">Listen açılıyor…</p>
      ) : (
        <>
          {needsRecovery(state) && <RecoveryNote onShow={onRecovery} onLater={actions.remindLater} />}
          {canEdit ? <BossForm key={game.id} game={game} prefer={prefer} onAdd={onAddBoss} /> : <div className="h-8" />}
          {active.length > 0 && <section><Heading>Hâlâ yaşıyor</Heading>{rows(active)}</section>}
          {slain.length > 0 && <section className={active.length ? "mt-9" : ""}><Heading>Kesildi</Heading>{rows(slain)}</section>}
          {waiting.length > 0 && <Remaining key={`sira-${game.id}`} bosses={waiting} startOpen={!active.length} canEdit={canEdit} onStart={onAddBoss} />}
          {canEdit && <RemoveGame key={`sil-${game.id}`} game={game} onRemove={onRemoveGame} />}
        </>
      )}
    </main>
  );
}
