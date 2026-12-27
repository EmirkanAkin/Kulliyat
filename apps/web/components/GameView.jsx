import { useState } from "react";
import { isKnownGame, needsRecovery, splitBosses } from "@kulliyat/core";
import { Cover, paletteStyle } from "@kulliyat/ui";
import { useConfirm } from "../lib/hooks";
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
        <button type="button" aria-label="Oyun ekle" title="Oyun ekle" onClick={onAdd} className="icon-raised m-[5px] h-[114px] w-[78px]">
          <PlusIcon size={26} />
        </button>
      )}
    </nav>
  );
}

const FILTERS = [["all", "Hepsi"], ["alive", "Kalan"], ["slain", "Kesilen"]];
const EMPTY = { alive: "Kesilmeyen boss kalmadı.", slain: "Bu oyunda henüz boss kesmedin." };

/**
 * Sıra, sayfa açıkken değişmez: düğmeler satırların üstündedir, ölüm eklendikçe satırlar yer değiştirse yanlış bossa
 * basılırdı. Listeye yeni giren boss başa gelir.
 */
function useSteadyOrder(bosses) {
  const [order, setOrder] = useState(() => bosses.map((boss) => boss.id));
  const byId = new Map(bosses.map((boss) => [boss.id, boss]));
  const known = new Set(order);
  const next = [...bosses.map((boss) => boss.id).filter((id) => !known.has(id)), ...order.filter((id) => byId.has(id))];
  if (next.length !== order.length || next.some((id, index) => id !== order[index])) setOrder(next);
  return next.map((id) => byId.get(id));
}

/** Oynanan bosslar; masaüstündeki ve telefondaki gibi en çok öldürenden başlar, kesilenler aralarında durur. */
function Met({ bosses, filter, onFilter, canEdit, actions }) {
  const ordered = useSteadyOrder(bosses);
  const rows = ordered.filter((boss) => filter === "all" || boss.slain === (filter === "slain"));
  return (
    <section aria-label="Bosslar">
      <div role="group" aria-label="Süz" className="mb-4 flex h-11 items-center rounded-xl border border-edge bg-raised px-1 md:w-fit">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => onFilter(id)} className={`h-9 flex-1 rounded-lg px-3.5 font-medium transition-colors md:flex-none ${filter === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>{label}</button>
        ))}
      </div>
      {rows.length ? <ul>{rows.map((boss) => <BossRow key={boss.id} boss={boss} canEdit={canEdit} actions={actions} />)}</ul> : <p className="py-4 text-muted">{EMPTY[filter]}</p>}
    </section>
  );
}

/** Oyunun henüz kaydı olmayan bossları; dokunulan boss listeye geçer. */
function Remaining({ bosses, startOpen, canEdit, onStart }) {
  const [toggled, setToggled] = useState(null);
  const open = toggled ?? startOpen;
  return (
    <section className="mt-9">
      <button type="button" aria-expanded={open} onClick={() => setToggled(!open)} className="flex items-baseline gap-3 text-left">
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
    <button type="button" onClick={onShow} className="button-raised min-h-11 px-4">Kodu al</button>
  </div>
);

export default function GameView({ state, game, prefer, onRecovery, onSelect, onAddGame, onAddBoss, onRemoveGame, actions }) {
  const { library, canEdit, status, tracked } = state;
  const { met, waiting } = splitBosses(game.bosses, tracked);
  const [filter, setFilter] = useState("all");

  return (
    <main className="relative mx-auto max-w-[1200px] px-5 pt-6 pb-14 md:px-6 md:pt-11">
      <h1 lang={isKnownGame(game.id) ? "en" : "tr"} className="title text-[clamp(56px,8vw,104px)] leading-[0.9] text-balance break-words text-shadow-[0_2px_28px_var(--ground)]">{game.title}</h1>
      <p className="mt-4 mb-8 text-[19px]">{subtitle(game)}</p>
      <Rail library={library} selected={game} canEdit={canEdit} onSelect={onSelect} onAdd={onAddGame} />

      {status === "error" ? (
        <div role="alert" className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-panel p-5">
          <p className="flex-1 basis-52">{state.error}</p>
          <button type="button" onClick={actions.retry} className="button-raised">Şimdi dene</button>
        </div>
      ) : status === "loading" ? (
        <p role="status" className="mt-8 text-muted">Listen açılıyor…</p>
      ) : (
        <>
          {needsRecovery(state) && <RecoveryNote onShow={onRecovery} onLater={actions.remindLater} />}
          {canEdit ? <BossForm key={game.id} game={game} prefer={prefer} onAdd={onAddBoss} /> : <div className="h-8" />}
          {met.length > 0 && <Met key={`liste-${game.id}`} bosses={met} filter={filter} onFilter={setFilter} canEdit={canEdit} actions={actions} />}
          {waiting.length > 0 && filter !== "slain" && <Remaining key={`sira-${game.id}`} bosses={waiting} startOpen={!met.some((boss) => !boss.slain)} canEdit={canEdit} onStart={onAddBoss} />}
          {canEdit && <RemoveGame key={`sil-${game.id}`} game={game} onRemove={onRemoveGame} />}
        </>
      )}
    </main>
  );
}
