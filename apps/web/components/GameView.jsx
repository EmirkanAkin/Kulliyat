import { useState } from "react";
import { KIND_TITLES, byKind, needsRecovery, progressText, splitBosses } from "@kulliyat/core";
import { Cover, RunSelect, nameLang, paletteStyle, useT } from "@kulliyat/ui";
import { useConfirm } from "../lib/hooks";
import BossForm from "./BossForm";
import BossRow from "./BossRow";
import { ChevronIcon, PlusIcon } from "./icons";
import LanguageSwitch from "./LanguageSwitch";

function subtitle(game, t) {
  const { deaths, slain, bosses } = game;
  if (!bosses.length) return t("Henüz boss yok, ilkini aşağıya yaz");
  if (!deaths && !slain) return t("{n} boss seni bekliyor", { n: bosses.length });
  return `${t("{n} ölüm", { n: deaths })}, ${progressText(game)}`;
}

/** Oyunun kapakları; seçili olan parlak, ötekiler hafif soluk durur. */
function Rail({ library, selected, canEdit, onSelect, onAdd }) {
  const t = useT();
  return (
    <nav aria-label={t("Oyunlar")} className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-3.5 md:-mx-1.5 md:px-0">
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
        <button type="button" aria-label={t("Oyun ekle")} title={t("Oyun ekle")} onClick={onAdd} className="icon-raised m-[5px] h-[114px] w-[78px]">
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

function Filter({ value, onChange }) {
  const t = useT();
  return (
    <div role="group" aria-label={t("Süz")} className="flex h-11 flex-1 items-center rounded-xl border border-edge bg-raised px-1 md:flex-none">
      {FILTERS.map(([id, label]) => (
        <button key={id} type="button" aria-pressed={value === id} onClick={() => onChange(id)} className={`h-9 flex-1 rounded-lg px-3.5 font-medium transition-colors md:flex-none ${value === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>{t(label)}</button>
      ))}
    </div>
  );
}

/** Oynanan bosslar; masaüstündeki ve telefondaki gibi en çok öldürenden başlar, kesilenler aralarında durur. */
function Met({ bosses, filter, canEdit, actions }) {
  const t = useT();
  const ordered = useSteadyOrder(bosses);
  const rows = ordered.filter((boss) => filter === "all" || boss.slain === (filter === "slain"));
  return (
    <section aria-label={t("Bosslar")}>
      {rows.length ? <ul className="grid gap-2">{rows.map((boss) => <BossRow key={boss.id} boss={boss} canEdit={canEdit} actions={actions} />)}</ul> : <p className="py-4 text-muted">{t(EMPTY[filter])}</p>}
    </section>
  );
}

/** Oyunun henüz kaydı olmayan bossları; dokunulan boss listeye geçer. */
function Remaining({ bosses, startOpen, canEdit, onStart }) {
  const t = useT();
  const [toggled, setToggled] = useState(null);
  const open = toggled ?? startOpen;
  return (
    <section className="mt-9">
      <button type="button" aria-expanded={open} onClick={() => setToggled(!open)} className="flex items-baseline gap-3 text-left">
        <span className="title text-[30px]">{t("Sırada bekleyenler")}</span>
        <span className="text-muted">{bosses.length}</span>
        <ChevronIcon className={`self-center text-muted transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open && byKind(bosses).map(({ kind, bosses: list }, _, groups) => (
        <div key={kind} className="mt-3">
          {groups.length > 1 && <h3 className="pt-2 pb-2.5 font-semibold text-muted">{t(KIND_TITLES[kind])}</h3>}
          <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((boss) => (
              <li key={boss.id} className={`rounded-xl border border-edge/60 bg-panel/70 ${canEdit ? "hover:border-edge" : ""}`}>
                {canEdit ? (
                  <button type="button" lang="en" onClick={() => onStart(boss)} className="group flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2 text-left font-medium">
                    {boss.name} <PlusIcon size={18} className="shrink-0 text-muted group-hover:text-accent" />
                  </button>
                ) : (
                  <span lang="en" className="flex min-h-12 items-center px-4 font-medium">{boss.name}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}

/** İki dokunuşla onaylanan yazı düğmesi. */
function AskButton({ label, question, raised = false, onConfirm }) {
  const [asking, setAsking] = useConfirm(5000);
  const look = asking && !raised ? "text-accent" : raised ? "" : "text-muted";
  return (
    <button
      type="button" onBlur={() => setAsking(false)}
      onClick={() => {
        if (asking) onConfirm();
        setAsking(!asking);
      }}
      className={raised ? "button-raised py-2.5 text-left" : `min-h-11 text-left text-[15px] underline-offset-4 hover:underline ${look}`}
    >
      {asking ? question : label}
    </button>
  );
}

/** Listenin sonundaki seyrek işler: yeni tur, oyunu çıkarma ve dil. */
function Footer({ game, canEdit, onStartRun, onRemove }) {
  const t = useT();
  const count = game.bosses.filter((boss) => boss.recorded).length + game.runs.reduce((total, run) => total + run.bosses.filter((boss) => boss.recorded).length, 0);
  const done = game.progress === 100;
  return (
    <footer className="mt-12 flex flex-col items-start gap-1">
      {canEdit && game.bosses.some((boss) => boss.deaths || boss.slain) && (
        <AskButton
          key={game.runs.length} raised={done} label={t(done ? "Ana bosslar bitti, yeni tura başla" : "Yeni tur başlat")} onConfirm={() => onStartRun(game)}
          question={t("Emin misin? Şimdiki sayılar {n}. tur olarak durur, bosslar sıfırdan başlar. Başlatmak için yeniden dokun", { n: game.runs.length + 1 })}
        />
      )}
      {canEdit && (
        <AskButton
          label={t("Bu oyunu listemden çıkar")} onConfirm={() => onRemove(game)}
          question={count ? t("Emin misin? {n} boss kaydı da silinir ve geri gelmez. Silmek için yeniden dokun", { n: count }) : t("Emin misin? Oyun listenden çıkar. Silmek için yeniden dokun")}
        />
      )}
      <LanguageSwitch />
    </footer>
  );
}

/** Liste hesaba değil tarayıcıya bağlıdır: verisi silinirse yalnız kurtarma koduyla geri gelir. */
function RecoveryNote({ onShow, onLater }) {
  const t = useT();
  return (
    <div role="status" className="mt-8 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl bg-panel py-3 pr-3 pl-5">
      <p className="flex-1 basis-60">{t("Listen yalnız bu tarayıcıda. Verisi silinirse kaybolmasın diye kurtarma kodunu al.")}</p>
      <button type="button" onClick={onLater} className="min-h-11 px-3 font-semibold text-muted hover:text-ink">{t("Sonra")}</button>
      <button type="button" onClick={onShow} className="button-raised min-h-11 px-4">{t("Kodu al")}</button>
    </div>
  );
}

export default function GameView({ state, game, prefer, onRecovery, onSelect, onAddGame, onAddBoss, onRemoveGame, actions }) {
  const t = useT();
  const { library, canEdit, status, tracked } = state;
  const [chosen, setChosen] = useState({ game: null, number: null });
  const run = game.runs.find(({ number }) => chosen.game === game.id && chosen.number === number) ?? null;
  const { met, waiting } = splitBosses((run ?? game).bosses, run ? null : tracked);
  const adding = canEdit && !run;
  const runs = <RunSelect runs={game.runs} value={run?.number ?? null} onChange={(number) => setChosen({ game: game.id, number })} />;
  const [filter, setFilter] = useState("all");

  return (
    <main className="relative mx-auto max-w-[1200px] px-5 pt-6 pb-14 md:px-6 md:pt-11">
      <h1 lang={nameLang(game)} className="title text-[clamp(56px,8vw,104px)] leading-[0.9] text-balance break-words text-shadow-[0_2px_28px_var(--ground)]">{game.title}</h1>
      <p className="mt-4 mb-8 text-[19px]">{subtitle(run ?? game, t)}</p>
      <Rail library={library} selected={game} canEdit={canEdit} onSelect={onSelect} onAdd={onAddGame} />

      {status === "error" ? (
        <div role="alert" className="mt-8 flex flex-wrap items-center gap-4 rounded-2xl bg-panel p-5">
          <p className="flex-1 basis-52">{state.error}</p>
          <button type="button" onClick={actions.retry} className="button-raised">{t("Şimdi dene")}</button>
        </div>
      ) : status === "loading" ? (
        <p role="status" className="mt-8 text-muted">{t("Listen açılıyor…")}</p>
      ) : (
        <>
          {needsRecovery(state) && <RecoveryNote onShow={onRecovery} onLater={actions.remindLater} />}
          <div className="mt-8 mb-4 flex flex-col-reverse gap-2.5 md:flex-row md:items-center">
            {(met.length > 0 || game.runs.length > 0) && <div className="flex flex-wrap items-center gap-2.5">{met.length > 0 && <Filter value={filter} onChange={setFilter} />}{runs}</div>}
            {adding && <BossForm key={game.id} game={game} prefer={prefer} onAdd={onAddBoss} />}
          </div>
          {met.length > 0 && <Met key={`liste-${game.id}-${run?.number}`} bosses={met} filter={filter} canEdit={adding} actions={actions} />}
          {!run && waiting.length > 0 && filter !== "slain" && <Remaining key={`sira-${game.id}`} bosses={waiting} startOpen={!met.some((boss) => !boss.slain)} canEdit={canEdit} onStart={onAddBoss} />}
          <Footer key={`son-${game.id}`} game={game} canEdit={adding} onStartRun={actions.startRun} onRemove={onRemoveGame} />
        </>
      )}
    </main>
  );
}
